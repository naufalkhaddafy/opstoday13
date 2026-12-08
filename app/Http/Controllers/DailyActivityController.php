<?php

namespace App\Http\Controllers;

use App\Enums\RoleName;
use App\Exports\DailyActivitiesExport;
use App\Http\Requests\DailyActivity\StoreDailyActivityRequest;
use App\Http\Requests\DailyActivity\UpdateDailyActivityRequest;
use App\Http\Resources\DailyActivity\DailyActivityPageResource;
use App\Models\DailyActivity;
use App\Models\User;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use App\Repositories\Contracts\ShiftRepositoryInterface;
use App\Services\DailyActivity\DailyActivityShiftResolver;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DailyActivityController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly DailyActivityRepositoryInterface $activities,
        private readonly CompanyRepositoryInterface $companies,
        private readonly ShiftRepositoryInterface $shifts,
        private readonly DailyActivityShiftResolver $shiftResolver,
    ) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', DailyActivity::class);

        $authUser = $request->user();
        $canSelectUser = $this->canManageOthers($authUser);
        $filters = $this->resolveFilters($request, $authUser, $canSelectUser);

        $paginator = $this->activities->paginateForOperational($filters, 15);
        $summary = $this->activities->getOperationalSummary($filters);

        $engineers = $canSelectUser
            ? User::query()
                ->where('is_active', true)
                ->whereDoesntHave('roles', fn (Builder $q) => $q->where('name', RoleName::PoolAccount->value))
                ->when(
                    $authUser->hasRole(RoleName::Supv->value) && $authUser->company_id !== null,
                    fn (Builder $q) => $q->where('company_id', $authUser->company_id)
                )
                ->orderBy('name')
                ->get(['id', 'name', 'employee_id', 'company_id'])
            : collect([$authUser]);

        return Inertia::render(
            'daily-activities/index',
            DailyActivityPageResource::make([
                'activities' => $paginator,
                'summary' => $summary,
                'filters' => $filters,
                'shifts' => $this->shifts->all(),
                'companies' => $this->companies->all(),
                'engineers' => $engineers,
                'can_select_user' => $canSelectUser,
            ])->resolve($request)
        );
    }

    public function store(StoreDailyActivityRequest $request): RedirectResponse
    {
        $this->authorize('create', DailyActivity::class);

        $authUser = $request->user();
        $validated = $request->validated();
        $targetUser = $this->resolveTargetUser($authUser, $validated['user_id'] ?? null);
        $resolvedShift = $this->shiftResolver->resolve($targetUser, $validated['activity_date'], $validated);

        $this->activities->createSingle([
            'user_id' => $targetUser->id,
            'shift_id' => $resolvedShift['shift_id'],
            'shift_name' => $resolvedShift['shift_name'],
            'activity_date' => $validated['activity_date'],
            'activity' => trim($validated['activity']),
            'description' => isset($validated['description']) && trim((string) $validated['description']) !== ''
                ? trim((string) $validated['description'])
                : null,
            'source' => 'web',
            'created_by' => $authUser->id,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Daily activity berhasil dicatat.']);

        return back();
    }

    public function update(UpdateDailyActivityRequest $request, DailyActivity $dailyActivity): RedirectResponse
    {
        $this->authorize('update', $dailyActivity);

        $authUser = $request->user();
        $validated = $request->validated();

        $targetUser = $dailyActivity->user ?? $authUser;
        if ($this->canManageOthers($authUser) && ! empty($validated['user_id'])) {
            $targetUser = $this->resolveTargetUser($authUser, $validated['user_id']);
        }

        $resolvedShift = $this->shiftResolver->resolve($targetUser, $validated['activity_date'], $validated);

        $this->activities->update($dailyActivity, [
            'user_id' => $targetUser->id,
            'shift_id' => $resolvedShift['shift_id'],
            'shift_name' => $resolvedShift['shift_name'],
            'activity_date' => $validated['activity_date'],
            'activity' => trim($validated['activity']),
            'description' => isset($validated['description']) && trim((string) $validated['description']) !== ''
                ? trim((string) $validated['description'])
                : null,
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Daily activity berhasil diperbarui.']);

        return back();
    }

    public function destroy(DailyActivity $dailyActivity): RedirectResponse
    {
        $this->authorize('delete', $dailyActivity);

        $this->activities->delete($dailyActivity);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Daily activity berhasil dihapus.']);

        return back();
    }

    public function export(Request $request): BinaryFileResponse
    {
        $this->authorize('viewAny', DailyActivity::class);

        $authUser = $request->user();
        $filters = $this->resolveFilters($request, $authUser, $this->canManageOthers($authUser));
        $filename = "Daily_Activities_{$filters['date_from']}_to_{$filters['date_to']}.xlsx";

        return Excel::download(new DailyActivitiesExport($filters), $filename);
    }

    private function canManageOthers(User $user): bool
    {
        return $user->hasRole(RoleName::SuperAdmin->value) || $user->hasRole(RoleName::Supv->value);
    }

    private function resolveTargetUser(User $actor, mixed $requestedUserId): User
    {
        if (! $this->canManageOthers($actor) || empty($requestedUserId)) {
            return $actor;
        }

        $target = User::query()
            ->where('is_active', true)
            ->whereDoesntHave('roles', fn (Builder $q) => $q->where('name', RoleName::PoolAccount->value))
            ->findOrFail((int) $requestedUserId);

        if ($actor->hasRole(RoleName::Supv->value) && $actor->company_id !== null && $target->company_id !== $actor->company_id) {
            abort(403, 'Anda hanya dapat mencatat aktivitas untuk anggota perusahaan Anda.');
        }

        return $target;
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveFilters(Request $request, User $authUser, bool $canManageOthers): array
    {
        $timezone = (string) config('app.timezone', 'Asia/Makassar');
        $today = CarbonImmutable::now($timezone);

        $dateFrom = (string) $request->input('date_from', $today->startOfMonth()->toDateString());
        $dateTo = (string) $request->input('date_to', $today->toDateString());

        $filters = [
            'search' => $request->input('search', ''),
            'date_from' => $dateFrom,
            'date_to' => $dateTo,
            'shift_id' => $request->input('shift_id', 'all'),
            'source' => $request->input('source', 'all'),
            'company_id' => $request->input('company_id', 'all'),
            'user_id' => $canManageOthers ? $request->input('user_id', 'all') : (string) $authUser->id,
        ];

        if ($authUser->hasRole(RoleName::Supv->value) && $authUser->company_id !== null) {
            $filters['company_id'] = (string) $authUser->company_id;
        }

        return $filters;
    }
}
