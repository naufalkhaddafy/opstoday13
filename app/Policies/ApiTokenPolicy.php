<?php

namespace App\Policies;

use App\Enums\RoleName;
use App\Models\ApiToken;
use App\Models\User;

class ApiTokenPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole(RoleName::SuperAdmin->value);
    }

    public function create(User $user): bool
    {
        return $user->hasRole(RoleName::SuperAdmin->value);
    }

    public function update(User $user, ApiToken $apiToken): bool
    {
        return $user->hasRole(RoleName::SuperAdmin->value);
    }

    public function delete(User $user, ApiToken $apiToken): bool
    {
        return $user->hasRole(RoleName::SuperAdmin->value);
    }
}
