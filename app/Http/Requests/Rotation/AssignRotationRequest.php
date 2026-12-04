<?php

namespace App\Http\Requests\Rotation;

use App\Enums\RotationType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;

class AssignRotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'user_id' => ['required', 'exists:users,id'],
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
            'start_date' => ['required', 'date'],
            'end_date' => ['nullable', 'required_without:is_permanent', 'date', 'after:start_date'],
            'is_permanent' => ['nullable', 'boolean'],
            'reason' => ['nullable', 'string', 'max:1000'],
            'override_approved' => ['nullable', 'boolean'],
            'override_reason' => [
                'nullable',
                'required_if:override_approved,true',
                'string',
                'max:1000',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.required' => 'Engineer yang akan ditugaskan wajib dipilih.',
            'start_date.required' => 'Tanggal efektif mulai rotasi wajib diisi.',
            'target_sow_id.required' => 'Target SOW wajib dipilih.',
            'target_workplace_id.required' => 'Target Lokasi Kerja wajib dipilih.',
            'end_date.required_without' => 'Tanggal selesai rotasi wajib diisi jika bukan rotasi permanen.',
            'override_reason.required_if' => 'Alasan override / justifikasi pendampingan wajib diisi saat menyetujui gap SOW.',
        ];
    }
}
