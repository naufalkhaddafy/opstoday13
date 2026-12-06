<?php

use App\Http\Controllers\Admin\CompanyController;
use App\Http\Controllers\Admin\RosterController;
use App\Http\Controllers\Admin\RosterExceptionController;
use App\Http\Controllers\Admin\RosterExportController;
use App\Http\Controllers\Admin\ScheduleLogController;
use App\Http\Controllers\Admin\ShiftController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\GroupController;
use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\ApiDocumentationController;
use App\Http\Controllers\Admin\ApiTokenController;
use App\Http\Controllers\Admin\BackupController;
use App\Http\Controllers\Admin\MailLogController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\ActiveSessionController;
use App\Http\Controllers\Admin\LeaveApprovalController;
use App\Http\Controllers\Admin\RotationController;
use App\Http\Controllers\Admin\SowController;
use App\Http\Controllers\Admin\WorkplaceController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('roster', [RosterController::class, 'index'])->name('roster.index');
        Route::get('roster/export', RosterExportController::class)->name('roster.export');
        Route::post('roster/exceptions', [RosterExceptionController::class, 'store'])->name('roster.exceptions.store');
        Route::delete('roster/exceptions', [RosterExceptionController::class, 'destroy'])->name('roster.exceptions.destroy');
        Route::get('leave-approvals', [LeaveApprovalController::class, 'index'])->name('leave-approvals.index');
        Route::post('leave-approvals/{approval}/approve', [LeaveApprovalController::class, 'approve'])->middleware('throttle:10,1')->name('leave-approvals.approve');
        Route::post('leave-approvals/{approval}/reject', [LeaveApprovalController::class, 'reject'])->middleware('throttle:10,1')->name('leave-approvals.reject');

        // Rotation Assign, Edit Active, & Status Review (Otorisasi dikontrol oleh RotationPolicy untuk super_admin, supv, & PIC)
        Route::get('rotations/assign', [RotationController::class, 'assignIndex'])->name('rotations.assign.index');
        Route::post('rotations/assign', [RotationController::class, 'assignStore'])->name('rotations.assign.store');
        Route::get('rotations/{id}/edit', [RotationController::class, 'edit'])->name('rotations.edit');
        Route::put('rotations/{id}', [RotationController::class, 'update'])->name('rotations.update');
        Route::post('rotations/{id}/status', [RotationController::class, 'updateStatus'])->name('rotations.status.update');
    });

Route::middleware(['auth', 'verified', 'role:super_admin|supv'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::get('verifications', [\App\Http\Controllers\Admin\VerificationController::class, 'index'])->name('verifications.index');
        Route::post('verifications/{user}/verify', [\App\Http\Controllers\Admin\VerificationController::class, 'verify'])->name('verifications.verify');
        Route::resource('holidays', \App\Http\Controllers\Admin\HolidayController::class)->except(['show']);
        
        Route::get('users/{user}/attendance', [UserController::class, 'attendance'])->name('users.attendance');
        Route::get('users/{user}/attendance/export', [UserController::class, 'attendanceExport'])->name('users.attendance.export');
        Route::get('users/{user}/tickets', [UserController::class, 'tickets'])->name('users.tickets');
        Route::get('users/{user}/tickets/export', [UserController::class, 'ticketsExport'])->name('users.tickets.export');
        Route::get('pool-accounts', [UserController::class, 'poolAccounts'])->name('pool-accounts.index');
        Route::resource('users', UserController::class);

        // Master Data SOW & Workplace
        Route::resource('sows', SowController::class)->except(['show']);
        Route::resource('workplaces', WorkplaceController::class)->except(['show']);
    });

Route::middleware(['auth', 'verified', 'role:super_admin'])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        Route::resource('companies', CompanyController::class);
        Route::resource('groups', GroupController::class);
        Route::resource('shifts', ShiftController::class);

        Route::get('schedule-logs', [ScheduleLogController::class, 'index'])->name('schedule-logs.index');
        Route::get('schedule-logs/{id}', [ScheduleLogController::class, 'show'])->name('schedule-logs.show');
        Route::get('activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs.index');
        Route::get('mail-logs', [MailLogController::class, 'index'])->name('mail-logs.index');
        Route::get('mail-logs/{id}', [MailLogController::class, 'show'])->name('mail-logs.show');

        Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
        Route::post('settings', [SettingController::class, 'update'])->name('settings.update');
        Route::post('settings/test', [SettingController::class, 'testCommand'])->name('settings.test');
        Route::post('settings/test-mail', [SettingController::class, 'testMail'])->middleware('throttle:5,1')->name('settings.test-mail');
        Route::get('settings/test-status', [SettingController::class, 'checkCommandStatus'])->name('settings.test-status');

        Route::post('api-tokens', [ApiTokenController::class, 'store'])->middleware('throttle:15,1')->name('api-tokens.store');
        Route::patch('api-tokens/{id}/toggle', [ApiTokenController::class, 'toggle'])->name('api-tokens.toggle');
        Route::delete('api-tokens/{id}', [ApiTokenController::class, 'destroy'])->name('api-tokens.destroy');

        Route::get('api-docs', [ApiDocumentationController::class, 'index'])->name('api-docs.index');
        Route::get('api-docs/spec', [ApiDocumentationController::class, 'spec'])->name('api-docs.spec');

        Route::get('active-sessions', [ActiveSessionController::class, 'index'])->name('active-sessions.index');
        Route::delete('active-sessions/{id}', [ActiveSessionController::class, 'destroy'])->name('active-sessions.destroy');

        Route::get('backups', [BackupController::class, 'index'])->name('backups.index');
        Route::post('backups', [BackupController::class, 'store'])->middleware('throttle:5,1')->name('backups.store');
        Route::get('backups/{id}/download', [BackupController::class, 'download'])->middleware('throttle:10,1')->name('backups.download');
        Route::post('backups/restore', [BackupController::class, 'restore'])->middleware('throttle:3,1')->name('backups.restore');
        Route::delete('backups/{id}', [BackupController::class, 'destroy'])->name('backups.destroy');
    });
