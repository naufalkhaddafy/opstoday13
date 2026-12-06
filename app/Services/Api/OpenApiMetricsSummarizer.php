<?php

namespace App\Services\Api;

use App\Enums\AttendancePresenceStatus;
use App\Enums\TicketStatus;
use App\Models\AttendanceDay;
use App\Models\Ticket;
use Illuminate\Support\Collection;

class OpenApiMetricsSummarizer
{
    /**
     * @param  Collection<int, Ticket>  $tickets
     * @return array<string, mixed>
     */
    public function summarizeTickets(Collection $tickets): array
    {
        $responseTimes = $tickets
            ->filter(fn (Ticket $t): bool => $t->status !== TicketStatus::Assigned && ! preg_match('/[a-zA-Z]/', (string) $t->ticket_no))
            ->map(function (Ticket $t): int {
                $val = $t->response_time_seconds;

                return ($val === null || $val <= 0) ? 60 : $val;
            });

        $resolutionTimes = $tickets
            ->filter(fn (Ticket $t): bool => $t->status === TicketStatus::Closed && ! preg_match('/[a-zA-Z]/', (string) $t->ticket_no))
            ->map(function (Ticket $t): float {
                $val = (float) ($t->resolution_time ?? 0);

                return $val <= 0 ? (1.0 / 60.0) : $val;
            });

        return [
            'total' => $tickets->count(),
            'assigned' => $tickets->where('status', TicketStatus::Assigned)->count(),
            'in_progress' => $tickets->where('status', TicketStatus::InProgress)->count(),
            'pending_on_hold' => $tickets->where('status', TicketStatus::PendingOnHold)->count(),
            'closed' => $tickets->where('status', TicketStatus::Closed)->count(),
            'avg_response_time_seconds' => $responseTimes->isNotEmpty()
                ? (int) round($responseTimes->avg())
                : null,
            'avg_resolution_time_hours' => $resolutionTimes->isNotEmpty()
                ? round($resolutionTimes->avg(), 2)
                : null,
        ];
    }

    /**
     * @param  Collection<int, AttendanceDay>  $days
     * @return array<string, int>
     */
    public function summarizeAttendance(Collection $days): array
    {
        return [
            'total_days' => $days->count(),
            'hadir' => $days->where('presence_status', AttendancePresenceStatus::Hadir)->count(),
            'tidak_lengkap' => $days->where('presence_status', AttendancePresenceStatus::TidakLengkap)->count(),
            'absen' => $days->filter(fn (AttendanceDay $d): bool => in_array($d->presence_status, [AttendancePresenceStatus::Absen, AttendancePresenceStatus::TidakHadir], true))->count(),
            'cuti' => $days->where('presence_status', AttendancePresenceStatus::Cuti)->count(),
            'sakit' => $days->where('presence_status', AttendancePresenceStatus::Sakit)->count(),
            'izin' => $days->where('presence_status', AttendancePresenceStatus::Izin)->count(),
            'late_minutes' => (int) $days->sum('late_minutes'),
            'early_leave_minutes' => (int) $days->sum('early_leave_minutes'),
            'overtime_minutes' => (int) $days->sum('overtime_minutes'),
        ];
    }
}
