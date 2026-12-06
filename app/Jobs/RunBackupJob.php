<?php

namespace App\Jobs;

use App\Enums\BackupStatus;
use App\Models\BackupArchive;
use App\Services\Backup\BackupManagerService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;
use Throwable;

class RunBackupJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 600;

    public int $tries = 1;

    public bool $deleteWhenMissingModels = true;

    public function __construct(
        public BackupArchive $archive
    ) {}

    public function handle(BackupManagerService $backupManager): void
    {
        $backupManager->executeBackup($this->archive);
    }

    public function failed(?Throwable $exception): void
    {
        $this->archive->refresh();

        if ($this->archive->status !== BackupStatus::Completed) {
            $this->archive->update([
                'status' => BackupStatus::Failed,
                'error_message' => Str::limit(
                    $exception?->getMessage() ?? 'Backup job gagal dijalankan oleh queue worker.',
                    2000
                ),
            ]);
        }
    }
}
