<?php

namespace App\Enums;

enum EvaluatorRole: string
{
    case Engineer = 'engineer';
    case Pic = 'pic';
    case Supervisor = 'supervisor';
    case Client = 'client';
}
