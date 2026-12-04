<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class WorkplaceFormResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $workplace = $this->resource['workplace'] ?? null;
        $picUsers = $this->resource['picUsers'] ?? collect();

        return [
            'workplace' => $workplace ? [
                'id' => $workplace->id,
                'code' => $workplace->code,
                'name' => $workplace->name,
                'region_or_site' => $workplace->region_or_site,
                'pic_user_id' => $workplace->pic_user_id,
                'is_active' => (bool) $workplace->is_active,
            ] : null,
            'picUsers' => collect($picUsers)->map(fn ($user) => [
                'id' => $user->id,
                'name' => $user->name,
                'employee_id' => $user->employee_id,
                'phone_number' => $user->phone_number,
            ])->values()->toArray(),
        ];
    }
}
