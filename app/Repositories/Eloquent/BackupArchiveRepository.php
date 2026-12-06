<?php

namespace App\Repositories\Eloquent;

use App\Models\BackupArchive;
use App\Repositories\Contracts\BackupArchiveRepositoryInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class BackupArchiveRepository implements BackupArchiveRepositoryInterface
{
    public function getPaginatedArchives(int $perPage = 15): LengthAwarePaginator
    {
        return BackupArchive::query()
            ->with(['creator:id,name'])
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function findByIdOrFail(int $id): BackupArchive
    {
        return BackupArchive::query()
            ->with(['creator:id,name'])
            ->findOrFail($id);
    }

    public function createRecord(array $attributes): BackupArchive
    {
        return BackupArchive::create($attributes);
    }

    public function deleteRecord(BackupArchive $archive): void
    {
        $archive->delete();
    }
}
