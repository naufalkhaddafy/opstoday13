<?php

namespace App\Http\Resources\Rotation;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Gate;

class RotationDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->resource->id,
            'user_id' => $this->resource->user_id,
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->resource->user->id,
                'name' => $this->resource->user->name,
                'employee_id' => $this->resource->user->employee_id,
                'email' => $this->resource->user->email,
                'phone_number' => $this->resource->user->phone_number,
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
                'required_skills' => $this->resource->originSow->required_skills ?? [],
            ] : null),
            'target_sow' => $this->whenLoaded('targetSow', fn () => $this->resource->targetSow ? [
                'id' => $this->resource->targetSow->id,
                'code' => $this->resource->targetSow->code,
                'title' => $this->resource->targetSow->title,
                'department' => $this->resource->targetSow->department,
                'pic_user_id' => $this->resource->targetSow->pic_user_id,
                'pic_user' => $this->resource->targetSow->relationLoaded('picUser') && $this->resource->targetSow->picUser ? [
                    'id' => $this->resource->targetSow->picUser->id,
                    'name' => $this->resource->targetSow->picUser->name,
                    'phone_number' => $this->resource->targetSow->picUser->phone_number,
                ] : null,
                'required_skills' => $this->resource->targetSow->required_skills ?? [],
            ] : null),
            'sow_compliance_status' => $this->resource->sow_compliance_status?->value ?? $this->resource->sow_compliance_status,
            'sow_compliance_notes' => $this->resource->sow_compliance_notes,
            'origin_workplace' => $this->whenLoaded('originWorkplace', fn () => $this->resource->originWorkplace ? [
                'id' => $this->resource->originWorkplace->id,
                'code' => $this->resource->originWorkplace->code,
                'name' => $this->resource->originWorkplace->name,
                'region_or_site' => $this->resource->originWorkplace->region_or_site,
            ] : null),
            'target_workplace' => $this->whenLoaded('targetWorkplace', fn () => $this->resource->targetWorkplace ? [
                'id' => $this->resource->targetWorkplace->id,
                'code' => $this->resource->targetWorkplace->code,
                'name' => $this->resource->targetWorkplace->name,
                'region_or_site' => $this->resource->targetWorkplace->region_or_site,
                'pic_user_id' => $this->resource->targetWorkplace->pic_user_id,
                'pic_user' => $this->resource->targetWorkplace->relationLoaded('picUser') && $this->resource->targetWorkplace->picUser ? [
                    'id' => $this->resource->targetWorkplace->picUser->id,
                    'name' => $this->resource->targetWorkplace->picUser->name,
                    'phone_number' => $this->resource->targetWorkplace->picUser->phone_number,
                ] : null,
            ] : null),
            'responsible_pics' => $this->resource->getResponsiblePics(),
            'can_evaluate' => $user ? Gate::forUser($user)->allows('evaluate', $this->resource) : false,
            'my_evaluator_role' => $user ? $this->resource->resolveEvaluatorRoleFor($user)->value : 'engineer',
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
            'evaluations' => $this->whenLoaded('evaluations', fn () =>
                RotationEvaluationResource::collection($this->resource->evaluations)
            ),
            'histories' => $this->whenLoaded('histories', fn () =>
                $this->resource->histories->sortByDesc('id')->values()->map(fn ($history) => [
                    'id' => $history->id,
                    'action' => $history->action,
                    'actor_name' => $history->actor?->name ?? 'System',
                    'state_changes' => $history->state_changes,
                    'created_at' => $history->created_at?->toIso8601String(),
                ])
            ),
            'created_at' => $this->resource->created_at?->toIso8601String(),
            'updated_at' => $this->resource->updated_at?->toIso8601String(),
        ];
    }
}
