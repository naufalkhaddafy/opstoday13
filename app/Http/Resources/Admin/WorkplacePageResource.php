<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WorkplacePageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $paginator = $this->resource['workplaces'];

        return [
            'workplaces' => [
                'data' => collect($paginator->items())->map(fn ($wp) => [
                    'id' => $wp->id,
                    'code' => $wp->code,
                    'name' => $wp->name,
                    'region_or_site' => $wp->region_or_site,
                    'pic_user_id' => $wp->pic_user_id,
                    'pic_user' => $wp->picUser ? [
                        'id' => $wp->picUser->id,
                        'name' => $wp->picUser->name,
                        'employee_id' => $wp->picUser->employee_id,
                        'phone_number' => $wp->picUser->phone_number,
                    ] : null,
                    'is_active' => (bool) $wp->is_active,
                    'origin_rotations_count' => $wp->origin_rotations_count ?? 0,
                    'target_rotations_count' => $wp->target_rotations_count ?? 0,
                    'created_at' => $wp->created_at?->toIso8601String(),
                ])->toArray(),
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
            'filters' => $this->resource['filters'] ?? ['search' => ''],
        ];
    }
}
