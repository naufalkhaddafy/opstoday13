<?php

namespace App\Jobs;

use App\Models\BackupArchive;
use App\Services\Backup\BackupManagerService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RunBackupJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 600;

    public int $tries = 1;

    public function __construct(
        public BackupArchive $archive
    ) {}

    public function handle(BackupManagerService $backupManager): void
    {
        $backupManager->executeBackup($this->archive);
    }
}
