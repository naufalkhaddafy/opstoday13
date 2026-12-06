<?php

namespace App\Repositories\Eloquent;

use App\Enums\RoleName;
use App\Models\AttendanceDay;
use App\Models\Ticket;
use App\Models\User;
use App\Repositories\Contracts\OpenApiQueryRepositoryInterface;
use App\Services\Api\OpenApiMetricsSummarizer;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class OpenApiQueryRepository implements OpenApiQueryRepositoryInterface
{
    public function __construct(
        private readonly OpenApiMetricsSummarizer $summarizer,
    ) {}

    public function paginateEngineerRecords(
        array $filters,
        int $perPage = 10,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator {
        $paginator = $this->baseEngineerQuery($filters, $scopedCompanyId)
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();

        $engineerIds = $paginator->getCollection()->pluck('id')->all();
        $bundled = $this->loadBundledRecordsForEngineers($engineerIds, $filters);

        $paginator->setCollection(
            $paginator->getCollection()->map(
                fn (User $engineer): array => $this->assembleEngineerBundle($engineer, $filters, $bundled)
            )
        );

        return $paginator;
    }

    public function findEngineerRecords(
        string $identifier,
        array $filters,
        ?int $scopedCompanyId = null,
    ): ?array {
        $query = $this->baseEngineerQuery($filters, $scopedCompanyId, allowInactiveWhenDirect: true);

        $query->where(function (Builder $q) use ($identifier): void {
            if (ctype_digit($identifier)) {
                $q->where('id', (int) $identifier)
                    ->orWhere('employee_id', $identifier);
            } else {
                $q->where('employee_id', $identifier);
            }
        });

        $engineer = $query->first();
        if (! $engineer) {
            return null;
        }

        $bundled = $this->loadBundledRecordsForEngineers([$engineer->id], $filters);

        return $this->assembleEngineerBundle($engineer, $filters, $bundled);
    }

    public function paginateTickets(
        array $filters,
        int $perPage = 25,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator {
        $query = Ticket::query()
            ->with(['assignedUser.company:id,name', 'assignedUser.group:id,name'])
            ->whereNull('disappeared_at');

        $onlyAssigned = $filters['only_assigned'] ?? true;
        $companyId = $scopedCompanyId ?? ($filters['company_id'] ?? null);

        if ($onlyAssigned) {
            $query->whereNotNull('assigned_to_user_id')
                ->whereHas('assignedUser.roles', fn (Builder $q) => $q->where('name', RoleName::Engineer->value));
        }

        if ($companyId !== null || ! empty($filters['group_id']) || ! empty($filters['engineer_id']) || ! empty($filters['employee_id'])) {
            $query->whereHas('assignedUser', function (Builder $q) use ($companyId, $filters): void {
                if ($companyId !== null) {
                    $q->where('company_id', (int) $companyId);
                }
                if (! empty($filters['group_id'])) {
                    $q->where('group_id', (int) $filters['group_id']);
                }
                if (! empty($filters['engineer_id'])) {
                    $q->where('id', (int) $filters['engineer_id']);
                }
                if (! empty($filters['employee_id'])) {
                    $q->where('employee_id', $filters['employee_id']);
                }
            });
        }

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('ticket_no', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhereHas('assignedUser', fn (Builder $u) => $u->where('name', 'like', "%{$search}%"));
            });
        }

        $this->applyTicketDateFilter($query, $filters);

        return $query
            ->orderByRaw("CASE WHEN status = 'closed' THEN 1 ELSE 0 END")
            ->orderByRaw('COALESCE(completed_date, status_changed_at) DESC')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findTicketByNo(string $ticketNo, ?int $scopedCompanyId = null): ?Ticket
    {
        $query = Ticket::query()
            ->with(['assignedUser.company:id,name', 'assignedUser.group:id,name'])
            ->whereNull('disappeared_at')
            ->where('ticket_no', $ticketNo);

        if ($scopedCompanyId !== null) {
            $query->whereHas('assignedUser', fn (Builder $q) => $q->where('company_id', $scopedCompanyId));
        }

        return $query->first();
    }

    public function paginateAttendance(
        array $filters,
        int $perPage = 50,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator {
        $query = AttendanceDay::query()
            ->with(['user.company:id,name', 'user.group:id,name', 'shift:id,name,start_time,end_time'])
            ->whereHas('user.roles', fn (Builder $q) => $q->where('name', RoleName::Engineer->value));

        $companyId = $scopedCompanyId ?? ($filters['company_id'] ?? null);

        if ($companyId !== null) {
            $query->whereHas('user', fn (Builder $q) => $q->where('company_id', (int) $companyId));
        }

        if (! empty($filters['group_id']) || ! empty($filters['engineer_id']) || ! empty($filters['employee_id'])) {
            $query->whereHas('user', function (Builder $q) use ($filters): void {
                if (! empty($filters['group_id'])) {
                    $q->where('group_id', (int) $filters['group_id']);
                }
                if (! empty($filters['engineer_id'])) {
                    $q->where('id', (int) $filters['engineer_id']);
                }
                if (! empty($filters['employee_id'])) {
                    $q->where('employee_id', $filters['employee_id']);
                }
            });
        }

        if (! empty($filters['presence_status'])) {
            $query->where('presence_status', $filters['presence_status']);
        }

        if (! empty($filters['timing_status'])) {
            $query->where('timing_status', $filters['timing_status']);
        }

        $this->applyAttendanceDateFilter($query, $filters);

        return $query
            ->orderByDesc('work_date')
            ->orderBy('user_id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function paginateEngineers(
        array $filters,
        int $perPage = 50,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator {
        return $this->baseEngineerQuery($filters, $scopedCompanyId)
            ->orderBy('name')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<User>
     */
    private function baseEngineerQuery(
        array $filters,
        ?int $scopedCompanyId,
        bool $allowInactiveWhenDirect = false,
    ): Builder {
        $companyId = $scopedCompanyId ?? ($filters['company_id'] ?? null);

        $query = User::query()
            ->with(['company:id,name', 'group:id,name'])
            ->whereHas('roles', fn (Builder $q) => $q->where('name', RoleName::Engineer->value));

        if (! $allowInactiveWhenDirect && empty($filters['include_inactive'])) {
            $query->where('is_active', true);
        }

        if ($companyId !== null) {
            $query->where('company_id', (int) $companyId);
        }

        if (! empty($filters['group_id'])) {
            $query->where('group_id', (int) $filters['group_id']);
        }

        if (! empty($filters['engineer_id'])) {
            $query->where('id', (int) $filters['engineer_id']);
        }

        if (! empty($filters['employee_id'])) {
            $query->where('employee_id', $filters['employee_id']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%");
            });
        }

        return $query;
    }

    /**
     * Batch-load ticket & attendance collections for a page of engineer IDs (eliminates N+1 queries).
     *
     * @param  list<int>  $engineerIds
     * @param  array<string, mixed>  $filters
     * @return array{tickets: Collection<int, Collection<int, Ticket>>, attendance: Collection<int, Collection<int, AttendanceDay>>}
     */
    private function loadBundledRecordsForEngineers(array $engineerIds, array $filters): array
    {
        if (empty($engineerIds)) {
            return [
                'tickets' => collect(),
                'attendance' => collect(),
            ];
        }

        $includes = $filters['include'] ?? ['tickets', 'attendance'];

        $ticketsByUser = collect();
        if (in_array('tickets', $includes, true)) {
            $ticketQuery = Ticket::query()
                ->whereNull('disappeared_at')
                ->whereIn('assigned_to_user_id', $engineerIds);

            if (! empty($filters['status'])) {
                $ticketQuery->where('status', $filters['status']);
            }

            $this->applyTicketDateFilter($ticketQuery, $filters);

            $ticketsByUser = $ticketQuery
                ->orderByRaw("CASE WHEN status = 'closed' THEN 1 ELSE 0 END")
                ->orderByRaw('COALESCE(completed_date, status_changed_at) DESC')
                ->orderByDesc('id')
                ->get()
                ->groupBy('assigned_to_user_id');
        }

        $attendanceByUser = collect();
        if (in_array('attendance', $includes, true)) {
            $attendanceQuery = AttendanceDay::query()
                ->with('shift:id,name,start_time,end_time')
                ->whereIn('user_id', $engineerIds);

            if (! empty($filters['presence_status'])) {
                $attendanceQuery->where('presence_status', $filters['presence_status']);
            }

            if (! empty($filters['timing_status'])) {
                $attendanceQuery->where('timing_status', $filters['timing_status']);
            }

            $this->applyAttendanceDateFilter($attendanceQuery, $filters);

            $attendanceByUser = $attendanceQuery
                ->orderByDesc('work_date')
                ->get()
                ->groupBy('user_id');
        }

        return [
            'tickets' => $ticketsByUser,
            'attendance' => $attendanceByUser,
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @param  array{tickets: Collection<int, Collection<int, Ticket>>, attendance: Collection<int, Collection<int, AttendanceDay>>}  $bundled
     * @return array<string, mixed>
     */
    private function assembleEngineerBundle(User $engineer, array $filters, array $bundled): array
    {
        $includes = $filters['include'] ?? ['tickets', 'attendance'];
        $includeRecords = (bool) ($filters['include_records'] ?? true);

        /** @var Collection<int, Ticket> $ticketRows */
        $ticketRows = $bundled['tickets']->get($engineer->id, collect());
        /** @var Collection<int, AttendanceDay> $attendanceRows */
        $attendanceRows = $bundled['attendance']->get($engineer->id, collect());

        return [
            'engineer' => $engineer,
            'period' => [
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'mode' => $filters['period_mode'],
                'year' => $filters['year'] ?? null,
                'month' => $filters['month'] ?? null,
            ],
            'include_tickets' => in_array('tickets', $includes, true),
            'include_attendance' => in_array('attendance', $includes, true),
            'include_records' => $includeRecords,
            'ticket_summary' => $this->summarizer->summarizeTickets($ticketRows),
            'tickets' => $includeRecords ? $ticketRows->values() : collect(),
            'attendance_summary' => $this->summarizer->summarizeAttendance($attendanceRows),
            'attendance' => $includeRecords ? $attendanceRows->values() : collect(),
        ];
    }

    /**
     * @param  Builder<Ticket>  $query
     * @param  array<string, mixed>  $filters
     */
    private function applyTicketDateFilter(Builder $query, array $filters): void
    {
        if (! empty($filters['date_from']) && ! empty($filters['date_to'])) {
            $dateExpression = 'COALESCE(api_creation_date, first_seen_at, status_changed_at)';
            $query->whereRaw("DATE({$dateExpression}) BETWEEN ? AND ?", [
                $filters['date_from'],
                $filters['date_to'],
            ]);
        }

        if (! empty($filters['updated_since'])) {
            $since = CarbonImmutable::parse((string) $filters['updated_since'], config('app.timezone'));
            $query->where('updated_at', '>=', $since);
        }
    }

    /**
     * @param  Builder<AttendanceDay>  $query
     * @param  array<string, mixed>  $filters
     */
    private function applyAttendanceDateFilter(Builder $query, array $filters): void
    {
        if (! empty($filters['date_from']) && ! empty($filters['date_to'])) {
            $query->whereDate('work_date', '>=', $filters['date_from'])
                ->whereDate('work_date', '<=', $filters['date_to']);
        }

        if (! empty($filters['updated_since'])) {
            $since = CarbonImmutable::parse((string) $filters['updated_since'], config('app.timezone'));
            $query->where('updated_at', '>=', $since);
        }
    }
}
