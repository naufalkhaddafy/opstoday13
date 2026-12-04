<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RotationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Rotation\AssignRotationRequest;
use App\Http\Requests\Rotation\UpdateRotationStatusRequest;
use App\Http\Resources\Rotation\SowResource;
use App\Http\Resources\Rotation\WorkplaceResource;
use App\Models\Sow;
use App\Models\UserRotation;
use App\Models\Workplace;
use App\Repositories\Contracts\RotationRepositoryInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RotationController extends Controller
{
    public function __construct(
        protected RotationRepositoryInterface $rotations
    ) {}

    /**
     * Sub-Menu 2: Assign Rotation Panel
     */
    public function assignIndex(Request $request): Response
    {
        $selectedUserId = $request->query('user_id');
        $requestId = $request->query('request_id');
        $selectedRequest = $requestId ? $this->rotations->findById((int) $requestId) : null;

        if ($selectedRequest) {
            Gate::authorize('assign', $selectedRequest);
        } else {
            Gate::authorize('assign', UserRotation::class);
        }

        $sows = $this->rotations->getAllSows();
        $workplaces = $this->rotations->getAllWorkplaces();
        $engineers = $this->rotations->getEligibleEngineers();

        return Inertia::render('admin/rotations/assign/index', [
            'sows' => SowResource::collection($sows)->resolve(),
            'workplaces' => WorkplaceResource::collection($workplaces)->resolve(),
            'engineers' => $engineers->map(fn ($eng) => [
                'id' => $eng->id,
                'name' => $eng->name,
                'employee_id' => $eng->employee_id,
                'company_name' => $eng->company?->name,
                'current_sow_id' => $eng->getAttribute('current_sow_id'),
                'current_workplace_id' => $eng->getAttribute('current_workplace_id'),
            ]),
            'preselectedUserId' => $selectedUserId ? (int) $selectedUserId : null,
            'preselectedRequest' => $selectedRequest ? [
                'id' => $selectedRequest->id,
                'user_id' => $selectedRequest->user_id,
                'rotation_type' => $selectedRequest->rotation_type?->value,
                'origin_sow_id' => $selectedRequest->origin_sow_id,
                'target_sow_id' => $selectedRequest->target_sow_id,
                'origin_workplace_id' => $selectedRequest->origin_workplace_id,
                'target_workplace_id' => $selectedRequest->target_workplace_id,
                'start_date' => $selectedRequest->start_date?->toDateString(),
                'end_date' => $selectedRequest->end_date?->toDateString(),
                'is_permanent' => $selectedRequest->is_permanent,
                'reason' => $selectedRequest->reason,
            ] : null,
        ]);
    }

    /**
     * Sub-Menu 2: Store Assigned Rotation
     */
    public function assignStore(AssignRotationRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $assigner = $request->user();

        if ($request->filled('request_id')) {
            $requestRotation = $this->rotations->findById((int) $request->input('request_id'));
            if (!$requestRotation) {
                abort(404, 'Pengajuan rotasi tidak ditemukan.');
            }
            Gate::authorize('assign', $requestRotation);
        } else {
            $isGlobalReviewer = $assigner->hasRole(['super_admin', 'supv', 'admin']);
            $isTargetPic = (!empty($validated['target_workplace_id'])
                    && Workplace::where('id', $validated['target_workplace_id'])->where('pic_user_id', $assigner->id)->exists())
                || (!empty($validated['target_sow_id'])
                    && Sow::where('id', $validated['target_sow_id'])->where('pic_user_id', $assigner->id)->exists());

            if (!$isGlobalReviewer && !$isTargetPic) {
                abort(403, 'Anda tidak memiliki otorisasi untuk menetapkan rotasi ini.');
            }
        }

        $this->rotations->assignRotation($validated, $assigner->id);

        // If assignment came from an existing request, update request status to completed
        if ($request->filled('request_id')) {
            $requestId = (int) $request->input('request_id');
            $this->rotations->updateStatus(
                $requestId,
                RotationStatus::Completed,
                $assigner->id,
                'Disetujui dan ditugaskan secara resmi.'
            );
        }

        return redirect()->route('rotations.monitoring')
            ->with('success', 'Penugasan rotasi kerja berhasil ditetapkan dan tercatat di monitoring aktif.');
    }

    /**
     * Update Rotation Status (Approve / Reject / Complete / Cancel)
     */
    public function updateStatus(UpdateRotationStatusRequest $request, int $id): RedirectResponse
    {
        $rotation = $this->rotations->findById($id);
        if (!$rotation) {
            abort(404, 'Rotasi tidak ditemukan.');
        }

        Gate::authorize('updateStatus', $rotation);

        $validated = $request->validated();
        $actor = $request->user();
        $nextStatus = RotationStatus::from($validated['status']);

        $this->rotations->updateStatus(
            $id,
            $nextStatus,
            $actor->id,
            $validated['reason'] ?? null
        );

        $message = $nextStatus === RotationStatus::Rejected
            ? 'Pengajuan rotasi telah ditolak.'
            : 'Status rotasi berhasil diperbarui.';

        return back()->with('success', $message);
    }
}
