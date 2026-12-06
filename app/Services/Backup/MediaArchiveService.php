<?php

namespace App\Services\Backup;

use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use SplFileInfo;

class MediaArchiveService
{
    /**
     * Directory names under storage/app/private excluded from backups to avoid recursion.
     *
     * @var list<string>
     */
    private const EXCLUDED_PRIVATE_DIRS = [
        'backups',
        'backup-temp',
    ];

    /**
     * Copy storage/app/public and storage/app/private assets into stagingDir/storage.
     *
     * @return array{file_count: int, total_bytes: int}
     */
    public function stageMediaFiles(string $stagingDir): array
    {
        $publicRoot = storage_path('app/public');
        $privateRoot = storage_path('app/private');
        $storageStage = $stagingDir . DIRECTORY_SEPARATOR . 'storage';

        if (!is_dir($storageStage) && !mkdir($storageStage, 0750, true) && !is_dir($storageStage)) {
            throw new RuntimeException('Failed to create media staging directory.');
        }

        $stats = ['file_count' => 0, 'total_bytes' => 0];

        $this->copyTree($publicRoot, $storageStage . DIRECTORY_SEPARATOR . 'public', [], $stats);
        $this->copyTree($privateRoot, $storageStage . DIRECTORY_SEPARATOR . 'private', self::EXCLUDED_PRIVATE_DIRS, $stats);

        $manifest = [
            'exported_at' => now()->toIso8601String(),
            'file_count' => $stats['file_count'],
            'total_bytes' => $stats['total_bytes'],
        ];

        file_put_contents(
            $storageStage . DIRECTORY_SEPARATOR . 'media-manifest.json',
            json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
        );

        return $stats;
    }

    /**
     * Restore staged storage/public and storage/private files back into storage/app.
     *
     * @return array{restored_files: int}
     */
    public function restoreMediaFiles(string $stagingDir): array
    {
        $stagedPublic = $stagingDir . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'public';
        $stagedPrivate = $stagingDir . DIRECTORY_SEPARATOR . 'storage' . DIRECTORY_SEPARATOR . 'private';

        $stats = ['file_count' => 0, 'total_bytes' => 0];

        if (is_dir($stagedPublic)) {
            $this->copyTree($stagedPublic, storage_path('app/public'), [], $stats);
        }

        if (is_dir($stagedPrivate)) {
            $this->copyTree($stagedPrivate, storage_path('app/private'), self::EXCLUDED_PRIVATE_DIRS, $stats);
        }

        return ['restored_files' => $stats['file_count']];
    }

    /**
     * @param  list<string>  $excludedTopDirs
     * @param  array{file_count: int, total_bytes: int}  $stats
     */
    private function copyTree(string $sourceRoot, string $targetRoot, array $excludedTopDirs, array &$stats): void
    {
        if (!is_dir($sourceRoot)) {
            return;
        }

        $sourceReal = realpath($sourceRoot);
        if ($sourceReal === false) {
            return;
        }

        if (!is_dir($targetRoot) && !mkdir($targetRoot, 0750, true) && !is_dir($targetRoot)) {
            throw new RuntimeException("Failed to create target media directory: {$targetRoot}");
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($sourceReal, RecursiveDirectoryIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST
        );

        foreach ($iterator as $item) {
            /** @var SplFileInfo $item */
            $fullPath = $item->getPathname();
            $relative = ltrim(str_replace('\\', '/', substr($fullPath, strlen($sourceReal))), '/');
            if ($relative === '') {
                continue;
            }

            $topSegment = explode('/', $relative)[0];
            if (in_array($topSegment, $excludedTopDirs, true) || basename($relative) === '.gitignore') {
                continue;
            }

            $destPath = $targetRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relative);

            if ($item->isDir()) {
                if (!is_dir($destPath)) {
                    mkdir($destPath, 0750, true);
                }
            } elseif ($item->isFile()) {
                $parent = dirname($destPath);
                if (!is_dir($parent)) {
                    mkdir($parent, 0750, true);
                }
                if (!copy($fullPath, $destPath)) {
                    throw new RuntimeException("Failed to copy media file: {$relative}");
                }
                $stats['file_count']++;
                $stats['total_bytes'] += (int) ($item->getSize() ?: 0);
            }
        }
    }
}
