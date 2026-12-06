import { useForm } from '@inertiajs/react';
import { Database, Images, Loader2 } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { BackupConnectionOption } from '@/types/backup';

interface BackupCreateDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    connections: BackupConnectionOption[];
    preferredExtension: string;
}

type CreatableBackupScope = 'database_only' | 'media_only';

export function BackupCreateDialog({
    open,
    onOpenChange,
    connections,
    preferredExtension,
}: BackupCreateDialogProps) {
    const mysqlConn = connections.find((c) => c.key === 'mysql') ?? connections[0];

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<{
        scope: CreatableBackupScope;
        notes: string;
    }>({
        scope: 'database_only',
        notes: '',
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

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        post('/admin/backups', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                onOpenChange(false);
            },
        });
    };

    const dbUnavailable = data.scope === 'database_only' && !mysqlConn?.available;

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="sm:max-w-lg">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Database className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                            Buat Backup Baru
                        </DialogTitle>
                        <DialogDescription>
                            Pilih jenis cadangan yang ingin dibuat dalam format arsip <span className="font-mono font-semibold">.{preferredExtension}</span>.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>Jenis Backup</Label>
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Jenis Backup">
                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={data.scope === 'database_only'}
                                    onClick={() => setData('scope', 'database_only')}
                                    className={cn(
                                        'flex flex-col items-start gap-1.5 rounded-lg border p-3.5 text-left transition-colors',
                                        data.scope === 'database_only'
                                            ? 'border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600'
                                            : 'hover:bg-muted/50'
                                    )}
                                >
                                    <div className="flex items-center gap-2 font-medium text-sm text-foreground">
                                        <Database className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                        Database (MySQL)
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Cadangkan seluruh tabel dan data database aplikasi.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    role="radio"
                                    aria-checked={data.scope === 'media_only'}
                                    onClick={() => setData('scope', 'media_only')}
                                    className={cn(
                                        'flex flex-col items-start gap-1.5 rounded-lg border p-3.5 text-left transition-colors',
                                        data.scope === 'media_only'
                                            ? 'border-emerald-600 bg-emerald-500/10 ring-1 ring-emerald-600'
                                            : 'hover:bg-muted/50'
                                    )}
                                >
                                    <div className="flex items-center gap-2 font-medium text-sm text-foreground">
                                        <Images className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                        File &amp; Image
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Cadangkan seluruh file media, gambar, dan lampiran storage.
                                    </p>
                                </button>
                            </div>
                            <InputError message={errors.scope} />
                        </div>

                        {dbUnavailable && (
                            <p className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-400">
                                {mysqlConn?.error || 'Koneksi database MySQL belum siap.'}
                            </p>
                        )}

                        <p className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                            Output: 1 file <span className="font-mono font-medium text-foreground">.{preferredExtension}</span> yang bisa langsung diunduh dan diunggah ulang saat Restore.
                        </p>

                        <div className="space-y-2">
                            <Label htmlFor="backup-notes">Catatan (Opsional)</Label>
                            <Textarea
                                id="backup-notes"
                                rows={2}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder="Misal: Backup rutin mingguan sebelum update aplikasi..."
                            />
                            <InputError message={errors.notes} />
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
                            disabled={processing || dbUnavailable}
                            className="bg-emerald-700 text-white hover:bg-emerald-800"
                        >
                            {processing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                            Proses Backup
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
