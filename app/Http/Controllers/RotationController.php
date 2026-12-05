<?php

namespace App\Http\Controllers;

use App\Enums\RoleName;
use App\Http\Requests\Rotation\StoreRotationEvaluationRequest;
use App\Http\Requests\Rotation\StoreRotationRequest;
use App\Http\Resources\Rotation\RotationDetailResource;
use App\Http\Resources\Rotation\RotationEvaluationResource;
use App\Http\Resources\Rotation\RotationResource;
use App\Http\Resources\Rotation\SowResource;
use App\Http\Resources\Rotation\WorkplaceResource;
use App\Models\Sow;
use App\Models\User;
use App\Repositories\Contracts\RotationRepositoryInterface;
use App\Services\SowComplianceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RotationController extends Controller
{
    public function __construct(
        protected RotationRepositoryInterface $rotations,
        protected SowComplianceService $sowComplianceService
    ) {}

    /**
     * Sub-Menu 1: Rotation Request Index
     */
    public function requestsIndex(Request $request): Response
    {
        $filters = $request->only(['search', 'rotation_type', 'status']);
        $user = $request->user();

        // If engineer, scope to their own requests; otherwise view all requests
        $userId = $user->hasRole(RoleName::Engineer->value) ? $user->id : null;

        $requests = $this->rotations->getPaginatedRequests($filters, $userId);

        return Inertia::render('rotations/requests/index', [
            'requests' => RotationResource::collection($requests),
            'filters' => $filters,
            'isEngineer' => $user->hasRole(RoleName::Engineer->value),
        ]);
    }

    /**
     * Sub-Menu 1: Rotation Request Form
     */
    public function requestsCreate(Request $request): Response
    {
        $sows = $this->rotations->getAllSows();
        $workplaces = $this->rotations->getAllWorkplaces();
        $user = $request->user();

        return Inertia::render('rotations/requests/create', [
            'sows' => SowResource::collection($sows)->resolve(),
            'workplaces' => WorkplaceResource::collection($workplaces)->resolve(),
            'bookedDates' => $this->rotations->getBookedRequestDates($user->id),
            'currentUser' => [
                'id' => $user->id,
                'name' => $user->name,
                'employee_id' => $user->employee_id,
            ],
        ]);
    }

    /**
     * Sub-Menu 1: Store Rotation Request
     */
    public function requestsStore(StoreRotationRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $user = $request->user();

        $this->rotations->createRequest($validated, $user->id);

        return redirect()->route('rotations.requests.index')
            ->with('success', 'Permohonan rotasi berhasil diajukan dan sedang menunggu review.');
    }

    /**
     * Sub-Menu 3: Active & History Monitoring
     */
    public function monitoring(Request $request): Response
    {
        $filters = $request->only(['search', 'rotation_type', 'urgency', 'status', 'tab']);
        $tab = $filters['tab'] ?? 'active';

        $user = $request->user();
        if ($user->hasRole(RoleName::Engineer->value)) {
            $filters['user_id'] = $user->id;
        }

        $activeRotations = $this->rotations->getActiveRotations($filters);
        $historyRotations = $this->rotations->getRotationHistory($filters);

        $userId = $user->hasRole(RoleName::Engineer->value) ? $user->id : null;
        $stats = $this->rotations->getMonitoringStats($userId);

        return Inertia::render('rotations/monitoring/index', [
            'activeRotations' => RotationResource::collection($activeRotations),
            'historyRotations' => RotationResource::collection($historyRotations),
            'stats' => $stats,
            'filters' => $filters,
            'currentTab' => $tab,
            'isSupervisor' => $user->hasRole(['super_admin', 'supv', 'admin']),
        ]);
    }

    /**
     * Sub-Menu 4: Feedback & Evaluation
     */
    public function evaluationsIndex(Request $request): Response
    {
        $user = $request->user();
        $isSuperAdmin = $user->hasRole(RoleName::SuperAdmin->value);
        $filters = $request->only(['search', 'rotation_type', 'tab']);
        $filters['tab'] = $filters['tab'] ?? ($isSuperAdmin ? 'all' : 'needs_action');

        $userId = $user->hasRole(RoleName::Engineer->value) ? $user->id : null;

        $rotations = $this->rotations->getEvaluations($filters, $userId, $user);
        $stats = $this->rotations->getEvaluationStats($user, $userId);

        return Inertia::render('rotations/evaluations/index', [
            'rotations' => RotationDetailResource::collection($rotations),
            'stats' => $stats,
            'filters' => $filters,
            'currentUserRole' => $user->hasRole(RoleName::Engineer->value) ? 'engineer' : 'supervisor',
            'currentUserId' => $user->id,
            'isSuperAdmin' => $isSuperAdmin,
        ]);
    }

    /**
     * Sub-Menu 4: Submit Evaluation
     */
    public function evaluationsStore(StoreRotationEvaluationRequest $request, int $id): RedirectResponse
    {
        $rotation = $this->rotations->findById($id);
        if (!$rotation) {
            abort(404, 'Rotasi tidak ditemukan.');
        }

        Gate::authorize('evaluate', $rotation);

        $validated = $request->validated();
        $validated['evaluator_role'] = $rotation->resolveEvaluatorRoleFor($request->user())->value;
        $this->rotations->submitEvaluation($id, $validated, $request->user()->id);

        return back()->with('success', 'Ulasan dan penilaian evaluasi rotasi berhasil disimpan.');
    }

    /**
     * Interactive SOW Compatibility Validator API
     */
    public function checkCompatibility(Request $request): JsonResponse
    {
        $originSowId = $request->input('origin_sow_id');
        $targetSowId = $request->input('target_sow_id');
        $userId = $request->input('user_id');

        $originSow = $originSowId ? Sow::find($originSowId) : null;
        $targetSow = $targetSowId ? Sow::find($targetSowId) : null;
        $engineer = $userId ? User::find((int) $userId) : null;

        $evaluation = $this->sowComplianceService->evaluateCompatibility($originSow, $targetSow, $engineer);

        return response()->json([
            'status' => $evaluation['status']->value,
            'matching_skills' => $evaluation['matching_skills'],
            'missing_skills' => $evaluation['missing_skills'],
            'historical_skills_matched' => $evaluation['historical_skills_matched'],
            'historical_sows' => $evaluation['historical_sows'],
            'compatibility_percentage' => $evaluation['compatibility_percentage'],
            'recommendation' => $evaluation['recommendation'],
            'notes' => $evaluation['notes'],
        ]);
    }
}
