<?php

namespace App\Observers;

use App\Models\Workplace;
use Illuminate\Support\Facades\Cache;

class WorkplaceObserver
{
    public function saved(Workplace $workplace): void
    {
        try {
            Cache::store('redis')->forget('workplaces.all');
        } catch (\Exception $e) {}
    }

    public function deleted(Workplace $workplace): void
    {
        try {
            Cache::store('redis')->forget('workplaces.all');
        } catch (\Exception $e) {}
    }
}
