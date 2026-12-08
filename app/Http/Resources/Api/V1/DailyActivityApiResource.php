<?php

namespace App\Http\Resources\Api\V1;

use App\Models\DailyActivity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DailyActivity */
class DailyActivityApiResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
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
            'engineer' => $this->whenLoaded('user', fn () => $this->user
                ? EngineerSummaryResource::make($this->user)->resolve($request)
                : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
