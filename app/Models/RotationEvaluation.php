<?php

namespace App\Models;

use App\Enums\EvaluatorRole;
use App\Enums\RotationRecommendation;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

#[Fillable([
    'rotation_id',
    'evaluator_id',
    'evaluator_role',
    'technical_score',
    'adaptability_score',
    'sow_compliance_score',
    'notes',
    'recommendation',
])]
class RotationEvaluation extends Model
{
    use HasFactory, LogsActivity;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'evaluator_role' => EvaluatorRole::class,
            'recommendation' => RotationRecommendation::class,
            'technical_score' => 'integer',
            'adaptability_score' => 'integer',
            'sow_compliance_score' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<UserRotation, $this>
     */
    public function rotation(): BelongsTo
    {
        return $this->belongsTo(UserRotation::class, 'rotation_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function evaluator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'evaluator_id');
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logFillable()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
    }
}
