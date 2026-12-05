<?php

namespace App\Repositories\Contracts;

use App\Enums\RotationStatus;
use App\Models\User;
use App\Models\UserRotation;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface RotationRepositoryInterface
{
    /**
     * Get paginated rotation requests (for engineer self-service or supervisor review).
     */
    public function getPaginatedRequests(array $filters, ?int $userId = null, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get active rotations with remaining days calculation.
     */
    public function getActiveRotations(array $filters, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get rotation transition and historical audit logs.
     */
    public function getRotationHistory(array $filters, int $perPage = 15): LengthAwarePaginator;

    /**
     * Get evaluations summary and list.
     */
    public function getEvaluations(array $filters, ?int $userId = null, ?User $actingUser = null, int $perPage = 15): LengthAwarePaginator;

    /**
     * Find a single rotation with eager loaded relationships.
     */
    public function findById(int $id): ?UserRotation;

    /**
     * Create a new rotation request submitted by an engineer.
     */
    public function createRequest(array $data, int $userId): UserRotation;

    /**
     * Assign a rotation directly by a supervisor/admin.
     */
    public function assignRotation(array $data, int $assignerId): UserRotation;

    /**
     * Update an existing assigned or active rotation (e.g. upgrading workplace to combined by adding SOW).
     */
    public function updateActiveRotation(int $id, array $data, int $actorId): UserRotation;

    /**
     * Update rotation status (approve, reject, activate, complete, cancel).
     */
    public function updateStatus(int $id, RotationStatus $status, int $actorId, ?string $reason = null): UserRotation;

    /**
     * Submit an evaluation for a rotation.
     */
    public function submitEvaluation(int $id, array $data, int $evaluatorId): UserRotation;

    /**
     * Get cached list of active SOWs.
     */
    public function getAllSows(): Collection;

    /**
     * Get cached list of active Workplaces.
     */
    public function getAllWorkplaces(): Collection;

    /**
     * Get list of users eligible for rotation (engineers).
     */
    public function getEligibleEngineers(): Collection;

    /**
     * Get aggregate statistics for monitoring KPI cards.
     *
     * @return array{total_active: int, critical_count: int, permanent_count: int, total_history: int}
     */
    public function getMonitoringStats(?int $userId = null): array;

    /**
     * Get aggregate statistics for Feedback & Evaluation Hub KPI cards and tab counters.
     *
     * @return array{total_count: int, needs_action_count: int, my_evaluated_count: int, has_feedback_count: int, pic_evaluated_count: int, waiting_pic_count: int, overall_avg: float|int}
     */
    public function getEvaluationStats(User $actingUser, ?int $scopedUserId = null): array;

    /**
     * Find an existing pending or active rotation whose date range overlaps the given period.
     */
    public function findOverlappingRotation(
        int $userId,
        string $startDate,
        ?string $endDate = null,
        bool $isPermanent = false,
        ?int $excludeRotationId = null
    ): ?UserRotation;

    /**
     * Get the user's booked date ranges for pending or active rotations.
     *
     * @return array<int, array{start_date: string, end_date: string|null, is_permanent: bool, status: string}>
     */
    public function getBookedRequestDates(int $userId, ?int $excludeRotationId = null): array;

    /**
     * Get booked date ranges grouped by user ID for multiple engineers.
     *
     * @param  array<int, int>  $userIds
     * @return array<int, array<int, array{start_date: string, end_date: string|null, is_permanent: bool, status: string}>>
     */
    public function getBookedDatesMapForUsers(array $userIds, ?int $excludeRotationId = null): array;
}
