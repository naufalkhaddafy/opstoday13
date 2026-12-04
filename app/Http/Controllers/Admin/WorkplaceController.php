<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreWorkplaceRequest;
use App\Http\Requests\Admin\UpdateWorkplaceRequest;
use App\Http\Resources\Admin\WorkplaceFormResource;
use App\Http\Resources\Admin\WorkplacePageResource;
use App\Models\Workplace;
use App\Repositories\Contracts\WorkplaceRepositoryInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WorkplaceController extends Controller
{
    public function __construct(
        private readonly WorkplaceRepositoryInterface $workplaces,
    ) {}

    /**
     * Tampilkan daftar master data Lokasi Kerja / Workplace.
     */
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'is_active']);

        $paginator = $this->workplaces->paginate($filters);

        return Inertia::render(
            'admin/workplaces/index',
            WorkplacePageResource::make([
                'workplaces' => $paginator,
                'filters' => $filters,
            ])->resolve(),
        );
    }

    /**
     * Tampilkan form pembuatan Lokasi Kerja baru.
     */
    public function create(): Response
    {
        return Inertia::render(
            'admin/workplaces/create',
            WorkplaceFormResource::make([
                'picUsers' => $this->workplaces->getPicCandidates(),
            ])->resolve(),
        );
    }

    /**
     * Simpan Lokasi Kerja baru ke database.
     */
    public function store(StoreWorkplaceRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $validated['code'] = strtoupper(trim($validated['code']));

        $this->workplaces->create($validated);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Lokasi kerja berhasil ditambahkan.']);

        return to_route('admin.workplaces.index');
    }

    /**
     * Tampilkan form edit Lokasi Kerja.
     */
    public function edit(Workplace $workplace): Response
    {
        return Inertia::render(
            'admin/workplaces/edit',
            WorkplaceFormResource::make([
                'workplace' => $workplace,
                'picUsers' => $this->workplaces->getPicCandidates(),
            ])->resolve(),
        );
    }

    /**
     * Perbarui data Lokasi Kerja.
     */
    public function update(UpdateWorkplaceRequest $request, Workplace $workplace): RedirectResponse
    {
        $validated = $request->validated();
        $validated['code'] = strtoupper(trim($validated['code']));

        $this->workplaces->update($workplace, $validated);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Lokasi kerja berhasil diperbarui.']);

        return to_route('admin.workplaces.index');
    }

    /**
     * Hapus data Lokasi Kerja jika belum terikat riwayat rotasi.
     */
    public function destroy(Workplace $workplace): RedirectResponse
    {
        $usedCount = $workplace->originRotations()->count() + $workplace->targetRotations()->count();
        if ($usedCount > 0) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tidak dapat menghapus: Lokasi kerja ini masih terikat dengan ' . $usedCount . ' data rotasi kerja.',
            ]);
            return back();
        }

        $this->workplaces->delete($workplace);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Lokasi kerja berhasil dihapus.']);

        return to_route('admin.workplaces.index');
    }
}
