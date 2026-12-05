<?php

namespace App\Http\Controllers\Admin;

use App\Enums\RotationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Rotation\AssignRotationRequest;
use App\Http\Requests\Rotation\UpdateRotationRequest;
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

        return $this->renderAssignmentForm(
            preselectedRequest: $selectedRequest,
            selectedUserId: $selectedUserId ? (int) $selectedUserId : null
        );
    }

    /**
     * Edit an active or assigned rotation (e.g. upgrading workplace to combined by adding SOW).
     */
    public function edit(int $id): Response
    {
        $rotation = $this->rotations->findById($id);
        if (!$rotation) {
            abort(404, 'Rotasi tidak ditemukan.');
        }

        Gate::authorize('update', $rotation);

        return $this->renderAssignmentForm(editingRotation: $rotation);
    }

    /**
     * Update an active or assigned rotation.
     */
    public function update(UpdateRotationRequest $request, int $id): RedirectResponse
    {
        $rotation = $this->rotations->findById($id);
        if (!$rotation) {
            abort(404, 'Rotasi tidak ditemukan.');
        }

        Gate::authorize('update', $rotation);

        $this->rotations->updateActiveRotation($id, $request->validated(), $request->user()->id);

        return redirect()->route('rotations.monitoring')
            ->with('success', 'Penugasan rotasi aktif berhasil diperbarui.');
    }

    protected function renderAssignmentForm(
        ?UserRotation $preselectedRequest = null,
        ?UserRotation $editingRotation = null,
        ?int $selectedUserId = null
    ): Response {
        $sows = $this->rotations->getAllSows();
        $workplaces = $this->rotations->getAllWorkplaces();
        $engineers = $this->rotations->getEligibleEngineers();
        $excludedId = $editingRotation?->id ?? $preselectedRequest?->id;
        $bookedDatesMap = $this->rotations->getBookedDatesMapForUsers(
            $engineers->pluck('id')->all(),
            $excludedId
        );

        $serializeRotation = fn (?UserRotation $rotation) => $rotation ? [
            'id' => $rotation->id,
            'user_id' => $rotation->user_id,
            'status' => $rotation->status?->value,
            'rotation_type' => $rotation->rotation_type?->value,
            'origin_sow_id' => $rotation->origin_sow_id,
            'target_sow_id' => $rotation->target_sow_id,
            'origin_workplace_id' => $rotation->origin_workplace_id,
            'target_workplace_id' => $rotation->target_workplace_id,
            'start_date' => $rotation->start_date?->toDateString(),
            'end_date' => $rotation->end_date?->toDateString(),
            'is_permanent' => $rotation->is_permanent,
            'reason' => $rotation->reason,
        ] : null;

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
                'booked_dates' => $bookedDatesMap[$eng->id] ?? [],
            ]),
            'preselectedUserId' => $selectedUserId ?? $editingRotation?->user_id,
            'preselectedRequest' => $serializeRotation($preselectedRequest),
            'editingRotation' => $serializeRotation($editingRotation),
        ]);
    }

    /**
     * Sub-Menu 2: Store Assigned Rotation
     */
    public function assignStore(AssignRotationRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $assigner = $request->user();

        $requestId = !empty($validated['request_id']) ? (int) $validated['request_id'] : null;

        if ($requestId !== null) {
            $requestRotation = $this->rotations->findById($requestId);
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
