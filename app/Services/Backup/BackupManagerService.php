<?php

namespace App\Services\Backup;

use App\Enums\BackupScope;
use App\Enums\BackupStatus;
use App\Models\BackupArchive;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use Throwable;

class BackupManagerService
{
    public function __construct(
        private readonly ArchivePackageService $archivePackage,
        private readonly PortableDatabaseExporter $exporter,
        private readonly PortableDatabaseImporter $importer,
        private readonly MediaArchiveService $mediaService,
        private readonly SchemaOrderingService $schemaOrdering
    ) {}

    /**
     * Return available database connections for Backup/Restore UI.
     *
     * @return list<array{key: string, label: string, driver: string, database: string, available: bool, driver_installed: bool, is_default: bool, error: ?string}>
     */
    public function getAvailableConnections(): array
    {
        $defaultConnection = (string) config('database.default', 'mysql');
        $availableDrivers = \PDO::getAvailableDrivers();
        $candidates = ['mysql'];
        $results = [];

        foreach ($candidates as $key) {
            $cfg = config("database.connections.{$key}");
            if (!is_array($cfg)) {
                continue;
            }

            $driver = (string) ($cfg['driver'] ?? $key);
            $pdoDriverName = $driver === 'mariadb' ? 'mysql' : $driver;
            $driverInstalled = in_array($pdoDriverName, $availableDrivers, true);
            $error = null;
            $connected = false;

            if ($driverInstalled) {
                try {
                    DB::connection($key)->getPdo();
                    $connected = true;
                } catch (Throwable $e) {
                    $error = $e->getMessage();
                }
            } else {
                $error = "Ekstensi PHP pdo_{$pdoDriverName} belum aktif di server ini.";
            }

            $results[] = [
                'key' => $key,
                'label' => 'MySQL / MariaDB (mysql)',
                'driver' => $driver,
                'database' => (string) ($cfg['database'] ?? ''),
                'available' => $driverInstalled && $connected,
                'driver_installed' => $driverInstalled,
                'is_default' => $key === $defaultConnection,
                'error' => $error,
            ];
        }

        return $results;
    }

    public function executeBackup(BackupArchive $archive): BackupArchive
    {
        $archive->update(['status' => BackupStatus::Processing]);
        $stagingDir = storage_path('app/private/backup-temp/' . $archive->uuid);
        $backupsDir = storage_path('app/private/backups');

        if (!is_dir($backupsDir) && !mkdir($backupsDir, 0750, true) && !is_dir($backupsDir)) {
            throw new RuntimeException('Failed to initialize backups directory.');
        }

        try {
            if (!is_dir($stagingDir) && !mkdir($stagingDir, 0750, true) && !is_dir($stagingDir)) {
                throw new RuntimeException('Failed to create staging directory.');
            }

            $metadata = [
                'tables' => [],
                'total_rows' => 0,
                'media_files' => 0,
                'media_bytes' => 0,
            ];

            $includeDb = in_array($archive->scope, [BackupScope::Full, BackupScope::DatabaseOnly], true);
            $includeMedia = in_array($archive->scope, [BackupScope::Full, BackupScope::MediaOnly], true);

            if ($includeDb) {
                $dbResult = $this->exporter->exportPortableNdjson(
                    $archive->source_connection ?: (string) config('database.default'),
                    $stagingDir
                );

                $metadata['tables'] = $dbResult['tables'];
                $metadata['total_rows'] = $dbResult['total_rows'];
            }

            if ($includeMedia) {
                $mediaResult = $this->mediaService->stageMediaFiles($stagingDir);
                $metadata['media_files'] = $mediaResult['file_count'];
                $metadata['media_bytes'] = $mediaResult['total_bytes'];
            }

            $destinationRelative = "backups/{$archive->filename}";
            $destinationPath = storage_path('app/private/' . $destinationRelative);
            $this->archivePackage->packDirectory($stagingDir, $destinationPath);

            if (!is_file($destinationPath) || (int) filesize($destinationPath) <= 0) {
                throw new RuntimeException('File arsip backup gagal dibuat atau berukuran 0 bytes.');
            }

            $size = (int) filesize($destinationPath);
            $checksum = hash_file('sha256', $destinationPath);

            $archive->update([
                'storage_path' => $destinationRelative,
                'file_size_bytes' => $size,
                'checksum_sha256' => $checksum,
                'status' => BackupStatus::Completed,
                'metadata' => $metadata,
                'completed_at' => now(),
                'error_message' => null,
            ]);

            return $archive->fresh();
        } catch (Throwable $e) {
            Log::error('Backup execution failed: ' . $e->getMessage(), ['archive_id' => $archive->id]);
            $archive->update([
                'status' => BackupStatus::Failed,
                'error_message' => Str::limit($e->getMessage(), 2000),
            ]);

            throw $e;
        } finally {
            $this->deleteDirectory($stagingDir);
        }
    }

