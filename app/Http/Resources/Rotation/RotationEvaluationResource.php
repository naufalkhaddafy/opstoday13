<?php

namespace App\Http\Resources\Rotation;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RotationEvaluationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->resource->id,
            'rotation_id' => $this->resource->rotation_id,
            'evaluator_id' => $this->resource->evaluator_id,
            'evaluator' => $this->whenLoaded('evaluator', fn () => [
                'id' => $this->resource->evaluator->id,
                'name' => $this->resource->evaluator->name,
                'email' => $this->resource->evaluator->email,
            ]),
            'evaluator_role' => $this->resource->evaluator_role?->value ?? $this->resource->evaluator_role,
            'technical_score' => $this->resource->technical_score,
            'adaptability_score' => $this->resource->adaptability_score,
            'sow_compliance_score' => $this->resource->sow_compliance_score,
            'average_score' => round(($this->resource->technical_score + $this->resource->adaptability_score + $this->resource->sow_compliance_score) / 3, 1),
            'notes' => $this->resource->notes,
            'recommendation' => $this->resource->recommendation?->value ?? $this->resource->recommendation,
            'created_at' => $this->resource->created_at?->toIso8601String(),
        ];
    }
}
