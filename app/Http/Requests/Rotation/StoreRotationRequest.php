<?php

namespace App\Http\Requests\Rotation;

use App\Enums\RotationType;
use App\Repositories\Contracts\RotationRepositoryInterface;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Validator;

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

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->has('start_date') || !$this->filled('start_date')) {
                    return;
                }

                $user = $this->user();
                $startDate = $this->input('start_date');
                $endDate = $this->filled('end_date') ? (string) $this->input('end_date') : null;
                $isPermanent = (bool) $this->boolean('is_permanent');

                if ($user && is_string($startDate)) {
                    $conflict = app(RotationRepositoryInterface::class)->findOverlappingRotation(
                        $user->id,
                        $startDate,
                        $endDate,
                        $isPermanent
                    );

                    if ($conflict !== null) {
                        $rangeLabel = $conflict->end_date
                            ? $conflict->start_date->toDateString() . ' s/d ' . $conflict->end_date->toDateString()
                            : $conflict->start_date->toDateString();

                        $validator->errors()->add(
                            'start_date',
                            "Anda sudah memiliki pengajuan atau rotasi aktif pada rentang tanggal {$rangeLabel}. Silakan pilih tanggal lain."
                        );
                    }
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'reason.required' => 'Mohon sertakan alasan pengajuan rotasi secara jelas.',
            'reason.min' => 'Alasan pengajuan minimal 10 karakter.',
            'target_sow_id.required' => 'Target SOW wajib dipilih.',
            'target_workplace_id.required' => 'Target Lokasi Kerja wajib dipilih.',
            'start_date.date' => 'Format tanggal mulai tidak valid.',
            'start_date.after_or_equal' => 'Tanggal mulai tidak boleh sebelum hari ini.',
            'end_date.after' => 'Tanggal selesai harus setelah tanggal mulai rotasi.',
        ];
    }
}
