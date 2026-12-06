<?php

namespace App\Services\Backup;

use App\Enums\BackupFormat;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PortableDatabaseExporter
{
    public function __construct(
        private readonly SchemaOrderingService $schemaOrdering
    ) {}

    /**
     * Export all application tables into portable NDJSON files + manifest.json.
     *
     * @return array{tables: array<string, int>, total_rows: int, manifest_path: string}
     */
    public function exportPortableNdjson(string $connection, string $stagingDir): array
    {
        $dbDir = $stagingDir . DIRECTORY_SEPARATOR . 'database';
        if (!is_dir($dbDir) && !mkdir($dbDir, 0750, true) && !is_dir($dbDir)) {
            throw new RuntimeException('Failed to create database backup staging directory.');
        }

        $tables = $this->schemaOrdering->getOrderedTables($connection);
        $driver = (string) config("database.connections.{$connection}.driver", $connection);
        $manifestTables = [];
        $tableCounts = [];
        $totalRows = 0;

        foreach ($tables as $table) {
            $relativeFile = "database/{$table}.ndjson";
            $filePath = $dbDir . DIRECTORY_SEPARATOR . "{$table}.ndjson";
            $handle = fopen($filePath, 'wb');
            if ($handle === false) {
                throw new RuntimeException("Failed to open export file for table {$table}.");
            }

            $columns = $this->schemaOrdering->getColumnMetadata($connection, $table);
            $rowCount = 0;

            try {
                foreach (DB::connection($connection)->table($table)->cursor() as $row) {
                    $normalized = $this->normalizeRow((array) $row, $columns);
                    $encoded = json_encode($normalized, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                    if ($encoded === false) {
                        throw new RuntimeException("Failed to JSON-encode row in table {$table}.");
                    }

                    fwrite($handle, $encoded . "\n");
                    $rowCount++;
                }
            } finally {
                fclose($handle);
            }

            $manifestTables[] = [
                'name' => $table,
                'file' => $relativeFile,
                'rows' => $rowCount,
                'sha256' => hash_file('sha256', $filePath),
                'columns' => $columns,
            ];

            $tableCounts[$table] = $rowCount;
            $totalRows += $rowCount;
        }

        $manifest = [
            'version' => '1.0',
            'app_name' => config('app.name', 'OpsToday'),
            'exported_at' => now()->toIso8601String(),
            'source_connection' => $connection,
            'source_driver' => $driver,
            'format' => BackupFormat::Portable->value,
            'total_rows' => $totalRows,
            'tables' => $manifestTables,
        ];

        $manifestPath = $stagingDir . DIRECTORY_SEPARATOR . 'manifest.json';
        file_put_contents(
            $manifestPath,
            json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );

        return [
            'tables' => $tableCounts,
            'total_rows' => $totalRows,
            'manifest_path' => $manifestPath,
        ];
    }

    /**
     * @param  array<string, mixed>  $row
     * @param  array<string, array{type_name: string, type: string, auto_increment: bool}>  $columns
     * @return array<string, mixed>
     */
    private function normalizeRow(array $row, array $columns): array
    {
        foreach ($row as $col => $value) {
            if ($value === null) {
                continue;
            }

            $meta = $columns[$col] ?? ['type_name' => '', 'type' => '', 'auto_increment' => false];
            if ($this->isBooleanColumn($meta)) {
                $row[$col] = in_array($value, [1, '1', true, 'true', 't'], true);
            }
        }

        return $row;
    }

    /**
     * @param  array{type_name: string, type: string, auto_increment: bool}  $meta
     */
    private function isBooleanColumn(array $meta): bool
    {
        return $meta['type'] === 'tinyint(1)'
            || in_array($meta['type_name'], ['bool', 'boolean'], true);
    }
}
