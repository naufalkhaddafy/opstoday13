<?php

namespace App\Http\Resources\DailyActivity;

use App\Models\Company;
use App\Models\Shift;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Pagination\LengthAwarePaginator;

class DailyActivityPageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var LengthAwarePaginator $paginator */
        $paginator = $this->resource['activities'];
        $shifts = $this->resource['shifts'];
        $companies = $this->resource['companies'];
        $engineers = $this->resource['engineers'];

        return [
            'activities' => [
                'data' => DailyActivityResource::collection($paginator->items())->resolve($request),
                'meta' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'from' => $paginator->firstItem(),
                    'to' => $paginator->lastItem(),
                    'links' => $paginator->linkCollection()->toArray(),
                ],
                'links' => [
                    'first' => $paginator->url(1),
                    'last' => $paginator->url($paginator->lastPage()),
                    'prev' => $paginator->previousPageUrl(),
                    'next' => $paginator->nextPageUrl(),
                ],
            ],
            'summary' => $this->resource['summary'],
            'filters' => $this->resource['filters'],
            'shifts' => $shifts->map(static fn (Shift $shift): array => [
                'id' => $shift->id,
                'name' => $shift->name,
                'code' => $shift->code,
            ])->values()->all(),
            'companies' => $companies->map(static fn (Company $company): array => [
                'id' => $company->id,
                'name' => $company->name,
            ])->values()->all(),
            'engineers' => $engineers->map(static fn (User $engineer): array => [
                'id' => $engineer->id,
                'name' => $engineer->name,
                'employee_id' => $engineer->employee_id,
                'company_id' => $engineer->company_id,
            ])->values()->all(),
            'can_select_user' => (bool) ($this->resource['can_select_user'] ?? false),
        ];
    }
}
