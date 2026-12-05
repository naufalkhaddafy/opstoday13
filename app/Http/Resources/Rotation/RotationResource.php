<?php

namespace App\Http\Resources\Rotation;

use App\Enums\RotationStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;

class RotationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $rejectionHistory = $this->resource->relationLoaded('histories')
            ? $this->resource->histories
                ->sortByDesc('id')
                ->first(fn ($h) => $h->action === 'status_changed' && ($h->state_changes['to'] ?? null) === 'rejected')
            : null;

        return [
            'id' => $this->resource->id,
            'user_id' => $this->resource->user_id,
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->resource->user->id,
                'name' => $this->resource->user->name,
                'employee_id' => $this->resource->user->employee_id,
                'email' => $this->resource->user->email,
                'company' => $this->resource->user->relationLoaded('company') && $this->resource->user->company
                    ? ['id' => $this->resource->user->company->id, 'name' => $this->resource->user->company->name]
                    : null,
            ]),
            'rotation_type' => $this->resource->rotation_type?->value ?? $this->resource->rotation_type,
            'status' => $this->resource->status?->value ?? $this->resource->status,
            'origin_sow' => $this->whenLoaded('originSow', fn () => $this->resource->originSow ? [
                'id' => $this->resource->originSow->id,
                'code' => $this->resource->originSow->code,
                'title' => $this->resource->originSow->title,
                'department' => $this->resource->originSow->department,
            ] : null),
            'target_sow' => $this->whenLoaded('targetSow', fn () => $this->resource->targetSow ? [
                'id' => $this->resource->targetSow->id,
                'code' => $this->resource->targetSow->code,
                'title' => $this->resource->targetSow->title,
                'department' => $this->resource->targetSow->department,
            ] : null),
            'sow_compliance_status' => $this->resource->sow_compliance_status?->value ?? $this->resource->sow_compliance_status,
            'sow_compliance_notes' => $this->resource->sow_compliance_notes,
            'origin_workplace' => $this->whenLoaded('originWorkplace', fn () => $this->resource->originWorkplace ? [
                'id' => $this->resource->originWorkplace->id,
                'code' => $this->resource->originWorkplace->code,
                'name' => $this->resource->originWorkplace->name,
            ] : null),
            'target_workplace' => $this->whenLoaded('targetWorkplace', fn () => $this->resource->targetWorkplace ? [
                'id' => $this->resource->targetWorkplace->id,
                'code' => $this->resource->targetWorkplace->code,
                'name' => $this->resource->targetWorkplace->name,
            ] : null),
            'responsible_pics' => $this->resource->getResponsiblePics(),
            'can_review' => $user ? Gate::forUser($user)->allows('updateStatus', $this->resource) : false,
            'can_update' => $user && in_array($this->resource->status, [RotationStatus::Assigned, RotationStatus::Active], true)
                ? Gate::forUser($user)->allows('update', $this->resource)
                : false,
            'rejection_reason' => $rejectionHistory?->state_changes['reason'] ?? null,
            'rejected_by' => $rejectionHistory?->actor?->name ?? null,
            'start_date' => $this->resource->start_date?->toDateString(),
            'end_date' => $this->resource->end_date?->toDateString(),
            'is_permanent' => $this->resource->is_permanent,
            'remaining_days' => $this->resource->remainingDays(),
            'reason' => $this->resource->reason,
            'requester' => $this->whenLoaded('requester', fn () => $this->resource->requester ? [
                'id' => $this->resource->requester->id,
                'name' => $this->resource->requester->name,
            ] : null),
            'assigner' => $this->whenLoaded('assigner', fn () => $this->resource->assigner ? [
                'id' => $this->resource->assigner->id,
                'name' => $this->resource->assigner->name,
            ] : null),
            'evaluations_count' => $this->resource->relationLoaded('evaluations') ? $this->resource->evaluations->count() : null,
            'created_at' => $this->resource->created_at?->toDateString(),
            'updated_at' => $this->resource->updated_at?->toIso8601String(),
        ];
    }
}
