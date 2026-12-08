<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\RoleName;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Spatie\Permission\Traits\HasRoles;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;
use App\Models\UserRotation;
use App\Models\RotationEvaluation;

#[Fillable(['name', 'email', 'phone_number', 'password', 'company_id', 'group_id', 'employee_id', 'is_verified', 'is_active', 'show_in_reports', 'show_in_dashboard', 'show_in_roster', 'show_in_whatsapp', 'show_in_api', 'show_in_rotation', 'azure_id'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable, TwoFactorAuthenticatable, LogsActivity;

    /** @var list<string> */
    public const REPORT_VISIBILITY_FIELDS = [
        'show_in_dashboard',
        'show_in_roster',
        'show_in_whatsapp',
        'show_in_api',
        'show_in_rotation',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'is_verified' => 'boolean',
            'is_active' => 'boolean',
            'show_in_reports' => 'boolean',
            'show_in_dashboard' => 'boolean',
            'show_in_roster' => 'boolean',
            'show_in_whatsapp' => 'boolean',
            'show_in_api' => 'boolean',
            'show_in_rotation' => 'boolean',
            'last_active_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<Company, $this>
     */
    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * @return BelongsTo<Group, $this>
     */
    public function group(): BelongsTo
    {
        return $this->belongsTo(Group::class);
    }

    /**
     * @return HasMany<UserShiftAssignment, $this>
     */
    public function shiftAssignments(): HasMany
    {
        return $this->hasMany(UserShiftAssignment::class);
    }

    /**
     * @return HasMany<UserShiftException, $this>
     */
    public function exceptions(): HasMany
    {
        return $this->hasMany(UserShiftException::class);
    }

    /**
     * @return HasOne<UserShiftAssignment, $this>
     */
    public function activeShiftAssignment(): HasOne
    {
        return $this->hasOne(UserShiftAssignment::class)
            ->where(function ($query) {
                $query->whereNull('effective_to')
                    ->orWhere('effective_to', '>=', now()->toDateString());
            })
            ->orderByDesc('effective_from');
    }

    /**
     * @return HasMany<AttendanceLog, $this>
     */
    public function attendanceLogs(): HasMany
    {
        return $this->hasMany(AttendanceLog::class);
    }

    /**
     * @return HasMany<AttendanceDay, $this>
     */
    public function attendanceDays(): HasMany
    {
        return $this->hasMany(AttendanceDay::class);
    }

    /**
     * @return HasMany<UserLeave, $this>
     */
    public function leaves(): HasMany
    {
        return $this->hasMany(UserLeave::class);
    }

    /**
     * @return HasMany<UserLeave, $this>
     */
    public function devices()
    {
        return $this->hasMany(UserDevice::class);
    }

    /**
     * Get the sharepoint initiatives associated with the user.
     */
    public function sharepointInitiatives()
    {
        return $this->belongsToMany(SharePointInitiative::class, 'initiative_user', 'user_id', 'sharepoint_initiative_id');
    }

    /**
     * @return HasMany<UserRotation, $this>
     */
    public function rotations(): HasMany
    {
        return $this->hasMany(UserRotation::class);
    }

    /**
     * @return HasMany<RotationEvaluation, $this>
     */
    public function rotationEvaluations(): HasMany
    {
        return $this->hasMany(RotationEvaluation::class, 'evaluator_id');
    }

    /**
     * @return HasMany<DailyActivity, $this>
     */
    public function dailyActivities(): HasMany
    {
        return $this->hasMany(DailyActivity::class);
    }

    public function markLastActive(): void
    {
        $this->newQuery()
            ->whereKey($this->getKey())
            ->update(['last_active_at' => now()]);
    }

    /**
     * Base scope for active non-pool operational users.
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    private function scopeOperationalBase(Builder $query): Builder
    {
        return $query
            ->where('is_active', true)
            ->whereDoesntHave('roles', fn (Builder $q) => $q->where('name', RoleName::PoolAccount->value));
    }

    /**
     * Users visible in at least one operational report/display channel.
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInReports(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)->where('show_in_reports', true);
    }

    /**
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInDashboard(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)->where('show_in_dashboard', true);
    }

    /**
     * Users eligible for Work Roster and Roster exports (requires an Employee ID).
     *
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInRoster(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)
            ->where('show_in_roster', true)
            ->whereNotNull('employee_id');
    }

    /**
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInWhatsapp(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)->where('show_in_whatsapp', true);
    }

    /**
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInApi(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)->where('show_in_api', true);
    }

    /**
     * @param  Builder<User>  $query
     * @return Builder<User>
     */
    public function scopeVisibleInRotation(Builder $query): Builder
    {
        return $this->scopeOperationalBase($query)->where('show_in_rotation', true);
    }

    /**
     * Normalize granular display visibility flags and sync the summary show_in_reports column.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, bool>
     */
    public static function normalizeReportVisibility(array $input, RoleName $role, ?self $existing = null): array
    {
        $isPool = $role === RoleName::PoolAccount;
        $roleDefault = ! in_array($role, [RoleName::SuperAdmin, RoleName::PoolAccount], true);
        $fallback = array_key_exists('show_in_reports', $input)
            ? (bool) $input['show_in_reports']
            : null;

        $normalized = [];
        $anyVisible = false;

        foreach (self::REPORT_VISIBILITY_FIELDS as $field) {
            if ($isPool) {
                $value = false;
            } elseif (array_key_exists($field, $input)) {
                $value = (bool) $input[$field];
            } elseif ($fallback !== null) {
                $value = $fallback;
            } elseif ($existing !== null) {
                $value = (bool) $existing->{$field};
            } else {
                $value = $roleDefault;
            }

            $normalized[$field] = $value;
            $anyVisible = $anyVisible || $value;
        }

        $normalized['show_in_reports'] = ! $isPool && $anyVisible;

        return $normalized;
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }
}
