<?php

namespace App\Repositories\Eloquent;

use App\Models\DailyActivity;
use App\Models\User;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DailyActivityRepository implements DailyActivityRepositoryInterface
{
    public function paginateForOperational(array $filters, int $perPage = 15): LengthAwarePaginator
    {
        return $this->operationalQuery($filters)
            ->orderByDesc('activity_date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function listForExport(array $filters): Collection
    {
        return $this->operationalQuery($filters)
            ->orderByDesc('activity_date')
            ->orderByDesc('id')
            ->get();
    }

    public function getOperationalSummary(array $filters): array
    {
        $base = $this->operationalQuery($filters);

        $total = (clone $base)->count();
        $webCount = (clone $base)->where('source', 'web')->count();
        $apiCount = (clone $base)->where('source', 'api')->count();
        $contributorsCount = (clone $base)->distinct('user_id')->count('user_id');

        return [
            'total' => $total,
            'web_count' => $webCount,
            'api_count' => $apiCount,
            'contributors_count' => $contributorsCount,
        ];
    }

    public function getForPublicDashboard(
        CarbonImmutable $dateFrom,
        CarbonImmutable $dateTo,
        ?int $companyId = null,
        string|array|null $workGroup = null,
        ?string $search = null,
        int $limit = 150,
    ): Collection {
        return $this->dashboardQuery($dateFrom, $dateTo, $companyId, $workGroup, $search)
            ->orderByDesc('activity_date')
            ->orderByDesc('id')
            ->limit($limit)
            ->get();
    }

    public function getPublicDashboardSummary(
        CarbonImmutable $dateFrom,
        CarbonImmutable $dateTo,
        ?int $companyId = null,
        string|array|null $workGroup = null,
        ?string $search = null,
    ): array {
        $rows = $this->dashboardQuery($dateFrom, $dateTo, $companyId, $workGroup, $search)->get();

        $total = $rows->count();
        $webCount = $rows->where('source', 'web')->count();
        $apiCount = $rows->where('source', 'api')->count();
        $activeEngineers = $rows->pluck('user_id')->unique()->count();

        $byShift = $rows
            ->groupBy(fn (DailyActivity $item): string => $item->resolvedShiftLabel() ?? 'Tanpa Shift')
            ->map(fn (Collection $group, string $label): array => [
                'shift' => $label,
                'total' => $group->count(),
            ])
            ->sortByDesc('total')
            ->values()
            ->all();

        $byEngineer = $rows
            ->groupBy('user_id')
            ->map(function (Collection $group): array {
                /** @var DailyActivity $first */
                $first = $group->first();

                return [
                    'user_id' => $first->user_id,
                    'name' => $first->user?->name ?? '-',
                    'employee_id' => $first->user?->employee_id,
                    'total' => $group->count(),
                ];
            })
            ->sortByDesc('total')
            ->values()
            ->all();

        return [
            'total' => $total,
            'active_engineers' => $activeEngineers,
            'web_count' => $webCount,
            'api_count' => $apiCount,
            'by_shift' => $byShift,
            'by_engineer' => $byEngineer,
        ];
    }

    public function createSingle(array $data): DailyActivity
    {
        $activity = DailyActivity::query()->create($data);

        return $activity->load(['user.company:id,name', 'user.group:id,name', 'shift:id,name,code', 'creator:id,name']);
    }

    public function createBatch(array $items): Collection
    {
        return DB::transaction(function () use ($items): Collection {
            $created = new EloquentCollection();

            foreach ($items as $item) {
                $created->push(DailyActivity::query()->create($item));
            }

            if ($created->isNotEmpty()) {
                $created->load(['user.company:id,name', 'user.group:id,name', 'shift:id,name,code', 'creator:id,name']);
            }

            return $created;
        });
    }

    public function update(DailyActivity $dailyActivity, array $data): DailyActivity
    {
        $dailyActivity->update($data);

        return $dailyActivity->fresh(['user.company:id,name', 'user.group:id,name', 'shift:id,name,code', 'creator:id,name']);
    }

    public function delete(DailyActivity $dailyActivity): void
    {
        $dailyActivity->delete();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<DailyActivity>
     */
    private function operationalQuery(array $filters): Builder
    {
        $query = DailyActivity::query()
            ->with([
                'user:id,name,employee_id,company_id,group_id',
                'user.company:id,name',
                'user.group:id,name',
                'shift:id,name,code',
                'creator:id,name',
            ]);

        if (! empty($filters['user_id']) && $filters['user_id'] !== 'all') {
            $query->where('user_id', (int) $filters['user_id']);
        }

        if (! empty($filters['company_id']) && $filters['company_id'] !== 'all') {
            $companyId = (int) $filters['company_id'];
            $query->whereHas('user', fn (Builder $u) => $u->where('company_id', $companyId));
        }

        if (! empty($filters['shift_id']) && $filters['shift_id'] !== 'all') {
            $query->where('shift_id', (int) $filters['shift_id']);
        }

        if (! empty($filters['source']) && $filters['source'] !== 'all') {
            $query->where('source', $filters['source']);
        }

        if (! empty($filters['date_from']) && ! empty($filters['date_to'])) {
            $query->whereBetween('activity_date', [$filters['date_from'], $filters['date_to']]);
        } elseif (! empty($filters['date'])) {
            $query->whereDate('activity_date', $filters['date']);
        } elseif (! empty($filters['month']) || ! empty($filters['year'])) {
            $timezone = (string) config('app.timezone', 'Asia/Makassar');
            $now = CarbonImmutable::now($timezone);
            $year = (int) ($filters['year'] ?? $now->year);

            if (! empty($filters['month'])) {
                $start = CarbonImmutable::create($year, (int) $filters['month'], 1, 0, 0, 0, $timezone);
                $query->whereBetween('activity_date', [$start->toDateString(), $start->endOfMonth()->toDateString()]);
            } else {
                $start = CarbonImmutable::create($year, 1, 1, 0, 0, 0, $timezone);
                $query->whereBetween('activity_date', [$start->toDateString(), $start->endOfYear()->toDateString()]);
            }
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('activity', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('shift_name', 'like', "%{$search}%")
                    ->orWhereHas('user', function (Builder $u) use ($search): void {
                        $u->where('name', 'like', "%{$search}%")
                            ->orWhere('employee_id', 'like', "%{$search}%");
                    });
            });
        }

        return $query;
    }

    /**
     * @param  string|list<string>|null  $workGroup
     * @return Builder<DailyActivity>
     */
    private function dashboardQuery(
        CarbonImmutable $dateFrom,
        CarbonImmutable $dateTo,
        ?int $companyId,
        string|array|null $workGroup,
        ?string $search,
    ): Builder {
        $visibleUserIds = User::visibleInDashboard()
            ->when($companyId, fn (Builder $q) => $q->where('company_id', $companyId))
            ->when($workGroup, function (Builder $q) use ($workGroup): void {
                $q->whereHas('group', fn (Builder $gq) => $gq->whereIn('name', (array) $workGroup));
            })
            ->pluck('id');

        $query = DailyActivity::query()
            ->with([
                'user:id,name,employee_id,company_id,group_id',
                'user.company:id,name',
                'user.group:id,name',
                'shift:id,name,code',
            ])
            ->whereIn('user_id', $visibleUserIds)
            ->whereBetween('activity_date', [$dateFrom->toDateString(), $dateTo->toDateString()]);

        if (! empty($search)) {
            $trimmed = trim((string) $search);
            $query->where(function (Builder $q) use ($trimmed): void {
                $q->where('activity', 'like', "%{$trimmed}%")
                    ->orWhere('description', 'like', "%{$trimmed}%")
                    ->orWhere('shift_name', 'like', "%{$trimmed}%")
                    ->orWhereHas('user', function (Builder $u) use ($trimmed): void {
                        $u->where('name', 'like', "%{$trimmed}%")
                            ->orWhere('employee_id', 'like', "%{$trimmed}%");
                    });
            });
        }

        return $query;
    }
}
