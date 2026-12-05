<?php

namespace App\Services\Mail;

use App\Repositories\Contracts\SettingRepositoryInterface;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Throwable;

class MailConfigService
{
    public function __construct(
        private readonly SettingRepositoryInterface $settings
    ) {}

    /**
     * Hydrate runtime mail configuration from cached system settings.
     */
    public function applyFromSettings(bool $purgeTransport = false): void
    {
        try {
            if (!Schema::hasTable('settings')) {
                return;
            }

            $mailer = $this->settings->get('mail_mailer');
            $scheme = $this->settings->get('mail_scheme');
            $host = $this->settings->get('mail_host');
            $port = $this->settings->get('mail_port');
            $username = $this->settings->get('mail_username');
            $password = $this->settings->get('mail_password');
            $fromAddress = $this->settings->get('mail_from_address');
            $fromName = $this->settings->get('mail_from_name');

            $smtpChanged = false;

            if (is_string($mailer) && $mailer !== '') {
                if (Config::get('mail.default') !== $mailer) {
                    Config::set('mail.default', $mailer);
                    $smtpChanged = true;
                }
            }

            if ($scheme !== null) {
                $normalizedScheme = is_string($scheme) && trim($scheme) !== '' && $scheme !== 'none'
                    ? trim($scheme)
                    : null;
                if (Config::get('mail.mailers.smtp.scheme') !== $normalizedScheme) {
                    Config::set('mail.mailers.smtp.scheme', $normalizedScheme);
                    $smtpChanged = true;
                }
            }

            if (is_string($host) && trim($host) !== '') {
                $trimmedHost = trim($host);
                if (Config::get('mail.mailers.smtp.host') !== $trimmedHost) {
                    Config::set('mail.mailers.smtp.host', $trimmedHost);
                    $smtpChanged = true;
                }
            }

            if ($port !== null && (int) $port > 0) {
                $intPort = (int) $port;
                if ((int) Config::get('mail.mailers.smtp.port') !== $intPort) {
                    Config::set('mail.mailers.smtp.port', $intPort);
                    $smtpChanged = true;
                }
            }

            if ($username !== null) {
                $normalizedUsername = is_string($username) && trim($username) !== '' ? trim($username) : null;
                if (Config::get('mail.mailers.smtp.username') !== $normalizedUsername) {
                    Config::set('mail.mailers.smtp.username', $normalizedUsername);
                    $smtpChanged = true;
                }
            }

            if (is_string($password) && $password !== '') {
                if (Config::get('mail.mailers.smtp.password') !== $password) {
                    Config::set('mail.mailers.smtp.password', $password);
                    $smtpChanged = true;
                }
            }

            if (is_string($fromAddress) && trim($fromAddress) !== '') {
                Config::set('mail.from.address', trim($fromAddress));
            }

            if (is_string($fromName) && trim($fromName) !== '') {
                Config::set('mail.from.name', trim($fromName));
            }

            if ($purgeTransport || $smtpChanged) {
                Mail::purge('smtp');
            }
        } catch (Throwable $e) {
            Log::warning('Unable to apply runtime mail settings: ' . $e->getMessage());
        }
    }
}
