<?php

namespace App\Http\Requests\Rotation;

use App\Enums\RotationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;

class UpdateRotationStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', new Enum(RotationStatus::class)],
            'reason' => [
                'nullable',
                Rule::requiredIf(fn () => $this->status === RotationStatus::Rejected->value),
                'string',
                'min:5',
                'max:1000',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Mohon sertakan alasan penolakan pengajuan rotasi.',
            'reason.min' => 'Alasan penolakan minimal 5 karakter.',
        ];
    }
}
