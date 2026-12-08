<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreApiDailyActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->attributes->get('api_token') !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        if ($this->has('activities')) {
            return [
                'activities' => ['required', 'array', 'min:1', 'max:100'],
                'activities.*.activity_date' => ['required', 'date_format:Y-m-d'],
                'activities.*.activity' => ['required', 'string', 'max:255'],
                'activities.*.description' => ['nullable', 'string', 'max:5000'],
                'activities.*.shift_id' => ['nullable', 'integer', Rule::exists('shifts', 'id')],
                'activities.*.shift_code' => ['nullable', 'string', 'max:32'],
                'activities.*.shift_name' => ['nullable', 'string', 'max:100'],
                'activities.*.shift' => ['nullable', 'string', 'max:100'],
                'activities.*.source' => ['nullable', 'string', 'max:20'],
                'activities.*.employee_id' => ['nullable', 'string', 'max:64'],
                'activities.*.engineer_id' => ['nullable', 'integer', 'min:1'],
                'activities.*.user_id' => ['nullable', 'integer', 'min:1'],
            ];
        }

        return [
            'activity_date' => ['required', 'date_format:Y-m-d'],
            'activity' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'shift_id' => ['nullable', 'integer', Rule::exists('shifts', 'id')],
            'shift_code' => ['nullable', 'string', 'max:32'],
            'shift_name' => ['nullable', 'string', 'max:100'],
            'shift' => ['nullable', 'string', 'max:100'],
            'source' => ['nullable', 'string', 'max:20'],
            'employee_id' => ['nullable', 'string', 'max:64'],
            'engineer_id' => ['nullable', 'integer', 'min:1'],
            'user_id' => ['nullable', 'integer', 'min:1'],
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

                $items = $this->has('activities') ? (array) $this->input('activities', []) : [$this->all()];

                foreach ($items as $index => $item) {
                    $hasIdentity = ! empty($item['employee_id']) || ! empty($item['engineer_id']) || ! empty($item['user_id']);

                    if (! $hasIdentity) {
                        $key = $this->has('activities') ? "activities.{$index}.employee_id" : 'employee_id';
                        $validator->errors()->add($key, 'Setiap item wajib menyertakan employee_id atau engineer_id/user_id.');
                    }
                }
            },
        ];
    }

    /**
     * Normalize request into a list of validated activity payloads.
     *
     * @return list<array<string, mixed>>
     */
    public function normalizedItems(): array
    {
        $validated = $this->validated();

        return isset($validated['activities']) ? array_values($validated['activities']) : [$validated];
    }
}
