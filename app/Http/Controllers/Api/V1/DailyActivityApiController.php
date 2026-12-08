<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\RoleName;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListDailyActivitiesRequest;
use App\Http\Requests\Api\V1\StoreApiDailyActivityRequest;
use App\Http\Resources\Api\V1\DailyActivityApiResource;
use App\Models\ApiToken;
use App\Models\DailyActivity;
use App\Models\User;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use App\Services\DailyActivity\DailyActivityShiftResolver;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class DailyActivityApiController extends Controller
{
    public function __construct(
        private readonly DailyActivityRepositoryInterface $activities,
        private readonly DailyActivityShiftResolver $shiftResolver,
    ) {}

    public function index(ListDailyActivitiesRequest $request): AnonymousResourceCollection
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $filters = $request->resolvedFilters();
        $perPage = (int) ($filters['per_page'] ?? 25);
        $companyId = $token->company_id ?? ($filters['company_id'] ?? null);

        $query = DailyActivity::query()
            ->with(['user.company:id,name', 'user.group:id,name', 'shift:id,name,code'])
            ->whereHas('user', fn (Builder $u) => $u->visibleInApi())
            ->whereBetween('activity_date', [$filters['date_from'], $filters['date_to']]);

        if ($companyId !== null) {
            $query->whereHas('user', fn (Builder $u) => $u->where('company_id', (int) $companyId));
        }

        if (! empty($filters['group_id'])) {
            $query->whereHas('user', fn (Builder $u) => $u->where('group_id', (int) $filters['group_id']));
        }

        if (! empty($filters['engineer_id'])) {
            $query->where('user_id', (int) $filters['engineer_id']);
        }

        if (! empty($filters['employee_id'])) {
            $query->whereHas('user', fn (Builder $u) => $u->where('employee_id', $filters['employee_id']));
        }

        if (! empty($filters['shift_id'])) {
            $query->where('shift_id', (int) $filters['shift_id']);
        }

        if (! empty($filters['source'])) {
            $query->where('source', $filters['source']);
        }

        if (! empty($filters['search'])) {
            $search = trim((string) $filters['search']);
            $query->where(function (Builder $q) use ($search): void {
                $q->where('activity', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('shift_name', 'like', "%{$search}%");
            });
        }

        $paginator = $query
            ->orderByDesc('activity_date')
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return DailyActivityApiResource::collection($paginator)->additional([
            'meta_period' => [
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'mode' => $filters['period_mode'],
            ],
        ]);
    }

    public function store(StoreApiDailyActivityRequest $request): JsonResponse
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $items = $request->normalizedItems();
        $isBatch = $request->has('activities');

        $recordsToInsert = [];

        foreach ($items as $index => $item) {
            $targetUser = $this->resolveAuthorizedEngineer($item, $token, $isBatch ? $index : null);
            $resolvedShift = $this->shiftResolver->resolve($targetUser, $item['activity_date'], $item);
            $source = ! empty($item['source']) ? trim((string) $item['source']) : 'api';

            $recordsToInsert[] = [
                'user_id' => $targetUser->id,
                'shift_id' => $resolvedShift['shift_id'],
                'shift_name' => $resolvedShift['shift_name'],
                'activity_date' => $item['activity_date'],
                'activity' => trim((string) $item['activity']),
                'description' => isset($item['description']) && trim((string) $item['description']) !== ''
                    ? trim((string) $item['description'])
                    : null,
                'source' => $source,
                'api_token_id' => $token->id,
                'created_by' => null,
            ];
        }

        $created = $this->activities->createBatch($recordsToInsert);

        if (! $isBatch) {
            return response()->json([
                'message' => 'Daily activity recorded.',
                'data' => DailyActivityApiResource::make($created->first())->resolve($request),
            ], 201);
        }

        return response()->json([
            'message' => 'Daily activities recorded.',
            'inserted_count' => $created->count(),
            'data' => DailyActivityApiResource::collection($created)->resolve($request),
        ], 201);
    }

    /**
     * @param  array<string, mixed>  $item
     */
    private function resolveAuthorizedEngineer(array $item, ApiToken $token, ?int $batchIndex): User
    {
        $prefix = $batchIndex !== null ? "activities.{$batchIndex}." : '';

        $query = User::query()
            ->where('is_active', true)
            ->whereDoesntHave('roles', fn (Builder $q) => $q->where('name', RoleName::PoolAccount->value));

        $userId = $item['engineer_id'] ?? $item['user_id'] ?? null;
        if (! empty($userId)) {
            $query->where('id', (int) $userId);
        } elseif (! empty($item['employee_id'])) {
            $query->where('employee_id', trim((string) $item['employee_id']));
        }

        $user = $query->first();

        if (! $user) {
            throw ValidationException::withMessages([
                "{$prefix}employee_id" => ['User / engineer aktif tidak ditemukan.'],
            ]);
        }

        if ($token->company_id !== null && $user->company_id !== $token->company_id) {
            abort(403, 'Forbidden. Target user is outside token company scope.');
        }

        return $user;
    }
}
