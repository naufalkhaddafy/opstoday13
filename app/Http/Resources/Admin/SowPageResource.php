<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SowPageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $paginator = $this->resource['sows'];

        return [
            'sows' => [
                'data' => collect($paginator->items())->map(fn ($sow) => [
                    'id' => $sow->id,
                    'code' => $sow->code,
                    'title' => $sow->title,
                    'department' => $sow->department,
                    'pic_user_id' => $sow->pic_user_id,
                    'pic_user' => $sow->picUser ? [
                        'id' => $sow->picUser->id,
                        'name' => $sow->picUser->name,
                        'employee_id' => $sow->picUser->employee_id,
                        'phone_number' => $sow->picUser->phone_number,
                    ] : null,
                    'required_skills' => $sow->required_skills ?: [],
                    'is_active' => (bool) $sow->is_active,
                    'origin_rotations_count' => $sow->origin_rotations_count ?? 0,
                    'target_rotations_count' => $sow->target_rotations_count ?? 0,
                    'created_at' => $sow->created_at?->toIso8601String(),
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
