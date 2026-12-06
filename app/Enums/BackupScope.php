<?php

namespace App\Enums;

enum BackupScope: string
{
    case Full = 'full';
    case DatabaseOnly = 'database_only';
    case MediaOnly = 'media_only';
}
