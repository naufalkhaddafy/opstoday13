<?php

namespace App\Repositories\Contracts;

use App\Models\Sow;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface SowRepositoryInterface
{
    /**
     * @param array<string, mixed> $filters
     */
    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator;

    /**
     * @return Collection<int, Sow>
     */
    public function all(): Collection;

    /**
     * @return Collection<int, \App\Models\User>
     */
    public function getPicCandidates(): Collection;

    public function findById(int $id): ?Sow;

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): Sow;

    /**
     * @param array<string, mixed> $data
     */
    public function update(Sow $sow, array $data): Sow;

    public function delete(Sow $sow): bool;
}
