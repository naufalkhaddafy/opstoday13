<?php

namespace App\Enums;

enum RotationRecommendation: string
{
    case Extend = 'extend';
    case MakePermanent = 'make_permanent';
    case ReturnOrigin = 'return_origin';
    case NeedsTraining = 'needs_training';
}
