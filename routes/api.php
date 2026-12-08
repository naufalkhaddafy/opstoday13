<?php

use App\Http\Controllers\Api\V1\AttendanceApiController;
use App\Http\Controllers\Api\V1\DailyActivityApiController;
use App\Http\Controllers\Api\V1\EngineerApiController;
use App\Http\Controllers\Api\V1\TicketApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')
    ->middleware(['api.json', 'throttle:open-api'])
    ->group(function () {
        Route::get('engineers', [EngineerApiController::class, 'index'])
            ->middleware('api.token:engineers:read')
            ->name('api.v1.engineers.index');

        Route::get('engineers/records', [EngineerApiController::class, 'records'])
            ->middleware('api.token')
            ->name('api.v1.engineers.records');

        Route::get('engineers/{identifier}/records', [EngineerApiController::class, 'showRecords'])
            ->middleware('api.token')
            ->name('api.v1.engineers.show-records');

        Route::get('tickets', [TicketApiController::class, 'index'])
            ->middleware('api.token:tickets:read')
            ->name('api.v1.tickets.index');

        Route::get('tickets/{ticketNo}', [TicketApiController::class, 'show'])
            ->middleware('api.token:tickets:read')
            ->name('api.v1.tickets.show');

        Route::get('attendance', [AttendanceApiController::class, 'index'])
            ->middleware('api.token:attendance:read')
            ->name('api.v1.attendance.index');

        Route::get('daily-activities', [DailyActivityApiController::class, 'index'])
            ->middleware('api.token:daily-activities:read')
            ->name('api.v1.daily-activities.index');

        Route::post('daily-activities', [DailyActivityApiController::class, 'store'])
            ->middleware('api.token:daily-activities:write')
            ->name('api.v1.daily-activities.store');
    });
