<?php

namespace App\Http\Controllers\Admin;

use App\Enums\BackupFormat;
use App\Enums\BackupScope;
use App\Enums\BackupStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreBackupRequest;
use App\Http\Requests\Admin\StoreRestoreRequest;
use App\Http\Resources\Admin\BackupArchivePageResource;
use App\Jobs\RunBackupJob;
use App\Repositories\Contracts\BackupArchiveRepositoryInterface;
use App\Services\Backup\ArchivePackageService;
use App\Services\Backup\BackupManagerService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class BackupController extends Controller
{
    public function __construct(
        private readonly BackupArchiveRepositoryInterface $archives,
        private readonly BackupManagerService $backupManager,
        private readonly ArchivePackageService $archivePackage
    ) {}

    public function index(): Response
    {
        $paginated = $this->archives->getPaginatedArchives(15);

        return Inertia::render('admin/backups/index', [
            'archives' => BackupArchivePageResource::collection($paginated),
            'connections' => $this->backupManager->getAvailableConnections(),
            'archiveSupport' => [
                'zip' => $this->archivePackage->supportsZip(),
                'preferred_extension' => $this->archivePackage->preferredArchiveExtension(),
            ],
        ]);
    }

    public function store(StoreBackupRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $scope = BackupScope::from($validated['scope']);
        $format = BackupFormat::Portable;
        $sourceConnection = 'mysql';

        if ($scope !== BackupScope::MediaOnly) {
            $connectionInfo = collect($this->backupManager->getAvailableConnections())
                ->firstWhere('key', $sourceConnection);

            if (!$connectionInfo || !$connectionInfo['available']) {
                return back()->withErrors([
                    'scope' => $connectionInfo['error'] ?? 'Koneksi database MySQL tidak tersedia.',
                ]);
            }
        }

        $uuid = (string) Str::uuid();
        $filename = $this->backupManager->buildArchiveFilename($scope);

        $archive = $this->archives->createRecord([
            'uuid' => $uuid,
            'filename' => $filename,
            'scope' => $scope,
            'source_connection' => $scope === BackupScope::MediaOnly ? null : $sourceConnection,
            'source_driver' => $scope === BackupScope::MediaOnly
                ? null
                : (string) config("database.connections.{$sourceConnection}.driver", $sourceConnection),
            'format' => $format->value,
            'includes_media' => $scope !== BackupScope::DatabaseOnly,
            'status' => BackupStatus::Pending,
            'notes' => $validated['notes'] ?? null,
            'created_by' => $request->user()->id,
        ]);

        RunBackupJob::dispatch($archive);

        return back()->with('success', "Backup {$filename} dijadwalkan untuk diproses.");
    }

    public function download(int $id): BinaryFileResponse
    {
        $archive = $this->archives->findByIdOrFail($id);

        if ($archive->status !== BackupStatus::Completed || !$archive->storage_path) {
            abort(404, 'File backup belum siap atau tidak tersedia.');
        }

        if (!Storage::disk('local')->exists($archive->storage_path)) {
            abort(404, 'File arsip tidak ditemukan di storage server.');
        }

        if (!app()->runningInConsole() && ob_get_level() > 0 && ob_get_length() > 0) {
            ob_clean();
        }

        return response()->download(
            Storage::disk('local')->path($archive->storage_path),
            $archive->filename,
            [
                'Content-Type' => 'application/octet-stream',
                'X-Content-Type-Options' => 'nosniff',
            ]
        );
    }

    public function restore(StoreRestoreRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $targetConnection = $validated['target_connection'] ?? 'mysql';
        $restoreDatabase = (bool) $validated['restore_database'];
        $restoreMedia = (bool) $validated['restore_media'];

        if ($restoreDatabase) {
            $connectionInfo = collect($this->backupManager->getAvailableConnections())
                ->firstWhere('key', $targetConnection);

            if (!$connectionInfo || !$connectionInfo['available']) {
                return back()->withErrors([
                    'restore_database' => $connectionInfo['error'] ?? 'Koneksi database MySQL target tidak tersedia.',
                ]);
            }
        }

        $uploadedTempRelative = null;

        try {
            if ($request->hasFile('archive_file')) {
                $uploadedFile = $request->file('archive_file');
                $origLower = strtolower($uploadedFile->getClientOriginalName());
                $ext = str_ends_with($origLower, '.tgz') ? 'tgz' : 'tar.gz';

                $uploadedTempRelative = $uploadedFile->storeAs(
                    'backup-temp',
                    'upload-' . Str::uuid() . '.' . $ext,
                    'local'
                );

                $archivePath = storage_path('app/private/' . $uploadedTempRelative);
            } else {
                $archive = $this->archives->findByIdOrFail((int) $validated['backup_id']);
                if ($archive->status !== BackupStatus::Completed || !$archive->storage_path) {
                    return back()->withErrors([
                        'backup_id' => 'Arsip backup belum selesai atau tidak valid.',
                    ]);
                }

                $archivePath = storage_path('app/private/' . $archive->storage_path);
            }

            $result = $this->backupManager->executeRestore(
                $archivePath,
                $targetConnection,
                $restoreDatabase,
                $restoreMedia,
                $request->user()->id
            );

            $summary = sprintf(
                'Restore selesai (%d tabel, %d baris data, %d file media).',
                $result['tables_restored'],
                $result['rows_restored'],
                $result['restored_files']
            );

            if ($restoreDatabase) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect('/login')->with('status', $summary . ' Silakan login kembali.');
            }

            return back()->with('success', $summary);
        } catch (Throwable $e) {
            return back()->withErrors([
                'backup_id' => 'Proses restore gagal: ' . $e->getMessage(),
            ]);
        } finally {
            if ($uploadedTempRelative && Storage::disk('local')->exists($uploadedTempRelative)) {
                Storage::disk('local')->delete($uploadedTempRelative);
            }
        }
    }

    public function destroy(int $id): RedirectResponse
    {
        $archive = $this->archives->findByIdOrFail($id);
        $this->backupManager->deleteArchiveFile($archive);
        $this->archives->deleteRecord($archive);

        return back()->with('success', 'Arsip backup berhasil dihapus.');
    }
}
