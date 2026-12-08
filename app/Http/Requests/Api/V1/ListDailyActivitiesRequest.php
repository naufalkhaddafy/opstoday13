<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Validation\Rule;

class ListDailyActivitiesRequest extends BaseOpenApiFilterRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->sharedFilterRules(),
            'shift_id' => ['nullable', 'integer', Rule::exists('shifts', 'id')],
            'source' => ['nullable', 'string', 'max:20'],
            'search' => ['nullable', 'string', 'max:100'],
        ];
    }
}
