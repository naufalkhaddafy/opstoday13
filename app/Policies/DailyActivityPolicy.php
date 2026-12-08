<?php

namespace App\Policies;

use App\Enums\RoleName;
use App\Models\DailyActivity;
use App\Models\User;

class DailyActivityPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active && $user->is_verified;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->is_verified;
    }

    public function update(User $user, DailyActivity $dailyActivity): bool
    {
        if ($user->hasRole(RoleName::SuperAdmin->value)) {
            return true;
        }

        if ($user->hasRole(RoleName::Supv->value)) {
            return $this->supvCanAccessActivity($user, $dailyActivity);
        }

        return $dailyActivity->user_id === $user->id;
    }

    public function delete(User $user, DailyActivity $dailyActivity): bool
    {
        return $this->update($user, $dailyActivity);
    }

    private function supvCanAccessActivity(User $supv, DailyActivity $dailyActivity): bool
    {
        if ($supv->company_id === null) {
            return true;
        }

        $ownerCompanyId = $dailyActivity->relationLoaded('user')
            ? $dailyActivity->user?->company_id
            : $dailyActivity->user()->value('company_id');

        return $ownerCompanyId === $supv->company_id;
    }
}
