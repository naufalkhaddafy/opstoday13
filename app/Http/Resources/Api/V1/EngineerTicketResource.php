<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EngineerTicketResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'ticket_no' => $this->ticket_no,
            'title' => $this->title,
            'category' => $this->category,
            'sub_category' => $this->sub_category,
            'status' => $this->status?->value ?? (string) $this->status,
            'work_group' => $this->work_group,
            'computer_name' => $this->computer_name,
            'requested_for' => $this->requested_for,
            'requested_by' => $this->requested_by,
            'engineer' => $this->whenLoaded('assignedUser', fn () => $this->assignedUser
                ? EngineerSummaryResource::make($this->assignedUser)->resolve($request)
                : null),
            'dates' => [
                'api_creation_date' => $this->api_creation_date?->toDateString(),
                'first_seen_at' => $this->first_seen_at?->toIso8601String(),
                'in_progress_at' => $this->in_progress_at?->toIso8601String(),
                'status_changed_at' => $this->status_changed_at?->toIso8601String(),
                'completed_date' => $this->completed_date?->toDateString(),
                'last_synced_at' => $this->last_synced_at?->toIso8601String(),
                'updated_at' => $this->updated_at?->toIso8601String(),
            ],
            'metrics' => [
                'response_time_seconds' => $this->response_time_seconds,
                'dispatch_time_seconds' => $this->dispatch_time_seconds,
                'resolution_time_hours' => $this->resolution_time !== null ? (float) $this->resolution_time : null,
                'pending_time_seconds' => $this->pending_time_seconds,
            ],
        ];
    }
}
