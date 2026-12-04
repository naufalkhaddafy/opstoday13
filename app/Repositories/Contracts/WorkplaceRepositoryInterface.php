<?php

namespace App\Repositories\Contracts;

use App\Models\Workplace;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

interface WorkplaceRepositoryInterface
{
    /**
     * @param array<string, mixed> $filters
     */
    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator;

    /**
     * @return Collection<int, Workplace>
     */
    public function all(): Collection;

    /**
     * @return Collection<int, \App\Models\User>
     */
    public function getPicCandidates(): Collection;

    public function findById(int $id): ?Workplace;

    /**
     * @param array<string, mixed> $data
     */
    public function create(array $data): Workplace;

    /**
     * @param array<string, mixed> $data
     */
    public function update(Workplace $workplace, array $data): Workplace;

    public function delete(Workplace $workplace): bool;
}
