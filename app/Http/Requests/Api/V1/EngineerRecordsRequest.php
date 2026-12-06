<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\AttendancePresenceStatus;
use App\Enums\AttendanceTimingStatus;
use App\Enums\TicketStatus;
use Illuminate\Validation\Rules\Enum;

class EngineerRecordsRequest extends BaseOpenApiFilterRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->sharedFilterRules(),
            'per_page' => ['nullable', 'integer', 'min:1', 'max:25'],
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', new Enum(TicketStatus::class)],
            'presence_status' => ['nullable', new Enum(AttendancePresenceStatus::class)],
            'timing_status' => ['nullable', new Enum(AttendanceTimingStatus::class)],
            'include' => [
                'nullable',
                'string',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $parts = array_filter(array_map('trim', explode(',', (string) $value)));
                    if (empty($parts)) {
                        $fail('Parameter include minimal berisi tickets atau attendance.');

                        return;
                    }

                    foreach ($parts as $part) {
                        if (! in_array($part, ['tickets', 'attendance'], true)) {
                            $fail("Nilai include '{$part}' tidak valid. Gunakan tickets dan/atau attendance.");

                            return;
                        }
                    }
                },
            ],
            'include_records' => ['nullable', 'boolean'],
            'include_inactive' => ['nullable', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('include_records') && is_string($this->input('include_records'))) {
            $val = filter_var($this->input('include_records'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($val !== null) {
                $this->merge(['include_records' => $val]);
            }
        }

        if ($this->has('include_inactive') && is_string($this->input('include_inactive'))) {
            $val = filter_var($this->input('include_inactive'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($val !== null) {
                $this->merge(['include_inactive' => $val]);
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function resolvedFilters(): array
    {
        $filters = parent::resolvedFilters();
        $includeRaw = (string) ($filters['include'] ?? 'tickets,attendance');
        $filters['include'] = array_values(array_unique(array_filter(explode(',', $includeRaw))));
        $filters['include_records'] = (bool) ($filters['include_records'] ?? true);

        return $filters;
    }
}
