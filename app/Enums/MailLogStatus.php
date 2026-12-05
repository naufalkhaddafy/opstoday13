<?php

namespace App\Enums;

enum MailLogStatus: string
{
    case Sending = 'sending';
    case Sent = 'sent';
    case Failed = 'failed';
}
