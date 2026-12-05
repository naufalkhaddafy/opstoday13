<?php

namespace App\Jobs;

use App\Mail\UserVerifiedMail;
use App\Models\User;
use App\Services\Mail\MailLogRecorder;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;
use Throwable;

class SendUserVerifiedEmail implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public User $user,
        public User $verifier
    ) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            Mail::to($this->user->email)->send(new UserVerifiedMail($this->user, $this->verifier));
        } catch (Throwable $e) {
            $this->recordFailure($e);

            throw $e;
        }
    }

    public function failed(Throwable $exception): void
    {
        $this->recordFailure($exception);
    }

    private function recordFailure(Throwable $exception): void
    {
        if (!$this->user->email) {
            return;
        }

        app(MailLogRecorder::class)->markFailed(
            $this->user->email,
            'Your Account Has Been Verified',
            $exception->getMessage(),
            UserVerifiedMail::class,
            $this->user->name,
            [
                'job' => self::class,
                'user_id' => $this->user->id,
                'verifier_id' => $this->verifier->id,
            ]
        );
    }
}
