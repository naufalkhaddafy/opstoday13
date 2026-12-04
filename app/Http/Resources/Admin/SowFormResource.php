<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SowFormResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $sow = $this->resource['sow'] ?? null;
        $picUsers = $this->resource['picUsers'] ?? collect();

        return [
            'sow' => $sow ? [
                'id' => $sow->id,
                'code' => $sow->code,
                'title' => $sow->title,
                'department' => $sow->department,
                'pic_user_id' => $sow->pic_user_id,
                'required_skills' => $sow->required_skills ?: [],
                'is_active' => (bool) $sow->is_active,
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
