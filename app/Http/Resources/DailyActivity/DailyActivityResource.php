<?php

namespace App\Http\Resources\DailyActivity;

use App\Models\DailyActivity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DailyActivity */
class DailyActivityResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();

        return [
            'id' => $this->id,
            'activity_date' => $this->activity_date?->toDateString(),
            'activity' => $this->activity,
            'description' => $this->description,
            'source' => $this->source,
            'shift_id' => $this->shift_id,
            'shift_name' => $this->resolvedShiftLabel(),
            'shift' => $this->whenLoaded('shift', fn () => $this->shift ? [
                'id' => $this->shift->id,
                'name' => $this->shift->name,
                'code' => $this->shift->code,
            ] : null),
            'user' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'employee_id' => $this->user->employee_id,
                'company' => $this->user->relationLoaded('company') && $this->user->company ? [
                    'id' => $this->user->company->id,
                    'name' => $this->user->company->name,
                ] : null,
                'group' => $this->user->relationLoaded('group') && $this->user->group ? [
                    'id' => $this->user->group->id,
                    'name' => $this->user->group->name,
                ] : null,
            ] : null),
            'creator' => $this->whenLoaded('creator', fn () => $this->creator ? [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ] : null),
            'can_edit' => $viewer !== null ? $viewer->can('update', $this->resource) : false,
            'can_delete' => $viewer !== null ? $viewer->can('delete', $this->resource) : false,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
