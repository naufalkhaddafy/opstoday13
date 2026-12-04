<?php

namespace App\Enums;

enum RotationStatus: string
{
    case Draft = 'draft';
    case Requested = 'requested';
    case Assigned = 'assigned';
    case Active = 'active';
    case Completed = 'completed';
    case Cancelled = 'cancelled';
    case Rejected = 'rejected';
}
