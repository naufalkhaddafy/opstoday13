<?php

namespace App\Http\Requests\Rotation;

use App\Enums\EvaluatorRole;
use App\Enums\RotationRecommendation;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class StoreRotationEvaluationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'evaluator_role' => ['required', new Enum(EvaluatorRole::class)],
            'technical_score' => ['required', 'integer', 'min:1', 'max:5'],
            'adaptability_score' => ['required', 'integer', 'min:1', 'max:5'],
            'sow_compliance_score' => ['required', 'integer', 'min:1', 'max:5'],
            'notes' => ['required', 'string', 'min:5', 'max:1500'],
            'recommendation' => ['nullable', new Enum(RotationRecommendation::class)],
        ];
    }

    public function messages(): array
    {
        return [
            'technical_score.required' => 'Penilaian teknis (skala 1-5) wajib diberikan.',
            'adaptability_score.required' => 'Penilaian adaptasi (skala 1-5) wajib diberikan.',
            'sow_compliance_score.required' => 'Penilaian kesesuaian SOW (skala 1-5) wajib diberikan.',
            'notes.required' => 'Catatan dan ulasan kualitatif wajib diisi.',
            'notes.min' => 'Catatan ulasan minimal 5 karakter.',
        ];
    }
}
