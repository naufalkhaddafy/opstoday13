<?php

namespace App\Policies;

use App\Enums\RotationStatus;
use App\Models\Sow;
use App\Models\User;
use App\Models\UserRotation;
use App\Models\Workplace;
use Illuminate\Auth\Access\HandlesAuthorization;

class RotationPolicy
{
    use HandlesAuthorization;

    public function before(User $user, string $ability): ?bool
    {
        if ($user->hasRole('super_admin') && !in_array($ability, ['evaluate', 'update'], true)) {
            return true;
        }

        return null;
    }

    public function viewAny(User $user): bool
    {
        return $user->is_active && $user->is_verified;
    }

    public function view(User $user, UserRotation $rotation): bool
    {
        if ($user->hasRole(['super_admin', 'supv', 'admin'])) {
            return true;
        }

        return (int) $user->id === (int) $rotation->user_id || $rotation->isPic($user);
    }

    public function createRequest(User $user): bool
    {
        return $user->is_active && $user->is_verified;
    }

    public function assign(User $user, ?UserRotation $rotation = null): bool
    {
        if ($user->hasRole(['super_admin', 'supv', 'admin'])) {
            return true;
        }

        if ($rotation !== null) {
            return $rotation->isPic($user) && (int) $user->id !== (int) $rotation->user_id;
        }

        return Workplace::where('pic_user_id', $user->id)->exists()
            || Sow::where('pic_user_id', $user->id)->exists();
    }

    public function updateStatus(User $user, UserRotation $rotation): bool
    {
        if ($user->hasRole(['super_admin', 'supv', 'admin'])) {
            return true;
        }

        return $rotation->isPic($user) && (int) $user->id !== (int) $rotation->user_id;
    }

    public function update(User $user, UserRotation $rotation): bool
    {
        if (!in_array($rotation->status, [RotationStatus::Assigned, RotationStatus::Active], true)) {
            return false;
        }

        if ($user->hasRole(['super_admin', 'supv', 'admin'])) {
            return true;
        }

        return $rotation->isPic($user) && (int) $user->id !== (int) $rotation->user_id;
    }

    public function evaluate(User $user, UserRotation $rotation): bool
    {
        // Hanya engineer yang dirotasi dan PIC yang ditunjuk pada SOW/Workplace tujuan yang dapat memberi feedback.
        return (int) $user->id === (int) $rotation->user_id || $rotation->isPic($user);
    }

    public function delete(User $user, UserRotation $rotation): bool
    {
        return $user->hasRole('super_admin');
    }
}
