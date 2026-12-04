<?php

namespace App\Repositories\Eloquent;

use App\Models\Sow;
use App\Models\User;
use App\Repositories\Contracts\SowRepositoryInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class SowRepository implements SowRepositoryInterface
{
    public function paginate(array $filters = [], int $perPage = 10): LengthAwarePaginator
    {
        return Sow::query()
            ->with(['picUser:id,name,employee_id,phone_number'])
            ->withCount(['originRotations', 'targetRotations'])
            ->when($filters['search'] ?? null, function (Builder $query, $search) {
                $query->where(function (Builder $q) use ($search) {
                    $q->where('code', 'like', "%{$search}%")
                        ->orWhere('title', 'like', "%{$search}%")
                        ->orWhere('department', 'like', "%{$search}%")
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
            $rows = Cache::store('redis')->get('sows.all');
            if (! is_array($rows)) {
                $rows = Sow::where('is_active', true)->orderBy('title')->get()->toArray();
                Cache::store('redis')->forever('sows.all', $rows);
            }
            return Sow::query()->hydrate($rows)->loadMissing('picUser:id,name,phone_number');
        } catch (\Exception $e) {
            return Sow::with('picUser:id,name,phone_number')->where('is_active', true)->orderBy('title')->get();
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

    public function findById(int $id): ?Sow
    {
        return Sow::find($id);
    }

    public function create(array $data): Sow
    {
        return Sow::create($data);
    }

    public function update(Sow $sow, array $data): Sow
    {
        $sow->update($data);
        return $sow;
    }

    public function delete(Sow $sow): bool
    {
        return $sow->delete();
    }
}
