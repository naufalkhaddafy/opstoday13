<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreSowRequest;
use App\Http\Requests\Admin\UpdateSowRequest;
use App\Http\Resources\Admin\SowFormResource;
use App\Http\Resources\Admin\SowPageResource;
use App\Models\Sow;
use App\Repositories\Contracts\SowRepositoryInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SowController extends Controller
{
    public function __construct(
        private readonly SowRepositoryInterface $sows,
    ) {}

    /**
     * Tampilkan daftar master data SOW.
     */
    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'is_active']);

        $paginator = $this->sows->paginate($filters);

        return Inertia::render(
            'admin/sows/index',
            SowPageResource::make([
                'sows' => $paginator,
                'filters' => $filters,
            ])->resolve(),
        );
    }

    /**
     * Tampilkan form pembuatan SOW baru.
     */
    public function create(): Response
    {
        return Inertia::render(
            'admin/sows/create',
            SowFormResource::make([
                'picUsers' => $this->sows->getPicCandidates(),
            ])->resolve(),
        );
    }

    /**
     * Simpan SOW baru ke database.
     */
    public function store(StoreSowRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $validated['code'] = strtoupper(trim($validated['code']));

        $this->sows->create($validated);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data SOW berhasil ditambahkan.']);

        return to_route('admin.sows.index');
    }

    /**
     * Tampilkan form edit SOW.
     */
    public function edit(Sow $sow): Response
    {
        return Inertia::render(
            'admin/sows/edit',
            SowFormResource::make([
                'sow' => $sow,
                'picUsers' => $this->sows->getPicCandidates(),
            ])->resolve(),
        );
    }

    /**
     * Perbarui data SOW.
     */
    public function update(UpdateSowRequest $request, Sow $sow): RedirectResponse
    {
        $validated = $request->validated();
        $validated['code'] = strtoupper(trim($validated['code']));

        $this->sows->update($sow, $validated);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data SOW berhasil diperbarui.']);

        return to_route('admin.sows.index');
    }

    /**
     * Hapus data SOW jika belum terikat riwayat rotasi.
     */
    public function destroy(Sow $sow): RedirectResponse
    {
        $usedCount = $sow->originRotations()->count() + $sow->targetRotations()->count();
        if ($usedCount > 0) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tidak dapat menghapus: SOW ini masih terikat dengan ' . $usedCount . ' data rotasi kerja.',
            ]);
            return back();
        }

        $this->sows->delete($sow);

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Data SOW berhasil dihapus.']);

        return to_route('admin.sows.index');
    }
}
