<?php

namespace App\Http\Requests\Rotation;

class UpdateRotationRequest extends AssignRotationRequest
{
    protected function excludedRotationId(): ?int
    {
        return $this->route('id') ? (int) $this->route('id') : null;
    }
}
