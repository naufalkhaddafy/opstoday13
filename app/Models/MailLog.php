<?php

namespace App\Models;

use App\Enums\MailLogStatus;
use Illuminate\Database\Eloquent\Model;

class MailLog extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'uuid',
        'recipient_email',
        'recipient_name',
        'subject',
        'mailable',
        'mailer',
        'status',
        'message_id',
        'error_message',
        'metadata',
        'sent_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => MailLogStatus::class,
            'metadata' => 'array',
            'sent_at' => 'datetime',
        ];
    }
}
