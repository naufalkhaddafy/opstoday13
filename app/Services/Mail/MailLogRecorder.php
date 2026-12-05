<?php

namespace App\Services\Mail;

use App\Enums\MailLogStatus;
use App\Models\MailLog;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Mail\Events\MessageSent;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Symfony\Component\Mime\Address;
use Throwable;

class MailLogRecorder
{
    public const HEADER_UUID = 'X-Mail-Log-UUID';

    public function recordSending(MessageSending $event): void
    {
        try {
            $toAddresses = $event->message->getTo();
            $primaryRecipient = $toAddresses[0] ?? null;
            $recipientEmail = $primaryRecipient instanceof Address
                ? $primaryRecipient->getAddress()
                : 'unknown@local';
            $recipientName = $primaryRecipient instanceof Address
                ? ($primaryRecipient->getName() ?: null)
                : null;

            $uuid = (string) Str::uuid();
            $mailable = $this->resolveMailableName($event->data);
            $mailer = is_string($event->data['mailer'] ?? null)
                ? $event->data['mailer']
                : config('mail.default');

            $event->message->getHeaders()->addTextHeader(self::HEADER_UUID, $uuid);

            MailLog::create([
                'uuid' => $uuid,
                'recipient_email' => Str::limit($recipientEmail, 255, ''),
                'recipient_name' => $recipientName ? Str::limit($recipientName, 255, '') : null,
                'subject' => Str::limit($event->message->getSubject() ?: '(No Subject)', 255),
                'mailable' => $mailable,
                'mailer' => $mailer,
                'status' => MailLogStatus::Sending,
                'metadata' => $this->extractSafeMetadata($event->data, $toAddresses),
            ]);
        } catch (Throwable $e) {
            Log::warning('Failed to record outgoing mail log (sending): ' . $e->getMessage());
        }
    }

    public function markSent(MessageSent $event): void
    {
        try {
            $headers = $event->sent->getOriginalMessage()->getHeaders();
            $uuidHeader = $headers->get(self::HEADER_UUID);
            $uuid = $uuidHeader?->getBodyAsString();
            $messageId = $event->sent->getMessageId();

            if ($uuid) {
                $updated = MailLog::query()
                    ->where('uuid', $uuid)
                    ->update([
                        'status' => MailLogStatus::Sent->value,
                        'message_id' => $messageId ? Str::limit($messageId, 255, '') : null,
                        'sent_at' => now(),
                        'updated_at' => now(),
                    ]);

                if ($updated > 0) {
                    return;
                }
            }

            $toAddresses = $event->message->getTo();
            $primaryRecipient = $toAddresses[0] ?? null;
            MailLog::create([
                'uuid' => $uuid ?: (string) Str::uuid(),
                'recipient_email' => $primaryRecipient instanceof Address ? $primaryRecipient->getAddress() : 'unknown@local',
                'recipient_name' => $primaryRecipient instanceof Address ? ($primaryRecipient->getName() ?: null) : null,
                'subject' => Str::limit($event->message->getSubject() ?: '(No Subject)', 255),
                'mailable' => $this->resolveMailableName($event->data),
                'mailer' => config('mail.default'),
                'status' => MailLogStatus::Sent,
                'message_id' => $messageId ? Str::limit($messageId, 255, '') : null,
                'metadata' => $this->extractSafeMetadata($event->data, $toAddresses),
                'sent_at' => now(),
            ]);
        } catch (Throwable $e) {
            Log::warning('Failed to record outgoing mail log (sent): ' . $e->getMessage());
        }
    }

    /**
     * @param  array<string, mixed>  $metadata
     */
    public function markFailed(
        string $recipientEmail,
        string $subject,
        string $errorMessage,
        ?string $mailable = null,
        ?string $recipientName = null,
        array $metadata = []
    ): void {
        try {
            $normalizedEmail = Str::limit($recipientEmail ?: 'unknown@local', 255, '');
            $normalizedSubject = Str::limit($subject ?: '(No Subject)', 255);
            $safeError = Str::limit($errorMessage, 2000);

            $pendingLog = MailLog::query()
                ->where('recipient_email', $normalizedEmail)
                ->where('subject', $normalizedSubject)
                ->where('status', MailLogStatus::Sending->value)
                ->where('created_at', '>=', now()->subMinutes(10))
                ->latest('id')
                ->first();

            if ($pendingLog) {
                $mergedMetadata = array_merge($pendingLog->metadata ?? [], $metadata);
                $pendingLog->update([
                    'status' => MailLogStatus::Failed,
                    'error_message' => $safeError,
                    'mailable' => $pendingLog->mailable ?: ($mailable ? class_basename($mailable) : null),
                    'metadata' => !empty($mergedMetadata) ? $mergedMetadata : null,
                ]);

                return;
            }

            MailLog::create([
                'uuid' => (string) Str::uuid(),
                'recipient_email' => $normalizedEmail,
                'recipient_name' => $recipientName ? Str::limit($recipientName, 255, '') : null,
                'subject' => $normalizedSubject,
                'mailable' => $mailable ? class_basename($mailable) : null,
                'mailer' => config('mail.default'),
                'status' => MailLogStatus::Failed,
                'error_message' => $safeError,
                'metadata' => !empty($metadata) ? $metadata : null,
            ]);
        } catch (Throwable $e) {
            Log::warning('Failed to record outgoing mail log (failed): ' . $e->getMessage());
        }
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function resolveMailableName(array $data): ?string
    {
        $candidate = $data['__laravel_mailable']
            ?? $data['__laravel_notification']
            ?? null;

        if (is_string($candidate) && $candidate !== '') {
            return class_basename($candidate);
        }

        return null;
    }

    /**
     * Extract non-sensitive context metadata without storing raw HTML or single-use decision tokens.
     *
     * @param  array<string, mixed>  $data
     * @param  array<int, Address>  $toAddresses
     * @return array<string, mixed>
     */
    private function extractSafeMetadata(array $data, array $toAddresses): array
    {
        $meta = [];

        if (count($toAddresses) > 1) {
            $meta['recipients'] = array_values(array_map(
                fn (Address $addr) => $addr->getAddress(),
                $toAddresses
            ));
        }

        if (!empty($data['__laravel_mailable']) && is_string($data['__laravel_mailable'])) {
            $meta['mailable_class'] = $data['__laravel_mailable'];
        }

        if (isset($data['leave']) && is_object($data['leave']) && isset($data['leave']->id)) {
            $meta['leave_id'] = $data['leave']->id;
        }

        if (isset($data['user']) && is_object($data['user']) && isset($data['user']->id)) {
            $meta['user_id'] = $data['user']->id;
        }

        if (isset($data['verifier']) && is_object($data['verifier']) && isset($data['verifier']->id)) {
            $meta['verifier_id'] = $data['verifier']->id;
        }

        return $meta;
    }
}
