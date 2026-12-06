<?php

namespace App\Repositories\Contracts;

use App\Models\BackupArchive;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

interface BackupArchiveRepositoryInterface
{
    public function getPaginatedArchives(int $perPage = 15): LengthAwarePaginator;

    public function findByIdOrFail(int $id): BackupArchive;

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function createRecord(array $attributes): BackupArchive;

    public function deleteRecord(BackupArchive $archive): void;
}
