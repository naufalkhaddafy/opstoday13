<?php

namespace App\Enums;

enum SowComplianceStatus: string
{
    case Matched = 'matched';
    case GapDetected = 'gap_detected';
    case Mismatch = 'mismatch';
    case OverrideApproved = 'override_approved';
}
