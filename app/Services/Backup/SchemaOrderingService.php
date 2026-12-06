<?php

namespace App\Services\Backup;

use Illuminate\Support\Facades\Schema;

class SchemaOrderingService
{
    /**
     * Ephemeral or self-tracking tables excluded from portable backup/restore data payloads.
     *
     * @var list<string>
     */
    public const EXCLUDED_TABLES = [
        'migrations',
        'sessions',
        'cache',
        'cache_locks',
        'jobs',
        'job_batches',
        'failed_jobs',
        'backup_archives',
    ];

    /**
     * Return application tables sorted in parent-before-child order based on foreign keys.
     *
     * @return list<string>
     */
    public function getOrderedTables(string $connection): array
    {
        $schema = Schema::connection($connection);
        $rawTables = $schema->getTables();

        $tables = [];
        foreach ($rawTables as $tableInfo) {
            $name = is_array($tableInfo) ? ($tableInfo['name'] ?? '') : '';
            if ($name === '' || in_array($name, self::EXCLUDED_TABLES, true)) {
                continue;
            }
            $tables[] = $name;
        }

        sort($tables);
        $tableSet = array_flip($tables);

        $dependencies = [];
        foreach ($tables as $table) {
            $deps = [];
            foreach ($schema->getForeignKeys($table) as $fk) {
                $foreignTable = $fk['foreign_table'] ?? null;
                if (
                    is_string($foreignTable)
                    && $foreignTable !== $table
                    && isset($tableSet[$foreignTable])
                ) {
                    $deps[] = $foreignTable;
                }
            }
            $dependencies[$table] = array_values(array_unique($deps));
        }

        $ordered = [];
        $visited = [];

        $visit = function (string $table) use (&$visit, &$ordered, &$visited, $dependencies): void {
            if (($visited[$table] ?? 0) === 2) {
                return;
            }
            if (($visited[$table] ?? 0) === 1) {
                return;
            }

            $visited[$table] = 1;
            foreach ($dependencies[$table] ?? [] as $dep) {
                $visit($dep);
            }
            $visited[$table] = 2;
            $ordered[] = $table;
        };

        foreach ($tables as $table) {
            $visit($table);
        }

        return $ordered;
    }

    /**
     * Map column names to normalized Schema Builder type metadata.
     *
     * @return array<string, array{type_name: string, type: string, auto_increment: bool}>
     */
    public function getColumnMetadata(string $connection, string $table): array
    {
        $columns = Schema::connection($connection)->getColumns($table);
        $map = [];

        foreach ($columns as $col) {
            $name = $col['name'] ?? null;
            if (!is_string($name) || $name === '') {
                continue;
            }

            $map[$name] = [
                'type_name' => strtolower((string) ($col['type_name'] ?? '')),
                'type' => strtolower((string) ($col['type'] ?? '')),
                'auto_increment' => (bool) ($col['auto_increment'] ?? false),
            ];
        }

        return $map;
    }
}
