<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TestSmtpMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $triggeredByName
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '[' . config('app.name', 'OpsToday') . '] Uji Coba Konfigurasi SMTP',
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: sprintf(
                '<div style="font-family: sans-serif; line-height: 1.6; color: #111827;">'
                . '<h2 style="margin-bottom: 8px; color: #1B5E20;">Konfigurasi SMTP Berhasil</h2>'
                . '<p>Email ini dikirim untuk memverifikasi pengaturan SMTP pada halaman <strong>System Configuration</strong>.</p>'
                . '<p><strong>Dipicu oleh:</strong> %s<br>'
                . '<strong>Mailer:</strong> %s<br>'
                . '<strong>Host:</strong> %s:%s<br>'
                . '<strong>Waktu:</strong> %s</p>'
                . '</div>',
                e($this->triggeredByName),
                e((string) config('mail.default')),
                e((string) config('mail.mailers.smtp.host')),
                e((string) config('mail.mailers.smtp.port')),
                e(now()->toDateTimeString())
            ),
        );
    }
}
