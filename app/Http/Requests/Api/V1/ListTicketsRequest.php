<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\TicketStatus;
use Illuminate\Validation\Rules\Enum;

class ListTicketsRequest extends BaseOpenApiFilterRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->sharedFilterRules(),
            'status' => ['nullable', new Enum(TicketStatus::class)],
            'search' => ['nullable', 'string', 'max:100'],
            'only_assigned' => ['nullable', 'boolean'],
            'updated_since' => ['nullable', 'date'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('only_assigned') && is_string($this->input('only_assigned'))) {
            $val = filter_var($this->input('only_assigned'), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
            if ($val !== null) {
                $this->merge(['only_assigned' => $val]);
            }
        }
    }
}
