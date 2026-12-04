<?php

namespace App\Http\Requests\Rotation;

use App\Enums\RotationType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;

class StoreRotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'rotation_type' => ['required', new Enum(RotationType::class)],
            'origin_sow_id' => ['nullable', 'exists:sows,id'],
            'target_sow_id' => [
                'nullable',
                Rule::requiredIf(fn () => in_array($this->rotation_type, [RotationType::Job->value, RotationType::Combined->value])),
                'exists:sows,id',
            ],
            'origin_workplace_id' => ['nullable', 'exists:workplaces,id'],
            'target_workplace_id' => [
                'nullable',
                Rule::requiredIf(fn () => in_array($this->rotation_type, [RotationType::Workplace->value, RotationType::Combined->value])),
                'exists:workplaces,id',
            ],
            'start_date' => ['nullable', 'date', 'after_or_equal:today'],
            'end_date' => ['nullable', 'date', 'after:start_date'],
            'is_permanent' => ['nullable', 'boolean'],
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Mohon sertakan alasan pengajuan rotasi secara jelas.',
            'reason.min' => 'Alasan pengajuan minimal 10 karakter.',
            'target_sow_id.required' => 'Target SOW wajib dipilih.',
            'target_workplace_id.required' => 'Target Lokasi Kerja wajib dipilih.',
            'end_date.after' => 'Tanggal selesai harus setelah tanggal mulai rotasi.',
        ];
    }
}
