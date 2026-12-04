<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

#[Fillable([
    'code',
    'title',
    'department',
    'pic_user_id',
    'required_skills',
    'is_active',
])]
class Sow extends Model
{
    use HasFactory, LogsActivity;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * Interact with the required_skills attribute.
     */
    protected function requiredSkills(): \Illuminate\Database\Eloquent\Casts\Attribute
    {
        return \Illuminate\Database\Eloquent\Casts\Attribute::make(
            get: fn ($value) => is_array($value) ? $value : (is_string($value) ? (json_decode($value, true) ?: []) : []),
            set: fn ($value) => is_array($value) ? json_encode($value) : $value,
        );
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function picUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'pic_user_id');
    }

    /**
     * @return HasMany<UserRotation, $this>
     */
    public function originRotations(): HasMany
    {
        return $this->hasMany(UserRotation::class, 'origin_sow_id');
    }

    /**
     * @return HasMany<UserRotation, $this>
     */
    public function targetRotations(): HasMany
    {
        return $this->hasMany(UserRotation::class, 'target_sow_id');
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }
}
