<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\AttendancePresenceStatus;
use App\Enums\AttendanceTimingStatus;
use Illuminate\Validation\Rules\Enum;

class ListAttendanceRequest extends BaseOpenApiFilterRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...$this->sharedFilterRules(),
            'presence_status' => ['nullable', new Enum(AttendancePresenceStatus::class)],
            'timing_status' => ['nullable', new Enum(AttendanceTimingStatus::class)],
            'updated_since' => ['nullable', 'date'],
        ];
    }
}
