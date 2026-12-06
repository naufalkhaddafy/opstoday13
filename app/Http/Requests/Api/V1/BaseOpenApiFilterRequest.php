<?php

namespace App\Http\Requests\Api\V1;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

abstract class BaseOpenApiFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->attributes->get('api_token') !== null;
    }

    /**
     * @return array<string, mixed>
     */
    protected function sharedFilterRules(): array
    {
        return [
            'date' => ['nullable', 'date_format:Y-m-d'],
            'date_from' => ['nullable', 'date_format:Y-m-d'],
            'date_to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date_from'],
            'year' => ['nullable', 'integer', 'min:2020', 'max:2100'],
            'month' => ['nullable', 'integer', 'min:1', 'max:12'],
            'engineer_id' => ['nullable', 'integer', 'min:1'],
            'employee_id' => ['nullable', 'string', 'max:64'],
            'company_id' => ['nullable', 'integer', 'min:1'],
            'group_id' => ['nullable', 'integer', 'min:1'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $hasExactDate = $this->filled('date');
                $hasRange = $this->filled('date_from') || $this->filled('date_to');
                $hasMonthYear = $this->filled('year') || $this->filled('month');

                if (($hasExactDate && $hasRange) || ($hasExactDate && $hasMonthYear) || ($hasRange && $hasMonthYear)) {
                    $validator->errors()->add(
                        'date',
                        'Gunakan salah satu mode filter waktu: date, date_from/date_to, atau year/month.'
                    );

                    return;
                }

                if ($this->filled('date_from') && $this->filled('date_to')) {
                    $from = CarbonImmutable::createFromFormat('Y-m-d', (string) $this->input('date_from'));
                    $to = CarbonImmutable::createFromFormat('Y-m-d', (string) $this->input('date_to'));

                    if ($from && $to && $from->diffInDays($to) > 366) {
                        $validator->errors()->add(
                            'date_to',
                            'Rentang date_from hingga date_to maksimal 366 hari.'
                        );
                    }
                }
            },
        ];
    }

    /**
     * Resolve validated inputs plus normalized period boundaries (date_from, date_to, period_mode).
     *
     * @return array<string, mixed>
     */
    public function resolvedFilters(): array
    {
        $validated = $this->validated();
        $timezone = (string) config('app.timezone', 'Asia/Makassar');
        $now = CarbonImmutable::now($timezone);

        if (! empty($validated['date'])) {
            $validated['date_from'] = $validated['date'];
            $validated['date_to'] = $validated['date'];
            $validated['period_mode'] = 'date';
        } elseif (! empty($validated['date_from']) || ! empty($validated['date_to'])) {
            $validated['date_from'] = $validated['date_from'] ?? $validated['date_to'];
            $validated['date_to'] = $validated['date_to'] ?? $validated['date_from'];
            $validated['period_mode'] = 'date_range';
        } elseif (! empty($validated['year']) || ! empty($validated['month'])) {
            $year = (int) ($validated['year'] ?? $now->year);

            if (! empty($validated['month'])) {
                $month = (int) $validated['month'];
                $start = CarbonImmutable::create($year, $month, 1, 0, 0, 0, $timezone);
                $end = $start->endOfMonth();
                $validated['period_mode'] = 'month_year';
            } else {
                $start = CarbonImmutable::create($year, 1, 1, 0, 0, 0, $timezone);
                $end = $start->endOfYear();
                $validated['period_mode'] = 'year';
            }

            $validated['year'] = $year;
            $validated['date_from'] = $start->toDateString();
            $validated['date_to'] = $end->toDateString();
        } else {
            $start = $now->startOfMonth();
            $end = $now->endOfMonth();
            $validated['year'] = $now->year;
            $validated['month'] = $now->month;
            $validated['date_from'] = $start->toDateString();
            $validated['date_to'] = $end->toDateString();
            $validated['period_mode'] = 'current_month';
        }

        return $validated;
    }
}
