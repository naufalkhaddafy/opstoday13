<?php

namespace App\Models;

use App\Enums\BackupScope;
use App\Enums\BackupStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BackupArchive extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'uuid',
        'filename',
        'storage_path',
        'scope',
        'source_connection',
        'source_driver',
        'format',
        'includes_media',
        'file_size_bytes',
        'checksum_sha256',
        'status',
        'error_message',
        'notes',
        'metadata',
        'created_by',
        'completed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'scope' => BackupScope::class,
            'format' => 'string',
            'status' => BackupStatus::class,
            'includes_media' => 'boolean',
            'file_size_bytes' => 'integer',
            'metadata' => 'array',
            'completed_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
