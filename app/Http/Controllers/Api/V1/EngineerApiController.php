<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\EngineerRecordsRequest;
use App\Http\Requests\Api\V1\ListEngineersRequest;
use App\Http\Resources\Api\V1\EngineerCombinedRecordResource;
use App\Http\Resources\Api\V1\EngineerSummaryResource;
use App\Models\ApiToken;
use App\Repositories\Contracts\OpenApiQueryRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class EngineerApiController extends Controller
{
    public function __construct(
        private readonly OpenApiQueryRepositoryInterface $queries,
    ) {}

    public function index(ListEngineersRequest $request): AnonymousResourceCollection
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $validated = $request->validated();
        $perPage = (int) ($validated['per_page'] ?? 50);

        $engineers = $this->queries->paginateEngineers(
            $validated,
            $perPage,
            $token->company_id
        );

        return EngineerSummaryResource::collection($engineers);
    }

    public function records(EngineerRecordsRequest $request): AnonymousResourceCollection|JsonResponse
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $filters = $request->resolvedFilters();

        if ($denied = $this->authorizeRequestedScopes($token, $filters['include'])) {
            return $denied;
        }

        $perPage = (int) ($filters['per_page'] ?? 10);
        $records = $this->queries->paginateEngineerRecords($filters, $perPage, $token->company_id);

        return EngineerCombinedRecordResource::collection($records)->additional([
            'meta_period' => [
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'mode' => $filters['period_mode'],
            ],
        ]);
    }

    public function showRecords(EngineerRecordsRequest $request, string $identifier): EngineerCombinedRecordResource|JsonResponse
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $filters = $request->resolvedFilters();

        if ($denied = $this->authorizeRequestedScopes($token, $filters['include'])) {
            return $denied;
        }

        $bundle = $this->queries->findEngineerRecords($identifier, $filters, $token->company_id);
        if ($bundle === null) {
            return response()->json([
                'message' => 'Engineer not found or outside token company scope.',
            ], 404);
        }

        return EngineerCombinedRecordResource::make($bundle);
    }

    /**
     * @param  list<string>  $includes
     */
    private function authorizeRequestedScopes(ApiToken $token, array $includes): ?JsonResponse
    {
        if (in_array('tickets', $includes, true) && ! $token->hasAbility('tickets:read')) {
            return response()->json([
                'message' => 'Forbidden. Token lacks required scope: tickets:read.',
            ], 403);
        }

        if (in_array('attendance', $includes, true) && ! $token->hasAbility('attendance:read')) {
            return response()->json([
                'message' => 'Forbidden. Token lacks required scope: attendance:read.',
            ], 403);
        }

        return null;
    }
}
