import { useForm } from '@inertiajs/react';
import { AlertTriangle, Database, Images, Loader2, RotateCcw } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { BackupArchiveItem, BackupConnectionOption } from '@/types/backup';

interface BackupRestoreDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedArchive: BackupArchiveItem | null;
    connections: BackupConnectionOption[];
}

export function BackupRestoreDialog({
    open,
    onOpenChange,
    selectedArchive,
    connections,
}: BackupRestoreDialogProps) {
    const mysqlConn = connections.find((c) => c.key === 'mysql') ?? connections[0];

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
        backup_id: string;
        archive_file: File | null;
        target_connection: string;
        restore_database: boolean;
        restore_media: boolean;
        confirmation: string;
        current_password: string;
    }>({
        backup_id: selectedArchive ? String(selectedArchive.id) : '',
        archive_file: null,
        target_connection: 'mysql',
        restore_database: selectedArchive ? selectedArchive.scope !== 'media_only' : true,
        restore_media: selectedArchive ? selectedArchive.scope !== 'database_only' : false,
        confirmation: '',
        current_password: '',
    });

    const handleClose = (nextOpen: boolean) => {
        if (processing) {
            return;
        }

        if (!nextOpen) {
            clearErrors();
            reset();
        }

        onOpenChange(nextOpen);
    };

    const handleFileChange = (file: File | null) => {
        const lower = file?.name.toLowerCase() ?? '';

        if (lower.includes('media')) {
            setData((prev) => ({
                ...prev,
                archive_file: file,
                restore_database: false,
                restore_media: true,
            }));

            return;
        }

        if (lower.includes('_db_')) {
            setData((prev) => ({
                ...prev,
                archive_file: file,
                restore_database: true,
                restore_media: false,
            }));

            return;
        }

        setData('archive_file', file);
    };

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post('/admin/backups/restore', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onOpenChange(false);
            },
        });
    };

    const dbUnavailable = data.restore_database && !mysqlConn?.available;
    const isLegacyFullArchive = selectedArchive?.scope === 'full';

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-rose-700 dark:text-rose-400">
                            <RotateCcw className="h-5 w-5" />
                            {selectedArchive ? 'Restore dari Arsip Server' : 'Upload & Restore Arsip'}
                        </DialogTitle>
                        <DialogDescription>
                            {selectedArchive
                                ? `Pulihkan data dari arsip ${selectedArchive.filename}.`
                                : 'Unggah file arsip backup (.tar.gz / .tgz) untuk memulihkan Database MySQL atau File & Image Storage.'}
                        </DialogDescription>
                    </DialogHeader>

                    {data.restore_database ? (
                        <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <p>
                                Restore database akan menimpa data pada MySQL aktif dan otomatis mengeluarkan seluruh session login setelah selesai. Pastikan cadangan terbaru sudah siap sebelum melanjutkan.
                            </p>
                        </div>
                    ) : (
                        <div className="flex items-start gap-2 rounded-md border border-emerald-600/30 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                            <Images className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                            <p>
                                Restore ini akan menyalin ulang seluruh file gambar &amp; media ke folder storage server tanpa mengubah data database.
                            </p>
                        </div>
                    )}

                    {!selectedArchive && (
                        <div className="space-y-2">
                            <Label htmlFor="restore-archive-file">File Arsip Backup (.tar.gz / .tgz)</Label>
                            <Input
                                id="restore-archive-file"
                                type="file"
                                accept=".tar.gz,.tgz"
                                onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                            />
                            <InputError message={errors.archive_file} />
                        </div>
                    )}

                    <InputError message={errors.backup_id} />

                    {!selectedArchive && (
                        <div className="space-y-2">
                            <Label>Jenis Arsip yang Dipulihkan</Label>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Jenis Restore">
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={data.restore_database && !data.restore_media}
                                    onClick={() =>
                                        setData((prev) => ({
                                            ...prev,
                                            restore_database: true,
                                            restore_media: false,
                                        }))
                                    }
                                    className={cn(
                                        'flex items-center gap-2 rounded-lg border p-3 text-left text-sm font-medium transition-colors',
                                        data.restore_database && !data.restore_media
                                            ? 'border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600'
                                            : 'hover:bg-muted/50'
                                    )}
                                >
                                    <Database className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                    Database (MySQL)
                                </button>

                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={!data.restore_database && data.restore_media}
                                    onClick={() =>
                                        setData((prev) => ({
                                            ...prev,
                                            restore_database: false,
                                            restore_media: true,
                                        }))
                                    }
                                    className={cn(
                                        'flex items-center gap-2 rounded-lg border p-3 text-left text-sm font-medium transition-colors',
                                        !data.restore_database && data.restore_media
                                            ? 'border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600'
                                            : 'hover:bg-muted/50'
                                    )}
                                >
                                    <Images className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                    File &amp; Image
                                </button>
                            </div>
                            <InputError message={errors.restore_database} />
                        </div>
                    )}

                    {selectedArchive && !isLegacyFullArchive && (
                        <div className="flex items-center gap-2.5 rounded-md border bg-muted/30 px-3 py-2.5 text-sm">
                            {selectedArchive.scope === 'database_only' ? (
                                <>
                                    <Database className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                    <span>
                                        Target pemulihan: <strong>Database (MySQL)</strong>
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Images className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                    <span>
                                        Target pemulihan: <strong>File &amp; Image Storage</strong>
                                    </span>
                                </>
                            )}
                        </div>
                    )}

                    {isLegacyFullArchive && (
                        <div className="space-y-3 rounded-md border bg-muted/20 p-3.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Komponen yang Dipulihkan (Arsip Gabungan)
                            </p>

                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="restore-db-check"
                                    checked={data.restore_database}
                                    onCheckedChange={(checked) => setData('restore_database', Boolean(checked))}
                                />
                                <label htmlFor="restore-db-check" className="cursor-pointer text-sm">
                                    Pulihkan Database (MySQL)
                                </label>
                            </div>

                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="restore-media-check"
                                    checked={data.restore_media}
                                    onCheckedChange={(checked) => setData('restore_media', Boolean(checked))}
                                />
                                <label htmlFor="restore-media-check" className="cursor-pointer text-sm">
                                    Pulihkan File &amp; Image Storage
                                </label>
                            </div>

                            <InputError message={errors.restore_database} />
                        </div>
                    )}

                    {dbUnavailable && (
                        <p className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-400">
                            {mysqlConn?.error || 'Koneksi database MySQL tidak siap.'}
                        </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="restore-confirmation">
                                Ketik <span className="font-mono font-bold">RESTORE</span>
                            </Label>
                            <Input
                                id="restore-confirmation"
                                value={data.confirmation}
                                onChange={(e) => setData('confirmation', e.target.value)}
                                placeholder="RESTORE"
                                autoComplete="off"
                            />
                            <InputError message={errors.confirmation} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="restore-password">Password Super Admin</Label>
                            <Input
                                id="restore-password"
                                type="password"
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                placeholder="Masukkan password Anda..."
                                autoComplete="current-password"
                            />
                            <InputError message={errors.current_password} />
                        </div>
                    </div>

                    <DialogFooter className="gap-3 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleClose(false)}
                            disabled={processing}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="destructive"
                            disabled={
                                processing ||
                                (!selectedArchive && !data.archive_file) ||
                                data.confirmation !== 'RESTORE' ||
                                !data.current_password ||
                                dbUnavailable
                            }
                        >
                            {processing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                            Restore
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
