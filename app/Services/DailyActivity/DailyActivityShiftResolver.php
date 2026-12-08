<?php

namespace App\Services\DailyActivity;

use App\Models\Shift;
use App\Models\User;
use App\Services\Attendance\ShiftAssignmentResolver;
use Carbon\CarbonImmutable;

class DailyActivityShiftResolver
{
    public function __construct(
        private readonly ShiftAssignmentResolver $shiftAssignmentResolver,
    ) {}

    /**
     * Resolve relational shift_id and text shift_name from explicit inputs or the user's roster.
     *
     * @param  array<string, mixed>  $input
     * @return array{shift_id: int|null, shift_name: string|null}
     */
    public function resolve(User $user, string $activityDate, array $input): array
    {
        $shiftId = ! empty($input['shift_id']) ? (int) $input['shift_id'] : null;
        $rawText = $input['shift_name'] ?? $input['shift'] ?? null;
        $shiftText = is_string($rawText) && trim($rawText) !== '' ? trim($rawText) : null;
        $shiftCode = is_string($input['shift_code'] ?? null) && trim((string) $input['shift_code']) !== ''
            ? trim((string) $input['shift_code'])
            : null;

        if ($shiftId !== null) {
            $shift = Shift::query()->find($shiftId);

            return [
                'shift_id' => $shift?->id,
                'shift_name' => $shiftText ?? $shift?->name,
            ];
        }

        if ($shiftCode !== null) {
            $shift = Shift::query()
                ->whereRaw('LOWER(code) = ?', [mb_strtolower($shiftCode)])
                ->first();

            return [
                'shift_id' => $shift?->id,
                'shift_name' => $shiftText ?? $shift?->name ?? $shiftCode,
            ];
        }

        if ($shiftText !== null) {
            $matched = Shift::query()
                ->whereRaw('LOWER(name) = ?', [mb_strtolower($shiftText)])
                ->orWhereRaw('LOWER(code) = ?', [mb_strtolower($shiftText)])
                ->first();

            return [
                'shift_id' => $matched?->id,
                'shift_name' => $shiftText,
            ];
        }

        $parsedDate = CarbonImmutable::parse($activityDate, (string) config('app.timezone', 'Asia/Makassar'));
        $rosterShift = $this->shiftAssignmentResolver->shiftForWorkDate($user, $parsedDate);

        return [
            'shift_id' => $rosterShift?->id,
            'shift_name' => $rosterShift?->name,
        ];
    }
}
