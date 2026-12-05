<?php

namespace App\Repositories\Eloquent;

use App\Enums\EvaluatorRole;
use App\Enums\RotationStatus;
use App\Enums\RotationType;
use App\Enums\SowComplianceStatus;
use App\Models\RotationEvaluation;
use App\Models\RotationHistory;
use App\Models\Sow;
use App\Models\User;
use App\Models\UserRotation;
use App\Models\Workplace;
use App\Repositories\Contracts\RotationRepositoryInterface;
use App\Services\SowComplianceService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class RotationRepository implements RotationRepositoryInterface
{
    public function __construct(
        protected SowComplianceService $sowComplianceService
    ) {}

    /**
     * Get paginated rotation requests.
     */
    public function getPaginatedRequests(array $filters, ?int $userId = null, int $perPage = 15): LengthAwarePaginator
    {
        $query = UserRotation::query()
            ->with([
                'user:id,name,email,employee_id',
                'originSow:id,code,title',
                'targetSow:id,code,title,pic_user_id',
                'targetSow.picUser:id,name,phone_number,employee_id',
                'originWorkplace:id,code,name',
                'targetWorkplace:id,code,name,pic_user_id',
                'targetWorkplace.picUser:id,name,phone_number,employee_id',
                'requester:id,name',
                'histories.actor:id,name',
            ])
            ->whereIn('status', [
                RotationStatus::Requested,
                RotationStatus::Draft,
                RotationStatus::Rejected,
            ]);

        if ($userId !== null) {
            $query->whereParticipantOrPic($userId);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['rotation_type'])) {
            $query->where('rotation_type', $filters['rotation_type']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        return $query->latest('id')->paginate($perPage)->withQueryString();
    }

    /**
     * Get active rotations with remaining days calculation.
     */
    public function getActiveRotations(array $filters, int $perPage = 15): LengthAwarePaginator
    {
        $query = UserRotation::query()
            ->with([
                'user:id,name,email,employee_id,company_id',
                'user.company:id,name',
                'originSow:id,code,title,department',
                'targetSow:id,code,title,department,pic_user_id',
                'targetSow.picUser:id,name,phone_number,employee_id',
                'originWorkplace:id,code,name,region_or_site',
                'targetWorkplace:id,code,name,region_or_site,pic_user_id',
                'targetWorkplace.picUser:id,name,phone_number,employee_id',
                'assigner:id,name',
                'evaluations',
            ])
            ->whereIn('status', [
                RotationStatus::Assigned,
                RotationStatus::Active,
            ]);

        if (!empty($filters['user_id'])) {
            $query->whereParticipantOrPic((int) $filters['user_id']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['rotation_type'])) {
            $query->where('rotation_type', $filters['rotation_type']);
        }

        if (!empty($filters['urgency'])) {
            // Urgency filter: 'critical' (<= 7 days), 'warning' (8-14 days), 'safe' (> 14 days)
            $today = now()->startOfDay()->toDateString();
            if ($filters['urgency'] === 'critical') {
                $maxDate = now()->addDays(7)->toDateString();
                $query->whereNotNull('end_date')
                    ->where('is_permanent', false)
                    ->whereBetween('end_date', [$today, $maxDate]);
            } elseif ($filters['urgency'] === 'warning') {
                $minDate = now()->addDays(8)->toDateString();
                $maxDate = now()->addDays(14)->toDateString();
                $query->whereNotNull('end_date')
                    ->where('is_permanent', false)
                    ->whereBetween('end_date', [$minDate, $maxDate]);
            }
        }

        return $query->orderBy('end_date')->latest('id')->paginate($perPage)->withQueryString();
    }

    /**
     * Get rotation transition and historical audit logs.
     */
    public function getRotationHistory(array $filters, int $perPage = 15): LengthAwarePaginator
    {
        $query = UserRotation::query()
            ->with([
                'user:id,name,email,employee_id',
                'originSow:id,code,title',
                'targetSow:id,code,title,pic_user_id',
                'targetSow.picUser:id,name,phone_number,employee_id',
                'originWorkplace:id,code,name',
                'targetWorkplace:id,code,name,pic_user_id',
                'targetWorkplace.picUser:id,name,phone_number,employee_id',
                'assigner:id,name',
                'histories.actor:id,name',
                'evaluations',
            ]);

        if (!empty($filters['user_id'])) {
            $query->whereParticipantOrPic((int) $filters['user_id']);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['rotation_type'])) {
            $query->where('rotation_type', $filters['rotation_type']);
        }

        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        } else {
            // Default history shows all non-draft statuses
            $query->whereNotIn('status', [RotationStatus::Draft]);
        }

        return $query->latest('updated_at')->paginate($perPage)->withQueryString();
    }

    /**
     * Get evaluations summary and list.
     */
    public function getEvaluations(array $filters, ?int $userId = null, ?User $actingUser = null, int $perPage = 15): LengthAwarePaginator
    {
        $query = UserRotation::query()
            ->with([
                'user:id,name,email,employee_id,company_id',
                'user.company:id,name',
                'originSow:id,code,title',
                'targetSow:id,code,title,pic_user_id',
                'targetSow.picUser:id,name,phone_number,employee_id',
                'originWorkplace:id,code,name',
                'targetWorkplace:id,code,name,pic_user_id',
                'targetWorkplace.picUser:id,name,phone_number,employee_id',
                'evaluations.evaluator:id,name',
            ])
            ->whereIn('status', [
                RotationStatus::Active,
                RotationStatus::Completed,
            ]);

        if ($userId !== null) {
            $query->whereParticipantOrPic($userId);
        }

        if (!empty($filters['rotation_type']) && $filters['rotation_type'] !== 'all') {
            $query->where('rotation_type', $filters['rotation_type']);
        }

        $tab = $filters['tab'] ?? 'all';
        if ($tab === 'has_feedback') {
            $query->whereHas('evaluations');
        } elseif ($tab === 'waiting_pic') {
            $query->whereDoesntHave('evaluations', function ($q) {
                $q->whereIn('evaluator_role', [
                    EvaluatorRole::Pic->value,
                    EvaluatorRole::Supervisor->value,
                    EvaluatorRole::Client->value,
                ]);
            });
        } elseif ($tab === 'evaluated' && $actingUser !== null) {
            $query->whereHas('evaluations', fn ($q) => $q->where('evaluator_id', $actingUser->id));
        } elseif ($tab === 'needs_action' && $actingUser !== null) {
            $query->whereNeedsEvaluationBy($actingUser);
        }

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($outer) use ($search) {
                $outer->whereHas('user', function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('employee_id', 'like', "%{$search}%");
                })
                    ->orWhereHas('originWorkplace', fn ($q) => $q->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('targetWorkplace', fn ($q) => $q->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('targetWorkplace.picUser', fn ($q) => $q->where('name', 'like', "%{$search}%"))
                    ->orWhereHas('originSow', fn ($q) => $q->where('title', 'like', "%{$search}%"))
                    ->orWhereHas('targetSow', fn ($q) => $q->where('title', 'like', "%{$search}%"))
                    ->orWhereHas('targetSow.picUser', fn ($q) => $q->where('name', 'like', "%{$search}%"));
            });
        }

        return $query->latest('id')->paginate($perPage)->withQueryString();
    }

    /**
     * Find a single rotation with eager loaded relationships.
     */
    public function findById(int $id): ?UserRotation
    {
        return UserRotation::query()
            ->with([
                'user.company',
                'originSow',
                'targetSow.picUser:id,name,phone_number,employee_id',
                'originWorkplace',
                'targetWorkplace.picUser:id,name,phone_number,employee_id',
                'requester',
                'assigner',
                'evaluations.evaluator',
                'histories.actor',
            ])
            ->find($id);
    }

    /**
     * Create a new rotation request submitted by an engineer.
     */
    public function createRequest(array $data, int $userId): UserRotation
    {
        return DB::transaction(function () use ($data, $userId) {
            // Auto detect current origin SOW / Workplace from latest active/completed rotation records
            $detected = $this->detectCurrentOriginForUser($userId);

            $rotationType = $data['rotation_type'];
            $needsSow = in_array($rotationType, [RotationType::Job->value, RotationType::Combined->value], true);
            $needsWorkplace = in_array($rotationType, [RotationType::Workplace->value, RotationType::Combined->value], true);

            $rotation = UserRotation::create([
                'user_id' => $userId,
                'rotation_type' => $rotationType,
                'status' => RotationStatus::Requested,
                'origin_sow_id' => $data['origin_sow_id'] ?? ($needsSow ? $detected['origin_sow_id'] : null),
                'target_sow_id' => $data['target_sow_id'] ?? null,
                'origin_workplace_id' => $data['origin_workplace_id'] ?? ($needsWorkplace ? $detected['origin_workplace_id'] : null),
                'target_workplace_id' => $data['target_workplace_id'] ?? null,
                'start_date' => $data['start_date'] ?? null,
                'end_date' => $data['end_date'] ?? null,
                'is_permanent' => $data['is_permanent'] ?? false,
                'requested_by' => $userId,
                'reason' => $data['reason'] ?? null,
            ]);

            RotationHistory::create([
                'rotation_id' => $rotation->id,
                'actor_id' => $userId,
                'action' => 'requested',
                'state_changes' => [
                    'status' => RotationStatus::Requested->value,
                    'rotation_type' => $rotation->rotation_type->value,
                    'reason' => $rotation->reason,
                ],
            ]);

            return $rotation;
        });
    }

    /**
     * Assign a rotation directly or approve/activate an existing rotation request.
     */
    public function assignRotation(array $data, int $assignerId): UserRotation
    {
        return DB::transaction(function () use ($data, $assignerId) {
            $payload = $this->buildAssignmentPayload($data);
            $payload['status'] = RotationStatus::Active;
            $payload['assigned_by'] = $assignerId;

            $requestId = !empty($data['request_id']) ? (int) $data['request_id'] : null;
            $previousStatus = null;

            if ($requestId !== null) {
                $rotation = UserRotation::query()->lockForUpdate()->findOrFail($requestId);

                if (!in_array($rotation->status, [RotationStatus::Requested, RotationStatus::Draft], true)) {
                    throw ValidationException::withMessages([
                        'request_id' => 'Pengajuan rotasi ini sudah diproses sebelumnya.',
                    ]);
                }

                if ((int) $rotation->user_id !== (int) $data['user_id']) {
                    throw ValidationException::withMessages([
                        'user_id' => 'Engineer tidak sesuai dengan data pengajuan rotasi yang dipilih.',
                    ]);
                }

                $this->guardNoOverlappingRotation((int) $data['user_id'], $payload, $requestId);

                $previousStatus = $rotation->status;
                $rotation->update($payload);
            } else {
                $this->guardNoOverlappingRotation((int) $data['user_id'], $payload);
                $rotation = UserRotation::create($payload);
            }

            RotationHistory::create([
                'rotation_id' => $rotation->id,
                'actor_id' => $assignerId,
                'action' => 'assigned',
                'state_changes' => array_filter([
                    'from' => $previousStatus?->value,
                    'status' => RotationStatus::Active->value,
                    'rotation_type' => $rotation->rotation_type->value,
                    'compliance_status' => $payload['sow_compliance_status']?->value,
                    'start_date' => $rotation->start_date?->toDateString(),
                    'end_date' => $rotation->end_date?->toDateString(),
                ], fn ($value) => $value !== null),
            ]);

            return $rotation;
        });
    }

    /**
     * Update an existing assigned or active rotation (e.g. upgrading workplace to combined by adding SOW).
     */
    public function updateActiveRotation(int $id, array $data, int $actorId): UserRotation
    {
        return DB::transaction(function () use ($id, $data, $actorId) {
            $rotation = UserRotation::query()->lockForUpdate()->findOrFail($id);

            if (!in_array($rotation->status, [RotationStatus::Assigned, RotationStatus::Active], true)) {
                throw ValidationException::withMessages([
                    'rotation_type' => 'Hanya rotasi berstatus aktif atau ditugaskan yang dapat diperbarui.',
                ]);
            }

            if ((int) $rotation->user_id !== (int) $data['user_id']) {
                throw ValidationException::withMessages([
                    'user_id' => 'Engineer pada rotasi aktif tidak dapat diubah.',
                ]);
            }

            $payload = $this->buildAssignmentPayload($data);
            $this->guardNoOverlappingRotation((int) $data['user_id'], $payload, $rotation->id);

            $previousState = [
                'rotation_type' => $rotation->rotation_type?->value,
                'origin_workplace_id' => $rotation->origin_workplace_id,
                'target_workplace_id' => $rotation->target_workplace_id,
                'origin_sow_id' => $rotation->origin_sow_id,
                'target_sow_id' => $rotation->target_sow_id,
                'start_date' => $rotation->start_date?->toDateString(),
                'end_date' => $rotation->end_date?->toDateString(),
                'is_permanent' => (bool) $rotation->is_permanent,
            ];

            $rotation->update($payload);

            RotationHistory::create([
                'rotation_id' => $rotation->id,
                'actor_id' => $actorId,
                'action' => 'updated',
                'state_changes' => [
                    'from' => $previousState,
                    'to' => [
                        'rotation_type' => $rotation->rotation_type->value,
                        'origin_workplace_id' => $rotation->origin_workplace_id,
                        'target_workplace_id' => $rotation->target_workplace_id,
                        'origin_sow_id' => $rotation->origin_sow_id,
                        'target_sow_id' => $rotation->target_sow_id,
                        'start_date' => $rotation->start_date?->toDateString(),
                        'end_date' => $rotation->end_date?->toDateString(),
                        'is_permanent' => (bool) $rotation->is_permanent,
                    ],
                    'compliance_status' => $payload['sow_compliance_status']?->value,
                ],
            ]);

            return $rotation;
        });
    }

    /**
     * Build normalized rotation assignment payload with SOW compliance evaluation.
     *
     * @return array<string, mixed>
     */
    private function buildAssignmentPayload(array $data): array
    {
        $engineer = User::find($data['user_id']);
        $needsSow = in_array($data['rotation_type'], [RotationType::Job->value, RotationType::Combined->value], true);
        $needsWorkplace = in_array($data['rotation_type'], [RotationType::Workplace->value, RotationType::Combined->value], true);

        $originSowId = $needsSow && !empty($data['origin_sow_id']) ? (int) $data['origin_sow_id'] : null;
        $targetSowId = $needsSow && !empty($data['target_sow_id']) ? (int) $data['target_sow_id'] : null;
        $originWorkplaceId = $needsWorkplace && !empty($data['origin_workplace_id']) ? (int) $data['origin_workplace_id'] : null;
        $targetWorkplaceId = $needsWorkplace && !empty($data['target_workplace_id']) ? (int) $data['target_workplace_id'] : null;

        $originSow = $originSowId ? Sow::find($originSowId) : null;
        $targetSow = $targetSowId ? Sow::find($targetSowId) : null;

        $complianceStatus = null;
        $complianceNotes = null;

        if ($needsSow && $targetSow) {
            $complianceResult = $this->sowComplianceService->evaluateCompatibility($originSow, $targetSow, $engineer);
            $complianceStatus = !empty($data['override_approved'])
                ? SowComplianceStatus::OverrideApproved
                : $complianceResult['status'];
            $complianceNotes = $complianceResult['notes'];

            if (!empty($data['override_reason'])) {
                $complianceNotes .= ' [Override Note: ' . $data['override_reason'] . ']';
            }
        }

        return [
            'user_id' => $data['user_id'],
            'rotation_type' => $data['rotation_type'],
            'origin_sow_id' => $originSowId,
            'target_sow_id' => $targetSowId,
            'sow_compliance_status' => $complianceStatus,
            'sow_compliance_notes' => $complianceNotes,
            'origin_workplace_id' => $originWorkplaceId,
            'target_workplace_id' => $targetWorkplaceId,
            'start_date' => $data['start_date'] ?? now()->toDateString(),
            'end_date' => !empty($data['is_permanent']) ? null : ($data['end_date'] ?? null),
            'is_permanent' => (bool) ($data['is_permanent'] ?? false),
            'reason' => $data['reason'] ?? null,
        ];
    }

    private function guardNoOverlappingRotation(int $userId, array $payload, ?int $excludeRotationId = null): void
    {
        $effectiveEndDate = !empty($payload['is_permanent']) ? null : ($payload['end_date'] ?? null);
        $conflict = $this->findOverlappingRotation(
            $userId,
            (string) $payload['start_date'],
            $effectiveEndDate ? (string) $effectiveEndDate : null,
            (bool) $payload['is_permanent'],
            $excludeRotationId
        );

        if ($conflict !== null) {
            $rangeLabel = $conflict->end_date
                ? $conflict->start_date->toDateString() . ' s/d ' . $conflict->end_date->toDateString()
                : $conflict->start_date->toDateString();

            throw ValidationException::withMessages([
                'start_date' => "Engineer sudah memiliki pengajuan atau rotasi aktif pada rentang tanggal {$rangeLabel}. Silakan pilih tanggal lain.",
            ]);
        }
    }

    /**
     * Update rotation status.
     */
    public function updateStatus(int $id, RotationStatus $status, int $actorId, ?string $reason = null): UserRotation
    {
        return DB::transaction(function () use ($id, $status, $actorId, $reason) {
            $rotation = UserRotation::findOrFail($id);
            $oldStatus = $rotation->status;

            $rotation->update(['status' => $status]);

            RotationHistory::create([
                'rotation_id' => $rotation->id,
                'actor_id' => $actorId,
                'action' => 'status_changed',
                'state_changes' => [
                    'from' => $oldStatus->value,
                    'to' => $status->value,
                    'reason' => $reason,
                ],
            ]);

            return $rotation;
        });
    }

    /**
     * Submit an evaluation for a rotation.
     */
    public function submitEvaluation(int $id, array $data, int $evaluatorId): UserRotation
    {
        return DB::transaction(function () use ($id, $data, $evaluatorId) {
            $rotation = UserRotation::findOrFail($id);

            RotationEvaluation::updateOrCreate(
                [
                    'rotation_id' => $id,
                    'evaluator_id' => $evaluatorId,
                ],
                [
                    'evaluator_role' => $data['evaluator_role'] ?? EvaluatorRole::Engineer->value,
                    'technical_score' => $data['technical_score'] ?? null,
                    'adaptability_score' => $data['adaptability_score'] ?? null,
                    'sow_compliance_score' => $data['sow_compliance_score'] ?? null,
                    'notes' => $data['notes'] ?? null,
                    'recommendation' => $data['recommendation'] ?? null,
                ]
            );

            RotationHistory::create([
                'rotation_id' => $id,
                'actor_id' => $evaluatorId,
                'action' => 'evaluated',
                'state_changes' => [
                    'evaluator_role' => $data['evaluator_role'] ?? null,
                    'recommendation' => $data['recommendation'] ?? null,
                ],
            ]);

            return $this->findById($id);
        });
    }

    /**
     * Get cached list of active SOWs.
     */
    public function getAllSows(): Collection
    {
        try {
            $rows = Cache::store('redis')->get('sows.all');

            if (! is_array($rows)) {
                $rows = Sow::query()
                    ->where('is_active', true)
                    ->orderBy('title')
                    ->get()
                    ->map(fn (Sow $sow) => $sow->getAttributes())
                    ->values()
                    ->all();

                Cache::store('redis')->forever('sows.all', $rows);
            }

            return Sow::query()->hydrate($rows);
        } catch (\Throwable $e) {
            return Sow::query()->where('is_active', true)->orderBy('title')->get();
        }
    }

    /**
     * Get cached list of active Workplaces.
     */
    public function getAllWorkplaces(): Collection
    {
        try {
            $rows = Cache::store('redis')->get('workplaces.all');

            if (! is_array($rows)) {
                $rows = Workplace::query()
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get()
                    ->map(fn (Workplace $wp) => $wp->getAttributes())
                    ->values()
                    ->all();

                Cache::store('redis')->forever('workplaces.all', $rows);
            }

            return Workplace::query()->hydrate($rows);
        } catch (\Throwable $e) {
            return Workplace::query()->where('is_active', true)->orderBy('name')->get();
        }
    }

    /**
     * Get list of users eligible for rotation along with their latest active/completed origin SOW & Workplace.
     */
    public function getEligibleEngineers(): Collection
    {
        $engineers = User::query()
            ->role('engineer')
            ->where('is_active', true)
            ->select(['id', 'name', 'employee_id', 'email', 'company_id'])
            ->with(['company:id,name'])
            ->orderBy('name')
            ->get();

        if ($engineers->isEmpty()) {
            return $engineers;
        }

        $recentRotations = UserRotation::query()
            ->whereIn('user_id', $engineers->pluck('id'))
            ->whereIn('status', [RotationStatus::Active->value, RotationStatus::Completed->value])
            ->orderByDesc('id')
            ->get(['user_id', 'target_sow_id', 'origin_sow_id', 'target_workplace_id', 'origin_workplace_id'])
            ->groupBy('user_id');

        return $engineers->each(function (User $eng) use ($recentRotations) {
            $history = $recentRotations->get($eng->id, collect());
            $eng->setAttribute('current_sow_id', $this->resolveLatestField($history, 'target_sow_id', 'origin_sow_id'));
            $eng->setAttribute('current_workplace_id', $this->resolveLatestField($history, 'target_workplace_id', 'origin_workplace_id'));
        });
    }

    /**
     * Detect an engineer's current SOW and Workplace from active/completed rotation records.
     *
     * @return array{origin_sow_id: int|null, origin_workplace_id: int|null}
     */
    private function detectCurrentOriginForUser(int $userId): array
    {
        $history = UserRotation::query()
            ->where('user_id', $userId)
            ->whereIn('status', [RotationStatus::Active->value, RotationStatus::Completed->value])
            ->orderByDesc('id')
            ->get(['target_sow_id', 'origin_sow_id', 'target_workplace_id', 'origin_workplace_id']);

        return [
            'origin_sow_id' => $this->resolveLatestField($history, 'target_sow_id', 'origin_sow_id'),
            'origin_workplace_id' => $this->resolveLatestField($history, 'target_workplace_id', 'origin_workplace_id'),
        ];
    }

    /**
     * Resolve latest non-null target ID from rotation history, falling back to origin ID if needed.
     */
    private function resolveLatestField(Collection $history, string $targetColumn, string $originColumn): ?int
    {
        $latestTarget = $history->first(fn ($row) => !empty($row->{$targetColumn}));
        if ($latestTarget) {
            return (int) $latestTarget->{$targetColumn};
        }

        $latestOrigin = $history->first(fn ($row) => !empty($row->{$originColumn}));

        return $latestOrigin ? (int) $latestOrigin->{$originColumn} : null;
    }

    /**
     * Get aggregate statistics for monitoring KPI cards.
     */
    public function getMonitoringStats(?int $userId = null): array
    {
        $activeQuery = UserRotation::query()
            ->whereIn('status', [RotationStatus::Assigned, RotationStatus::Active]);

        if ($userId !== null) {
            $activeQuery->whereParticipantOrPic($userId);
        }

        $totalActive = (clone $activeQuery)->count();

        $criticalCount = (clone $activeQuery)
            ->where('is_permanent', false)
            ->whereNotNull('end_date')
            ->where('end_date', '<=', now()->addDays(7)->toDateString())
            ->count();

        $permanentCount = (clone $activeQuery)
            ->where('is_permanent', true)
            ->count();

        $historyQuery = UserRotation::query()
            ->whereNotIn('status', [RotationStatus::Draft]);

        if ($userId !== null) {
            $historyQuery->whereParticipantOrPic($userId);
        }

        $totalHistory = $historyQuery->count();

        return [
            'total_active' => $totalActive,
            'critical_count' => $criticalCount,
            'permanent_count' => $permanentCount,
            'total_history' => $totalHistory,
        ];
    }

    /**
     * Get aggregate statistics for Feedback & Evaluation Hub KPI cards and tab counters.
     */
    public function getEvaluationStats(User $actingUser, ?int $scopedUserId = null): array
    {
        $baseQuery = UserRotation::query()
            ->whereIn('status', [
                RotationStatus::Active,
                RotationStatus::Completed,
            ]);

        if ($scopedUserId !== null) {
            $baseQuery->whereParticipantOrPic($scopedUserId);
        }

        $totalCount = (clone $baseQuery)->count();
        $needsActionCount = (clone $baseQuery)->whereNeedsEvaluationBy($actingUser)->count();
        $myEvaluatedCount = (clone $baseQuery)
            ->whereHas('evaluations', fn ($q) => $q->where('evaluator_id', $actingUser->id))
            ->count();
        $hasFeedbackCount = (clone $baseQuery)->whereHas('evaluations')->count();
        $picEvaluatedCount = (clone $baseQuery)
            ->whereHas('evaluations', function ($q) {
                $q->whereIn('evaluator_role', [
                    EvaluatorRole::Pic->value,
                    EvaluatorRole::Supervisor->value,
                    EvaluatorRole::Client->value,
                ]);
            })
            ->count();
        $waitingPicCount = max(0, $totalCount - $picEvaluatedCount);

        $avgRaw = RotationEvaluation::query()
            ->whereIn('rotation_id', (clone $baseQuery)->select('id'))
            ->selectRaw('AVG((COALESCE(technical_score, 0) + COALESCE(adaptability_score, 0) + COALESCE(sow_compliance_score, 0)) / 3.0) as avg_score')
            ->value('avg_score');

        return [
            'total_count' => $totalCount,
            'needs_action_count' => $needsActionCount,
            'my_evaluated_count' => $myEvaluatedCount,
            'has_feedback_count' => $hasFeedbackCount,
            'pic_evaluated_count' => $picEvaluatedCount,
            'waiting_pic_count' => $waitingPicCount,
            'overall_avg' => $avgRaw !== null ? round((float) $avgRaw, 1) : 0,
        ];
    }

    /**
     * Find an existing pending or active rotation whose date range overlaps the given period.
     */
    public function findOverlappingRotation(
        int $userId,
        string $startDate,
        ?string $endDate = null,
        bool $isPermanent = false,
        ?int $excludeRotationId = null
    ): ?UserRotation {
        $effectiveReqEnd = $isPermanent ? null : ($endDate ?? $startDate);

        return UserRotation::query()
            ->where('user_id', $userId)
            ->whereNotNull('start_date')
            ->when($excludeRotationId !== null, fn ($q) => $q->where('id', '!=', $excludeRotationId))
            ->whereIn('status', [
                RotationStatus::Draft->value,
                RotationStatus::Requested->value,
                RotationStatus::Assigned->value,
                RotationStatus::Active->value,
            ])
            ->when($effectiveReqEnd !== null, fn ($q) => $q->whereDate('start_date', '<=', $effectiveReqEnd))
            ->where(function ($q) use ($startDate) {
                $q->whereDate('end_date', '>=', $startDate)
                    ->orWhere(function ($fallback) use ($startDate) {
                        $fallback->whereNull('end_date')
                            ->whereDate('start_date', '>=', $startDate);
                    });
            })
            ->orderBy('start_date')
            ->first();
    }

    /**
     * Get the user's booked date ranges for pending or active rotations.
     *
     * @return array<int, array{start_date: string, end_date: string|null, is_permanent: bool, status: string}>
     */
    public function getBookedRequestDates(int $userId, ?int $excludeRotationId = null): array
    {
        $items = UserRotation::query()
            ->where('user_id', $userId)
            ->whereNotNull('start_date')
            ->when($excludeRotationId !== null, fn ($q) => $q->where('id', '!=', $excludeRotationId))
            ->whereIn('status', [
                RotationStatus::Draft->value,
                RotationStatus::Requested->value,
                RotationStatus::Assigned->value,
                RotationStatus::Active->value,
            ])
            ->orderBy('start_date')
            ->get(['start_date', 'end_date', 'is_permanent', 'status']);

        return $this->mapBookedRanges($items);
    }

    /**
     * Get booked date ranges grouped by user ID for multiple engineers.
     *
     * @param  array<int, int>  $userIds
     * @return array<int, array<int, array{start_date: string, end_date: string|null, is_permanent: bool, status: string}>>
     */
    public function getBookedDatesMapForUsers(array $userIds, ?int $excludeRotationId = null): array
    {
        if (empty($userIds)) {
            return [];
        }

        return UserRotation::query()
            ->whereIn('user_id', $userIds)
            ->whereNotNull('start_date')
            ->when($excludeRotationId !== null, fn ($q) => $q->where('id', '!=', $excludeRotationId))
            ->whereIn('status', [
                RotationStatus::Draft->value,
                RotationStatus::Requested->value,
                RotationStatus::Assigned->value,
                RotationStatus::Active->value,
            ])
            ->orderBy('start_date')
            ->get(['user_id', 'start_date', 'end_date', 'is_permanent', 'status'])
            ->groupBy('user_id')
            ->map(fn (Collection $items) => $this->mapBookedRanges($items))
            ->all();
    }

    /**
     * @return array<int, array{start_date: string, end_date: string|null, is_permanent: bool, status: string}>
     */
    private function mapBookedRanges(Collection $items): array
    {
        return $items
            ->unique(fn (UserRotation $rotation) => implode('|', [
                $rotation->start_date?->toDateString() ?? '',
                $rotation->end_date?->toDateString() ?? '',
                $rotation->is_permanent ? '1' : '0',
            ]))
            ->map(fn (UserRotation $rotation) => [
                'start_date' => $rotation->start_date->toDateString(),
                'end_date' => $rotation->end_date?->toDateString(),
                'is_permanent' => (bool) $rotation->is_permanent,
                'status' => $rotation->status->value,
            ])
            ->values()
            ->all();
    }
}