    /**
     * Restore database and/or media from an archive file into the selected target connection.
     *
     * @return array{tables_restored: int, rows_restored: int, restored_files: int}
     */
    public function executeRestore(
        string $archiveAbsolutePath,
        string $targetConnection,
        bool $restoreDatabase,
        bool $restoreMedia,
        int $actorId = 0
    ): array {
        $stagingDir = storage_path('app/private/backup-temp/restore-' . Str::uuid());

        try {
            $this->archivePackage->unpackArchive($archiveAbsolutePath, $stagingDir);

            $hasManifest = is_file($stagingDir . DIRECTORY_SEPARATOR . 'manifest.json');
            $hasMediaDir = is_dir($stagingDir . DIRECTORY_SEPARATOR . 'storage');

            if ($restoreDatabase && !$hasManifest) {
                throw new RuntimeException('Arsip ini tidak berisi data database (manifest.json) untuk dipulihkan.');
            }

            if ($restoreMedia && !$restoreDatabase && !$hasMediaDir) {
                throw new RuntimeException('Arsip ini tidak berisi folder file/image (storage) untuk dipulihkan.');
            }

            $dbStats = ['tables_restored' => 0, 'rows_restored' => 0];
            if ($restoreDatabase && $hasManifest) {
                $dbStats = $this->importer->importFromStaging($stagingDir, $targetConnection);
            }

            $mediaStats = ['restored_files' => 0];
            if ($restoreMedia && $hasMediaDir) {
                $mediaStats = $this->mediaService->restoreMediaFiles($stagingDir);
            }

            Cache::flush();

            if ($restoreDatabase) {
                $this->invalidateAllStoredSessions($targetConnection);
            }

            return [
                'tables_restored' => $dbStats['tables_restored'],
                'rows_restored' => $dbStats['rows_restored'],
                'restored_files' => $mediaStats['restored_files'],
            ];
        } finally {
            $this->deleteDirectory($stagingDir);
        }
    }

    private function invalidateAllStoredSessions(string $connection): void
    {
        if (config('session.driver') !== 'database') {
            return;
        }

        $sessionTable = (string) config('session.table', 'sessions');
        $sessionConnection = config('session.connection') ?: $connection;

        if (Schema::connection($sessionConnection)->hasTable($sessionTable)) {
            DB::connection($sessionConnection)->table($sessionTable)->delete();
        }
    }

    public function buildArchiveFilename(BackupScope $scope): string
    {
        $timestamp = now()->format('Ymd_His');
        $prefix = match ($scope) {
            BackupScope::Full => 'opstoday_full',
            BackupScope::DatabaseOnly => 'opstoday_db',
            BackupScope::MediaOnly => 'opstoday_media',
        };

        $ext = $this->archivePackage->preferredArchiveExtension();

        return "{$prefix}_{$timestamp}.{$ext}";
    }

    public function deleteArchiveFile(BackupArchive $archive): void
    {
        if ($archive->storage_path && Storage::disk('local')->exists($archive->storage_path)) {
            Storage::disk('local')->delete($archive->storage_path);
        }
    }

    private function deleteDirectory(string $dir): void
    {
        if (!is_dir($dir)) {
            return;
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($dir, RecursiveDirectoryIterator::SKIP_DOTS),
            RecursiveIteratorIterator::CHILD_FIRST
        );

        foreach ($iterator as $item) {
            if ($item->isDir()) {
                @rmdir($item->getPathname());
            } else {
                @unlink($item->getPathname());
            }
        }

        @rmdir($dir);
    }
}
