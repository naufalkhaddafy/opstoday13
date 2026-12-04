<?php

namespace App\Repositories\Eloquent;

use App\Models\User;
use App\Models\Workplace;
use App\Repositories\Contracts\WorkplaceRepositoryInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class WorkplaceRepository implements WorkplaceRepositoryInterface
{
    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        return Workplace::query()
            ->with(['picUser:id,name,employee_id,phone_number'])
            ->withCount(['originRotations', 'targetRotations'])
            ->when($filters['search'] ?? null, function (Builder $query, $search) {
                $query->where(function (Builder $q) use ($search) {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhere('region_or_site', 'like', "%{$search}%")
                        ->orWhereHas('picUser', fn (Builder $u) => $u->where('name', 'like', "%{$search}%"));
                });
            })
            ->when(isset($filters['is_active']) && $filters['is_active'] !== '', function (Builder $query) use ($filters) {
                $query->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
            })
            ->latest('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    public function all(): Collection
    {
        try {
            $rows = Cache::store('redis')->get('workplaces.all');
            if (! is_array($rows)) {
                $rows = Workplace::where('is_active', true)->orderBy('name')->get()->toArray();
                Cache::store('redis')->forever('workplaces.all', $rows);
            }
            return Workplace::query()->hydrate($rows)->loadMissing('picUser:id,name,phone_number');
        } catch (\Exception $e) {
            return Workplace::with('picUser:id,name,phone_number')->where('is_active', true)->orderBy('name')->get();
        }
    }

    public function getPicCandidates(): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->select(['id', 'name', 'employee_id', 'phone_number'])
            ->orderBy('name')
            ->get();
    }

    public function findById(int $id): ?Workplace
    {
        return Workplace::find($id);
    }

    public function create(array $data): Workplace
    {
        return Workplace::create($data);
    }

    public function update(Workplace $workplace, array $data): Workplace
    {
        $workplace->update($data);
        return $workplace;
    }

    public function delete(Workplace $workplace): bool
    {
        return $workplace->delete();
    }
}
