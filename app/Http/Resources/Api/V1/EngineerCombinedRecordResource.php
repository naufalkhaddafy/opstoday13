<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EngineerCombinedRecordResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $engineer = $this->resource['engineer'];
        $includeTickets = (bool) ($this->resource['include_tickets'] ?? true);
        $includeAttendance = (bool) ($this->resource['include_attendance'] ?? true);
        $includeRecords = (bool) ($this->resource['include_records'] ?? true);

        $payload = [
            'engineer' => EngineerSummaryResource::make($engineer)->resolve($request),
            'period' => $this->resource['period'],
        ];

        if ($includeTickets) {
            $payload['tickets'] = [
                'summary' => $this->resource['ticket_summary'],
                ...(
                    $includeRecords
                        ? ['records' => EngineerTicketResource::collection($this->resource['tickets'])->resolve($request)]
                        : []
                ),
            ];
        }

        if ($includeAttendance) {
            $payload['attendance'] = [
                'summary' => $this->resource['attendance_summary'],
                ...(
                    $includeRecords
                        ? ['records' => EngineerAttendanceResource::collection($this->resource['attendance'])->resolve($request)]
                        : []
                ),
            ];
        }

        return $payload;
    }
}
