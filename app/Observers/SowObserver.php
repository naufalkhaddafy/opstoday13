<?php

namespace App\Observers;

use App\Models\Sow;
use Illuminate\Support\Facades\Cache;

class SowObserver
{
    public function saved(Sow $sow): void
    {
        try {
            Cache::store('redis')->forget('sows.all');
        } catch (\Exception $e) {}
    }

    public function deleted(Sow $sow): void
    {
        try {
            Cache::store('redis')->forget('sows.all');
        } catch (\Exception $e) {}
    }
}
