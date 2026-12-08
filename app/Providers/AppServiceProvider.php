<?php

namespace App\Providers;

use App\Repositories\Contracts\FingerprintClientInterface;
use App\Repositories\Contracts\LeaveApprovalRepositoryInterface;
use App\Repositories\Eloquent\LeaveApprovalRepository;
use App\Repositories\Contracts\SihepiTicketClientInterface;
use App\Repositories\Contracts\TicketDashboardRepositoryInterface;
use App\Repositories\Contracts\TicketRepositoryInterface;
use App\Repositories\Contracts\TicketSyncRunRepositoryInterface;
use App\Repositories\Contracts\TicketQueryRepositoryInterface;
use App\Repositories\Contracts\ActivityLogRepositoryInterface;
use App\Models\User;
use App\Models\Company;
use App\Models\Group;
use App\Models\Shift;
use App\Models\Ticket;
use App\Observers\CompanyObserver;
use App\Observers\GroupObserver;
use App\Observers\ShiftObserver;
use App\Observers\TicketObserver;
use App\Models\Holiday;
use App\Observers\HolidayObserver;
use App\Repositories\Contracts\AttendanceDayRepositoryInterface;
use App\Repositories\Contracts\AttendanceLogRepositoryInterface;
use App\Repositories\Contracts\AttendanceSyncRunRepositoryInterface;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use App\Repositories\Contracts\ShiftRepositoryInterface;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Repositories\Contracts\UserShiftAssignmentRepositoryInterface;
use App\Repositories\Contracts\GroupRepositoryInterface;
use App\Repositories\Contracts\UserLeaveRepositoryInterface;
use App\Repositories\Eloquent\AttendanceDayRepository;
use App\Repositories\Eloquent\AttendanceLogRepository;
use App\Repositories\Eloquent\AttendanceSyncRunRepository;
use App\Repositories\Eloquent\CompanyRepository;
use App\Repositories\Eloquent\ShiftRepository;
use App\Repositories\Eloquent\UserRepository;
use App\Repositories\Eloquent\UserShiftAssignmentRepository;
use App\Repositories\Eloquent\GroupRepository;
use App\Repositories\Eloquent\UserLeaveRepository;
use App\Repositories\Eloquent\TicketDashboardRepository;
use App\Repositories\Eloquent\TicketRepository;
use App\Repositories\Eloquent\TicketSyncRunRepository;
use App\Repositories\Eloquent\TicketQueryRepository;
use App\Repositories\Eloquent\ActivityLogRepository;
use App\Repositories\Contracts\HolidayRepositoryInterface;
use App\Repositories\Eloquent\HolidayRepository;
use App\Repositories\Contracts\SettingRepositoryInterface;
use App\Repositories\Eloquent\SettingRepository;
use App\Repositories\Contracts\SessionRepositoryInterface;
use App\Repositories\Eloquent\SessionRepository;
use App\Models\Setting;
use App\Observers\SettingObserver;
use App\Models\Sow;
use App\Models\Workplace;
use App\Observers\SowObserver;
use App\Observers\WorkplaceObserver;
use App\Models\UserRotation;
use App\Policies\RotationPolicy;
use App\Repositories\Contracts\RotationRepositoryInterface;
use App\Repositories\Eloquent\RotationRepository;
use App\Repositories\Contracts\SowRepositoryInterface;
use App\Repositories\Eloquent\SowRepository;
use App\Repositories\Contracts\WorkplaceRepositoryInterface;
use App\Repositories\Eloquent\WorkplaceRepository;
use Illuminate\Support\Facades\Gate;
use App\Services\Fingerprint\SqlFingerprintClient;
use App\Services\Sihepi\HttpSihepiTicketClient;
use App\Repositories\Contracts\SharePointClientInterface;
use App\Services\SharePoint\GraphSharePointClient;
use App\Repositories\Contracts\MailLogRepositoryInterface;
use App\Repositories\Eloquent\MailLogRepository;
use App\Repositories\Contracts\BackupArchiveRepositoryInterface;
use App\Repositories\Eloquent\BackupArchiveRepository;
use App\Models\ApiToken;
use App\Models\DailyActivity;
use App\Policies\ApiTokenPolicy;
use App\Policies\DailyActivityPolicy;
use App\Repositories\Contracts\ApiTokenRepositoryInterface;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use App\Repositories\Contracts\OpenApiQueryRepositoryInterface;
use App\Repositories\Eloquent\ApiTokenRepository;
use App\Repositories\Eloquent\DailyActivityRepository;
use App\Repositories\Eloquent\OpenApiQueryRepository;
use App\Services\Mail\MailConfigService;
use App\Services\Mail\MailLogRecorder;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use SocialiteProviders\Manager\SocialiteWasCalled;
use SocialiteProviders\Azure\AzureExtendSocialite;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(LeaveApprovalRepositoryInterface::class, LeaveApprovalRepository::class);
        $this->app->bind(UserRepositoryInterface::class, UserRepository::class);
        $this->app->bind(CompanyRepositoryInterface::class, CompanyRepository::class);
        $this->app->bind(ShiftRepositoryInterface::class, ShiftRepository::class);
        $this->app->bind(UserShiftAssignmentRepositoryInterface::class, UserShiftAssignmentRepository::class);
        $this->app->bind(AttendanceLogRepositoryInterface::class, AttendanceLogRepository::class);
        $this->app->bind(AttendanceDayRepositoryInterface::class, AttendanceDayRepository::class);
        $this->app->bind(AttendanceSyncRunRepositoryInterface::class, AttendanceSyncRunRepository::class);
        $this->app->bind(FingerprintClientInterface::class, SqlFingerprintClient::class);
        $this->app->bind(GroupRepositoryInterface::class, GroupRepository::class);
        $this->app->bind(UserLeaveRepositoryInterface::class, UserLeaveRepository::class);
        $this->app->bind(SihepiTicketClientInterface::class, HttpSihepiTicketClient::class);
        $this->app->bind(TicketRepositoryInterface::class, TicketRepository::class);
        $this->app->bind(TicketDashboardRepositoryInterface::class, TicketDashboardRepository::class);
        $this->app->bind(TicketQueryRepositoryInterface::class, TicketQueryRepository::class);
        $this->app->bind(TicketSyncRunRepositoryInterface::class, TicketSyncRunRepository::class);
        $this->app->bind(ActivityLogRepositoryInterface::class, ActivityLogRepository::class);
        $this->app->bind(HolidayRepositoryInterface::class, HolidayRepository::class);
        $this->app->bind(SettingRepositoryInterface::class, SettingRepository::class);
        $this->app->bind(SessionRepositoryInterface::class, SessionRepository::class);
        $this->app->bind(SharePointClientInterface::class, GraphSharePointClient::class);
        $this->app->bind(RotationRepositoryInterface::class, RotationRepository::class);
        $this->app->bind(SowRepositoryInterface::class, SowRepository::class);
        $this->app->bind(WorkplaceRepositoryInterface::class, WorkplaceRepository::class);
        $this->app->bind(MailLogRepositoryInterface::class, MailLogRepository::class);
        $this->app->bind(BackupArchiveRepositoryInterface::class, BackupArchiveRepository::class);
        $this->app->bind(ApiTokenRepositoryInterface::class, ApiTokenRepository::class);
        $this->app->bind(OpenApiQueryRepositoryInterface::class, OpenApiQueryRepository::class);
        $this->app->bind(DailyActivityRepositoryInterface::class, DailyActivityRepository::class);
        $this->app->singleton(MailLogRecorder::class);
        $this->app->singleton(MailConfigService::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureLastActiveTracking();
        $this->configureMailLogging();
        // Biarkan Laravel mendeteksi HTTPS dari proxy secara otomatis
        // agar tidak merusak akses langsung via IP.

        Company::observe(CompanyObserver::class);
        Group::observe(GroupObserver::class);
        Shift::observe(ShiftObserver::class);
        Ticket::observe(TicketObserver::class);
        Holiday::observe(HolidayObserver::class);
        Setting::observe(SettingObserver::class);
        Sow::observe(SowObserver::class);
        Workplace::observe(WorkplaceObserver::class);

        Gate::policy(UserRotation::class, RotationPolicy::class);
        Gate::policy(ApiToken::class, ApiTokenPolicy::class);
        Gate::policy(DailyActivity::class, DailyActivityPolicy::class);

        RateLimiter::for('open-api', function (Request $request): Limit {
            $token = $request->attributes->get('api_token');
            $key = $token instanceof ApiToken ? "api-token:{$token->id}" : $request->ip();

            return Limit::perMinute(60)->by($key);
        });

        Event::listen(
            SocialiteWasCalled::class,
            [AzureExtendSocialite::class, 'handle']
        );
    }

    protected function configureMailLogging(): void
    {
        if (!app()->runningUnitTests()) {
            app(MailConfigService::class)->applyFromSettings();
        }

        Queue::before(function (): void {
            app(MailConfigService::class)->applyFromSettings();
        });

        Event::listen(MessageSending::class, function (MessageSending $event): void {
            app(MailLogRecorder::class)->recordSending($event);
        });

        Event::listen(MessageSent::class, function (MessageSent $event): void {
            app(MailLogRecorder::class)->markSent($event);
        });
    }

    protected function configureLastActiveTracking(): void
    {
        Event::listen(Login::class, function (Login $event): void {
            if ($event->user instanceof User) {
                $event->user->markLastActive();
            }
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
