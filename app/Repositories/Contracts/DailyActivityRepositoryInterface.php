<?php

namespace App\Repositories\Contracts;

use App\Models\DailyActivity;
use Carbon\CarbonImmutable;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface DailyActivityRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $filters
     */
    public function paginateForOperational(array $filters, int $perPage = 15): LengthAwarePaginator;

    /**
     * @param  array<string, mixed>  $filters
     * @return Collection<int, DailyActivity>
     */
    public function listForExport(array $filters): Collection;

    /**
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function getOperationalSummary(array $filters): array;

    /**
     * @param  string|list<string>|null  $workGroup
     * @return Collection<int, DailyActivity>
     */
    public function getForPublicDashboard(
        CarbonImmutable $dateFrom,
        CarbonImmutable $dateTo,
        ?int $companyId = null,
        string|array|null $workGroup = null,
        ?string $search = null,
        int $limit = 150,
    ): Collection;

    /**
     * @param  string|list<string>|null  $workGroup
     * @return array<string, mixed>
     */
    public function getPublicDashboardSummary(
        CarbonImmutable $dateFrom,
        CarbonImmutable $dateTo,
        ?int $companyId = null,
        string|array|null $workGroup = null,
        ?string $search = null,
    ): array;

    /**
     * @param  array<string, mixed>  $data
     */
    public function createSingle(array $data): DailyActivity;

    /**
     * @param  list<array<string, mixed>>  $items
     * @return Collection<int, DailyActivity>
     */
    public function createBatch(array $items): Collection;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(DailyActivity $dailyActivity, array $data): DailyActivity;

    public function delete(DailyActivity $dailyActivity): void;
}
