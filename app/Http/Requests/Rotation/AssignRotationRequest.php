<?php

namespace App\Http\Requests\Rotation;

use App\Enums\RotationType;
use App\Repositories\Contracts\RotationRepositoryInterface;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Validation\Validator;

class AssignRotationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'request_id' => ['nullable', 'integer', 'exists:user_rotations,id'],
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

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->has('user_id') || $validator->errors()->has('start_date')) {
                    return;
                }

                $userId = (int) $this->input('user_id');
                $startDate = $this->input('start_date');
                $isPermanent = (bool) $this->boolean('is_permanent');
                $endDate = !$isPermanent && $this->filled('end_date') ? (string) $this->input('end_date') : null;
                $excludeId = $this->excludedRotationId();

                if ($userId > 0 && is_string($startDate)) {
                    $conflict = app(RotationRepositoryInterface::class)->findOverlappingRotation(
                        $userId,
                        $startDate,
                        $endDate,
                        $isPermanent,
                        $excludeId
                    );

                    if ($conflict !== null) {
                        $rangeLabel = $conflict->end_date
                            ? $conflict->start_date->toDateString() . ' s/d ' . $conflict->end_date->toDateString()
                            : $conflict->start_date->toDateString();

                        $validator->errors()->add(
                            'start_date',
                            "Engineer sudah memiliki pengajuan atau rotasi aktif pada rentang tanggal {$rangeLabel}. Silakan pilih tanggal lain."
                        );
                    }
                }
            },
        ];
    }

    protected function excludedRotationId(): ?int
    {
        return $this->filled('request_id') ? (int) $this->input('request_id') : null;
    }

    public function messages(): array
    {
        return [
            'user_id.required' => 'Engineer yang akan ditugaskan wajib dipilih.',
            'start_date.required' => 'Tanggal efektif mulai rotasi wajib diisi.',
            'start_date.date' => 'Format tanggal mulai tidak valid.',
            'target_sow_id.required' => 'Target SOW wajib dipilih.',
            'target_workplace_id.required' => 'Target Lokasi Kerja wajib dipilih.',
            'end_date.required_without' => 'Tanggal selesai rotasi wajib diisi jika bukan rotasi permanen.',
            'end_date.after' => 'Tanggal selesai harus setelah tanggal mulai rotasi.',
            'override_reason.required_if' => 'Alasan override / justifikasi pendampingan wajib diisi saat menyetujui gap SOW.',
        ];
    }
}
