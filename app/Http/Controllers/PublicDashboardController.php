<?php

namespace App\Http\Controllers;

use App\Http\Resources\PublicDashboardPageResource;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use App\Repositories\Contracts\TicketDashboardRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Services\Attendance\AttendanceAnalyticsService;
use App\Services\Attendance\ShiftAssignmentResolver;
use Carbon\CarbonImmutable;

use App\Models\Setting;
use App\Models\SharePointData;
use App\Exports\DashboardExport;
use App\Http\Requests\DashboardFilterRequest;
use Inertia\Inertia;
use Inertia\Response;

class PublicDashboardController extends Controller
{
    public function __construct(
        private readonly UserRepositoryInterface $users,
        private readonly TicketDashboardRepositoryInterface $tickets,
        private readonly CompanyRepositoryInterface $companies,
        private readonly AttendanceAnalyticsService $analyticsService,
        private readonly DailyActivityRepositoryInterface $dailyActivities,
    ) {}

    /**
     * Dashboard publik (tanpa login): ringkasan kehadiran & operasional tiket IT.
     */
    public function index(DashboardFilterRequest $request, ShiftAssignmentResolver $shiftResolver): Response
    {
        $timezone = config('app.timezone');
        $today = CarbonImmutable::now($timezone)->startOfDay();

        // No redirect needed – defaults are resolved inline so the URL stays clean as '/'.


        $dateFrom = CarbonImmutable::parse(
            $request->input('date_from', $today->toDateString()),
            $timezone,
        )->startOfDay();

        $dateTo = CarbonImmutable::parse(
            $request->input('date_to', $today->toDateString()),
            $timezone,
        )->startOfDay();

        if ($dateFrom->gt($dateTo)) {
            [$dateFrom, $dateTo] = [$dateTo, $dateFrom];
        }

        $leaderboardMonth = (int) $request->input('monthld', $today->month);
        $leaderboardYear = (int) $request->input('yearsld', $today->year);
        $leaderboardDateFrom = CarbonImmutable::create($leaderboardYear, $leaderboardMonth, 1, 0, 0, 0, $timezone)->startOfMonth();
        $leaderboardDateTo = $leaderboardDateFrom->endOfMonth();

        $companyInput = $request->input('company_id');
        $companyId = $companyInput && $companyInput !== 'all' ? (int) $companyInput : null;

        $search = $request->input('search');
        $sortBy = $request->input('sort_by');
        $sortDir = $request->input('sort_dir', 'desc');
        $status = $request->input('status');
        $workGroup = $request->validated('work_group');

        return Inertia::render(
            'public-dashboard',
            PublicDashboardPageResource::make([
                'users' => fn () => $this->users->activeForDashboard($dateFrom->toDateString(), $dateTo->toDateString(), $companyId, $workGroup),
                'attendanceDate' => $dateTo,
                'today' => $today,
                'shiftResolver' => $shiftResolver,
                'tickets' => fn () => $this->tickets->paginateLatest($dateFrom, $dateTo, $companyId, 10, $search, $sortBy, $sortDir, $status, $workGroup),
                'engineers' => fn () => $this->tickets->engineerSummaries($dateFrom, $dateTo, $companyId, $workGroup, $search, $status),
                'leaderboardEngineers' => fn () => $this->tickets->engineerSummaries($leaderboardDateFrom, $leaderboardDateTo, $companyId, $workGroup, $search, $status),
                'ticketStats' => fn () => $this->tickets->globalStats($dateFrom, $dateTo, $companyId, $workGroup, $search, $status),
                'kpiStats' => fn () => $this->tickets->kpiStats($dateFrom, $dateTo, $companyId, null, null, $workGroup, $search, $status),
                'initiatives' => fn () => SharePointData::ofType('initiative')->latest('last_synced_at')->get(),
                'dailyActivities' => fn () => [
                    'records' => $this->dailyActivities->getForPublicDashboard($dateFrom, $dateTo, $companyId, $workGroup, $search),
                    'summary' => $this->dailyActivities->getPublicDashboardSummary($dateFrom, $dateTo, $companyId, $workGroup, $search),
                ],
                'analytics' => fn () => [
                    'leaderboard' => $this->analyticsService->getDisciplineLeaderboard($leaderboardDateFrom, $leaderboardDateTo, $companyId, $workGroup),
                    'lateTrend' => $this->analyticsService->getLateTrend($dateFrom, $dateTo, $companyId, $workGroup),
                    'issueTrends' => $this->tickets->getTrendingKeywords($dateFrom, $dateTo, $companyId, 10, $workGroup, $search, $status),
                    'workGroupDistribution' => $this->tickets->getTicketsByWorkGroup($dateFrom, $dateTo, $companyId, $workGroup, $search, $status),
                    'slaTrend' => $this->tickets->getSlaTrend($dateFrom, $dateTo, $companyId, $workGroup, $search, $status),
                    'poolPerformance' => $this->tickets->getPoolPerformance($dateFrom, $dateTo, $companyId, $workGroup, $search, $status),
                ],
                'companies' => $this->companies->all(),
                'workGroups' => fn () => $this->tickets->getAvailableWorkGroups(),
                'filters' => [
                    'company_id' => $companyId,
                    'work_group' => $workGroup,
                    'date_from' => $dateFrom->toDateString(),
                    'date_to' => $dateTo->toDateString(),
                    'monthld' => $leaderboardMonth,
                    'yearsld' => $leaderboardYear,
                    'search' => $search,
                    'sort_by' => $sortBy,
                    'sort_dir' => $sortDir,
                    'status' => $status,
                    'slaHighTicketLoad' => (int) (Setting::where('key', 'sla_high_ticket_load')->value('value') ?? 10),
                    'defaults' => [
                        'company_id' => null,
                        'work_group' => [],
                        'date_from' => $today->toDateString(),
                        'date_to' => $today->toDateString(),
                        'monthld' => $today->month,
                        'yearsld' => $today->year,
                        'search' => null,
                        'sort_by' => null,
                        'sort_dir' => 'desc',
                        'status' => null,
                    ],
                ],
            ])->resolve()
        );
    }

    public function export(DashboardFilterRequest $request)
    {
        set_time_limit(300);

        $timezone = config('app.timezone');
        $today = CarbonImmutable::now($timezone)->startOfDay();

        $dateFrom = CarbonImmutable::parse(
            $request->input('date_from', $today->toDateString()),
            $timezone,
        )->startOfDay();

        $dateTo = CarbonImmutable::parse(
            $request->input('date_to', $today->toDateString()),
            $timezone,
        )->startOfDay();

        if ($dateFrom->gt($dateTo)) {
            [$dateFrom, $dateTo] = [$dateTo, $dateFrom];
        }

        $companyInput = $request->input('company_id');
        $companyId = $companyInput && $companyInput !== 'all' ? (int) $companyInput : null;

        $search = $request->input('search');
        $status = $request->input('status');

        $fileName = 'dashboard-export-' . $dateFrom->format('Y-m-d') . '-to-' . $dateTo->format('Y-m-d') . '.xlsx';
        return (new DashboardExport($dateFrom, $dateTo, $companyId, $search, $status, $request->validated('work_group'), $request->input('sort_by'), $request->input('sort_dir', 'desc')))->download($fileName);
    }
}
