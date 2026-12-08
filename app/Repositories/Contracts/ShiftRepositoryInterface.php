<?php

namespace App\Repositories\Contracts;

use App\Models\Shift;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;

interface ShiftRepositoryInterface
{
    public function paginate(array $filters = []): LengthAwarePaginator;

    /**
     * @return Collection<int, Shift>
     */
    public function all(): Collection;

    public function find(int $id): Shift;

    public function create(array $data): Shift;

    public function update(Shift $shift, array $data): Shift;

    public function delete(Shift $shift): void;
}
