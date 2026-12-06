<?php

namespace App\Http\Resources\Admin;

use App\Enums\AttendancePresenceStatus;
use App\Enums\AttendanceTimingStatus;
use App\Enums\TicketStatus;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ApiDocumentationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $companies = $this->resource['companies'];

        return [
            'base_url' => $this->resource['base_url'],
            'timezone' => $this->resource['timezone'],
            'rate_limit' => '60 requests / minute',
            'enums' => [
                'ticket_statuses' => array_map(
                    static fn (TicketStatus $status) => $status->value,
                    TicketStatus::cases()
                ),
                'presence_statuses' => array_map(
                    static fn (AttendancePresenceStatus $status) => $status->value,
                    AttendancePresenceStatus::cases()
                ),
                'timing_statuses' => array_map(
                    static fn (AttendanceTimingStatus $status) => $status->value,
                    AttendanceTimingStatus::cases()
                ),
            ],
            'companies' => $companies
                ->map(static fn (Company $company) => [
                    'id' => $company->id,
                    'name' => $company->name,
                ])
                ->values()
                ->all(),
        ];
    }
}
