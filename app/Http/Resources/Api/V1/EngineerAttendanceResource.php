<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EngineerAttendanceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'work_date' => $this->work_date?->toDateString(),
            'engineer' => $this->whenLoaded('user', fn () => $this->user
                ? EngineerSummaryResource::make($this->user)->resolve($request)
                : null),
            'shift' => $this->whenLoaded('shift', fn () => $this->shift ? [
                'id' => $this->shift->id,
                'name' => $this->shift->name,
                'start_time' => $this->shift->start_time,
                'end_time' => $this->shift->end_time,
            ] : null),
            'check_in_at' => $this->check_in_at?->toIso8601String(),
            'check_out_at' => $this->check_out_at?->toIso8601String(),
            'presence_status' => $this->presence_status?->value ?? (string) $this->presence_status,
            'timing_status' => $this->timing_status?->value ?? ($this->timing_status !== null ? (string) $this->timing_status : null),
            'durations' => [
                'late_minutes' => (int) $this->late_minutes,
                'early_leave_minutes' => (int) $this->early_leave_minutes,
                'overtime_minutes' => (int) $this->overtime_minutes,
            ],
            'computed_at' => $this->computed_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
