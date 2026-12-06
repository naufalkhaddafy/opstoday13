<?php

namespace App\Services\Backup;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use RuntimeException;
use Throwable;

class PortableDatabaseImporter
{
    public function __construct(
        private readonly SchemaOrderingService $schemaOrdering
    ) {}

    /**
     * Validate manifest checksums and restore database data from staging directory into target connection.
     *
     * @return array{tables_restored: int, rows_restored: int}
     */
    public function importFromStaging(string $stagingDir, string $targetConnection): array
    {
        $manifestPath = $stagingDir . DIRECTORY_SEPARATOR . 'manifest.json';
        if (!is_file($manifestPath)) {
            throw new RuntimeException('Arsip backup tidak memiliki file manifest.json yang valid.');
        }

        $manifest = json_decode((string) file_get_contents($manifestPath), true);
        if (!is_array($manifest) || empty($manifest['tables']) || !is_array($manifest['tables'])) {
            throw new RuntimeException('Struktur manifest.json tidak valid.');
        }

        $verifiedEntries = [];
        foreach ($manifest['tables'] as $entry) {
            if (!is_array($entry) || empty($entry['name']) || empty($entry['file'])) {
                continue;
            }

            $tableName = (string) $entry['name'];
            if (in_array($tableName, SchemaOrderingService::EXCLUDED_TABLES, true)) {
                continue;
            }

            $relativeFile = str_replace(['/', '\\'], DIRECTORY_SEPARATOR, ltrim((string) $entry['file'], '/\\'));
            $fullFile = $stagingDir . DIRECTORY_SEPARATOR . $relativeFile;

            if (!is_file($fullFile)) {
                throw new RuntimeException("File data tabel {$tableName} tidak ditemukan di arsip.");
            }

            if (!empty($entry['sha256'])) {
                $actualHash = hash_file('sha256', $fullFile);
                if (!hash_equals((string) $entry['sha256'], $actualHash)) {
                    throw new RuntimeException("Checksum SHA-256 tidak cocok untuk tabel {$tableName}. Arsip mungkin rusak atau dimodifikasi.");
                }
            }

            $verifiedEntries[$tableName] = $fullFile;
        }

        $this->ensureTargetSchemaMigrated($targetConnection);

        $driver = (string) config("database.connections.{$targetConnection}.driver", $targetConnection);
        $targetTablesOrdered = $this->schemaOrdering->getOrderedTables($targetConnection);
        $conn = DB::connection($targetConnection);

        $tablesRestored = 0;
        $rowsRestored = 0;

        $this->setForeignKeyChecks($conn, $driver, false);

        try {
            $this->truncateTargetTables($conn, $driver, array_reverse($targetTablesOrdered));

            foreach ($targetTablesOrdered as $tableName) {
                if (!isset($verifiedEntries[$tableName])) {
                    continue;
                }

                $targetColumns = $this->schemaOrdering->getColumnMetadata($targetConnection, $tableName);
                if (empty($targetColumns)) {
                    continue;
                }

                $handle = fopen($verifiedEntries[$tableName], 'rb');
                if ($handle === false) {
                    throw new RuntimeException("Gagal membaca file data tabel {$tableName}.");
                }

                $batch = [];
                try {
                    while (($line = fgets($handle)) !== false) {
                        $trimmed = trim($line);
                        if ($trimmed === '') {
                            continue;
                        }

                        $row = json_decode($trimmed, true);
                        if (!is_array($row)) {
                            throw new RuntimeException("Baris data corrupt pada tabel {$tableName}.");
                        }

                        $casted = $this->castRowForTarget($row, $targetColumns, $driver);
                        if (!empty($casted)) {
                            $batch[] = $casted;
                        }

                        if (count($batch) >= 300) {
                            $conn->table($tableName)->insert($batch);
                            $rowsRestored += count($batch);
                            $batch = [];
                        }
                    }

                    if (!empty($batch)) {
                        $conn->table($tableName)->insert($batch);
                        $rowsRestored += count($batch);
                    }
                } finally {
                    fclose($handle);
                }

                $tablesRestored++;
            }
        } finally {
            $this->setForeignKeyChecks($conn, $driver, true);
        }

        return [
            'tables_restored' => $tablesRestored,
            'rows_restored' => $rowsRestored,
        ];
    }

    private function ensureTargetSchemaMigrated(string $targetConnection): void
    {
        if (!Schema::connection($targetConnection)->hasTable('migrations')) {
            Artisan::call('migrate', [
                '--database' => $targetConnection,
                '--force' => true,
            ]);

            return;
        }

        Artisan::call('migrate', [
            '--database' => $targetConnection,
            '--force' => true,
        ]);
    }

    /**
     * @param  \Illuminate\Database\ConnectionInterface  $conn
     */
    private function setForeignKeyChecks($conn, string $driver, bool $enabled): void
    {
        try {
            if (in_array($driver, ['mysql', 'mariadb'], true)) {
                $conn->statement($enabled ? 'SET FOREIGN_KEY_CHECKS=1' : 'SET FOREIGN_KEY_CHECKS=0');
            } elseif ($driver === 'sqlite') {
                $conn->statement($enabled ? 'PRAGMA foreign_keys = ON' : 'PRAGMA foreign_keys = OFF');
            }
        } catch (Throwable) {
            // Parent-first topological table ordering still applies as fallback.
        }
    }

    /**
     * @param  \Illuminate\Database\ConnectionInterface  $conn
     * @param  list<string>  $reverseTables
     */
    private function truncateTargetTables($conn, string $driver, array $reverseTables): void
    {
        if (empty($reverseTables)) {
            return;
        }

        foreach ($reverseTables as $table) {
            if ($driver === 'sqlite') {
                $conn->table($table)->delete();
            } else {
                $conn->table($table)->truncate();
            }
        }
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  array<string, array{type_name: string, type: string, auto_increment: bool}>  $targetColumns
     * @return array<string, mixed>
     */
    private function castRowForTarget(array $row, array $targetColumns, string $driver): array
    {
        $filtered = [];

        foreach ($targetColumns as $col => $meta) {
            if (!array_key_exists($col, $row)) {
                continue;
            }

            $value = $row[$col];
            if ($value === null) {
                $filtered[$col] = null;

                continue;
            }

            $isBool = $meta['type'] === 'tinyint(1)' || in_array($meta['type_name'], ['bool', 'boolean'], true);
            if ($isBool) {
                $truthy = in_array($value, [1, '1', true, 'true', 't'], true);
                $filtered[$col] = $truthy ? 1 : 0;

                continue;
            }

            if (in_array($meta['type_name'], ['json', 'jsonb'], true) && (is_array($value) || is_object($value))) {
                $filtered[$col] = json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

                continue;
            }

            $filtered[$col] = $value;
        }

        return $filtered;
    }
}
