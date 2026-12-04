<?php

namespace App\Models;

use App\Enums\EvaluatorRole;
use App\Enums\RotationStatus;
use App\Enums\RotationType;
use App\Enums\SowComplianceStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

#[Fillable([
    'user_id',
    'rotation_type',
    'status',
    'origin_sow_id',
    'target_sow_id',
    'sow_compliance_status',
    'sow_compliance_notes',
    'origin_workplace_id',
    'target_workplace_id',
    'start_date',
    'end_date',
    'is_permanent',
    'requested_by',
    'assigned_by',
    'reason',
])]
class UserRotation extends Model
{
    use HasFactory, LogsActivity;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'rotation_type' => RotationType::class,
            'status' => RotationStatus::class,
            'sow_compliance_status' => SowComplianceStatus::class,
            'start_date' => 'date',
            'end_date' => 'date',
            'is_permanent' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Sow, $this>
     */
    public function originSow(): BelongsTo
    {
        return $this->belongsTo(Sow::class, 'origin_sow_id');
    }

    /**
     * @return BelongsTo<Sow, $this>
     */
    public function targetSow(): BelongsTo
    {
        return $this->belongsTo(Sow::class, 'target_sow_id');
    }

    /**
     * @return BelongsTo<Workplace, $this>
     */
    public function originWorkplace(): BelongsTo
    {
        return $this->belongsTo(Workplace::class, 'origin_workplace_id');
    }

    /**
     * @return BelongsTo<Workplace, $this>
     */
    public function targetWorkplace(): BelongsTo
    {
        return $this->belongsTo(Workplace::class, 'target_workplace_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    /**
     * @return HasMany<RotationEvaluation, $this>
     */
    public function evaluations(): HasMany
    {
        return $this->hasMany(RotationEvaluation::class, 'rotation_id');
    }

    /**
     * @return HasMany<RotationHistory, $this>
     */
    public function histories(): HasMany
    {
        return $this->hasMany(RotationHistory::class, 'rotation_id');
    }

    /**
     * Calculate remaining days of rotation.
     */
    public function remainingDays(): ?int
    {
        if (!$this->end_date || $this->is_permanent) {
            return null;
        }

        return max(0, (int) now()->startOfDay()->diffInDays($this->end_date, false));
    }

    /**
     * Scope query to rotations where the user is the rotated engineer or designated target PIC.
     *
     * @param  Builder<UserRotation>  $query
     * @return Builder<UserRotation>
     */
    public function scopeWhereParticipantOrPic(Builder $query, int $userId): Builder
    {
        return $query->where(function (Builder $q) use ($userId) {
            $q->where('user_id', $userId)
                ->orWhere(function (Builder $wp) use ($userId) {
                    $wp->whereIn('rotation_type', [RotationType::Workplace->value, RotationType::Combined->value])
                        ->whereHas('targetWorkplace', fn (Builder $w) => $w->where('pic_user_id', $userId));
                })
                ->orWhere(function (Builder $sow) use ($userId) {
                    $sow->whereIn('rotation_type', [RotationType::Job->value, RotationType::Combined->value])
                        ->whereHas('targetSow', fn (Builder $s) => $s->where('pic_user_id', $userId));
                });
        });
    }

    /**
     * Scope query to rotations currently awaiting evaluation from the given user.
     *
     * @param  Builder<UserRotation>  $query
     * @return Builder<UserRotation>
     */
    public function scopeWhereNeedsEvaluationBy(Builder $query, User $user): Builder
    {
        return $query->whereDoesntHave('evaluations', function (Builder $e) use ($user) {
            $e->where('evaluator_id', $user->id);
        })->where(function (Builder $q) use ($user) {
            $q->where('user_id', $user->id)
                ->orWhere(function (Builder $wp) use ($user) {
                    $wp->whereIn('rotation_type', [RotationType::Workplace->value, RotationType::Combined->value])
                        ->whereHas('targetWorkplace', fn (Builder $w) => $w->where('pic_user_id', $user->id));
                })
                ->orWhere(function (Builder $sow) use ($user) {
                    $sow->whereIn('rotation_type', [RotationType::Job->value, RotationType::Combined->value])
                        ->whereHas('targetSow', fn (Builder $s) => $s->where('pic_user_id', $user->id));
                });
        });
    }

    /**
     * Collect designated target PIC users for this rotation based on rotation type.
     *
     * @return array<int, array{id: int, name: string, phone_number: string|null, scope: string}>
     */
    public function getResponsiblePics(): array
    {
        $pics = [];
        $type = $this->rotation_type?->value ?? $this->rotation_type;

        if (in_array($type, [RotationType::Workplace->value, RotationType::Combined->value], true)
            && $this->targetWorkplace?->picUser
        ) {
            $u = $this->targetWorkplace->picUser;
            $pics[$u->id] = [
                'id' => $u->id,
                'name' => $u->name,
                'phone_number' => $u->phone_number,
                'scope' => 'Lokasi',
            ];
        }

        if (in_array($type, [RotationType::Job->value, RotationType::Combined->value], true)
            && $this->targetSow?->picUser
        ) {
            $u = $this->targetSow->picUser;
            if (isset($pics[$u->id])) {
                $pics[$u->id]['scope'] = 'Lokasi & SOW';
            } else {
                $pics[$u->id] = [
                    'id' => $u->id,
                    'name' => $u->name,
                    'phone_number' => $u->phone_number,
                    'scope' => 'SOW',
                ];
            }
        }

        return array_values($pics);
    }

    /**
     * @return array<int, int>
     */
    public function getResponsiblePicIds(): array
    {
        $ids = [];
        $type = $this->rotation_type?->value ?? $this->rotation_type;

        if (in_array($type, [RotationType::Workplace->value, RotationType::Combined->value], true)
            && $this->targetWorkplace?->pic_user_id
        ) {
            $ids[] = (int) $this->targetWorkplace->pic_user_id;
        }

        if (in_array($type, [RotationType::Job->value, RotationType::Combined->value], true)
            && $this->targetSow?->pic_user_id
        ) {
            $ids[] = (int) $this->targetSow->pic_user_id;
        }

        return array_values(array_unique($ids));
    }

    public function isPic(User $user): bool
    {
        return in_array((int) $user->id, $this->getResponsiblePicIds(), true);
    }

    public function hasAssignedPic(): bool
    {
        return count($this->getResponsiblePicIds()) > 0;
    }

    /**
     * Resolve authoritative evaluator role for a given user evaluating this rotation.
     */
    public function resolveEvaluatorRoleFor(User $user): EvaluatorRole
    {
        if ((int) $user->id === (int) $this->user_id) {
            return EvaluatorRole::Engineer;
        }

        if ($this->isPic($user)) {
            return EvaluatorRole::Pic;
        }

        return EvaluatorRole::Supervisor;
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }
}
