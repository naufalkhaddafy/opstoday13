<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\LeaveController;
use App\Http\Controllers\LeaveApprovalActionController;
use App\Http\Controllers\PublicDashboardController;
use App\Http\Controllers\AttendanceController;
use App\Http\Controllers\DailyActivityController;
use App\Http\Controllers\OverallTicketController;
use App\Http\Controllers\RotationController;
use App\Http\Controllers\TicketController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {

    Route::get('/onboarding', [\App\Http\Controllers\Auth\OnboardingController::class, 'index'])->name('onboarding.index');
    Route::post('/onboarding', [\App\Http\Controllers\Auth\OnboardingController::class, 'store'])->name('onboarding.store');
    Route::get('/waiting-for-verification', [\App\Http\Controllers\Auth\OnboardingController::class, 'waiting'])->name('onboarding.waiting');
});

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('leave-approval-actions/{approval}/result', [LeaveApprovalActionController::class, 'result'])
        ->middleware('throttle:30,1')->name('leave-approval-actions.result');
    Route::get('leave-approval-actions/{approval}/{action}', [LeaveApprovalActionController::class, 'show'])
        ->whereIn('action', ['approve', 'reject'])->middleware('throttle:30,1')->name('leave-approval-actions.show');
    Route::post('leave-approval-actions/{approval}/{action}', [LeaveApprovalActionController::class, 'store'])
        ->whereIn('action', ['approve', 'reject'])->middleware('throttle:10,1')->name('leave-approval-actions.store');
    Route::get('/', [PublicDashboardController::class, 'index'])->name('home');
    Route::get('/export', [PublicDashboardController::class, 'export'])->name('home.export');
    
    Route::get('dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::resource('leaves', LeaveController::class)->parameters([
        'leaves' => 'leave'
    ]);
    Route::get('daily-activities/export', [DailyActivityController::class, 'export'])
        ->middleware('throttle:15,1')
        ->name('daily-activities.export');
    Route::get('daily-activities', [DailyActivityController::class, 'index'])->name('daily-activities.index');
    Route::post('daily-activities', [DailyActivityController::class, 'store'])->name('daily-activities.store');
    Route::put('daily-activities/{dailyActivity}', [DailyActivityController::class, 'update'])->name('daily-activities.update');
    Route::delete('daily-activities/{dailyActivity}', [DailyActivityController::class, 'destroy'])->name('daily-activities.destroy');
    Route::get('attendance', [AttendanceController::class, 'index'])->name('attendance.index');
    Route::get('attendance/export', [AttendanceController::class, 'export'])->name('attendance.export');
    Route::get('tickets', [TicketController::class, 'index'])->name('tickets.index');
    Route::get('tickets/export', [TicketController::class, 'export'])->name('tickets.export');
    Route::get('tickets/overall', [OverallTicketController::class, 'index'])->name('tickets.overall');

    // Rotation Management Routes
    Route::get('rotations/requests', [RotationController::class, 'requestsIndex'])->name('rotations.requests.index');
    Route::get('rotations/requests/create', [RotationController::class, 'requestsCreate'])->name('rotations.requests.create');
    Route::post('rotations/requests', [RotationController::class, 'requestsStore'])->name('rotations.requests.store');
    Route::get('rotations/monitoring', [RotationController::class, 'monitoring'])->name('rotations.monitoring');
    Route::get('rotations/evaluations', [RotationController::class, 'evaluationsIndex'])->name('rotations.evaluations.index');
    Route::post('rotations/{id}/evaluations', [RotationController::class, 'evaluationsStore'])->name('rotations.evaluations.store');
    Route::post('rotations/check-compatibility', [RotationController::class, 'checkCompatibility'])->name('rotations.check-compatibility');
});

require __DIR__.'/settings.php';
require __DIR__.'/admin.php';

Route::get('/auth/microsoft', [\App\Http\Controllers\Auth\AzureAuthController::class, 'redirect'])->name('auth.azure');
Route::get('/auth/microsoft/callback', [\App\Http\Controllers\Auth\AzureAuthController::class, 'callback']);
