<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListAttendanceRequest;
use App\Http\Resources\Api\V1\EngineerAttendanceResource;
use App\Models\ApiToken;
use App\Repositories\Contracts\OpenApiQueryRepositoryInterface;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AttendanceApiController extends Controller
{
    public function __construct(
        private readonly OpenApiQueryRepositoryInterface $queries,
    ) {}

    public function index(ListAttendanceRequest $request): AnonymousResourceCollection
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $filters = $request->resolvedFilters();
        $perPage = (int) ($filters['per_page'] ?? 50);

        $attendance = $this->queries->paginateAttendance($filters, $perPage, $token->company_id);

        return EngineerAttendanceResource::collection($attendance)->additional([
            'meta_period' => [
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'mode' => $filters['period_mode'],
            ],
        ]);
    }
}
