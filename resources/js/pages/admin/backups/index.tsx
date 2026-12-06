import { Head, router, usePage } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    CheckCircle2,
    DatabaseBackup,
    Download,
    HardDrive,
    Loader2,
    Plus,
    RotateCcw,
    Trash2,
    Upload,
    XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BackupCreateDialog } from '@/components/admin/backups/BackupCreateDialog';
import { BackupRestoreDialog } from '@/components/admin/backups/BackupRestoreDialog';
import { BackupStatusBadge } from '@/components/admin/backups/BackupStatusBadge';
import { Pagination } from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { BRAND_ICON_BOX } from '@/lib/brand';
import type { BackupArchiveItem, BackupIndexProps } from '@/types/backup';

function formatDateTime(value?: string | null): string {
    if (!value) {
        return '-';
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return '-';
    }

    return format(parsed, 'dd MMM yyyy HH:mm:ss');
}

function formatScopeLabel(scope: BackupArchiveItem['scope']): string {
    switch (scope) {
        case 'database_only':
            return 'Database (MySQL)';
        case 'media_only':
            return 'File & Image';
        case 'full':
            return 'Full (Arsip Lama)';
        default:
            return scope;
    }
}

function formatDialectLabel(formatValue: BackupArchiveItem['format']): string {
    if (formatValue === 'portable') {
        return 'Arsip .tar.gz';
    }

    return formatValue;
}

export default function BackupsIndex({
    archives,
    connections,
    archiveSupport,
}: BackupIndexProps) {
    const page = usePage();
    const flash = (page.props.flash ?? {}) as { success?: string; error?: string };
    const [createOpen, setCreateOpen] = useState(false);
    const [restoreOpen, setRestoreOpen] = useState(false);
    const [restoreTarget, setRestoreTarget] = useState<BackupArchiveItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<BackupArchiveItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const hasPendingJobs = archives.data.some(
        (item) => item.status === 'pending' || item.status === 'processing'
    );

    useEffect(() => {
        if (!hasPendingJobs) {
            return;
        }

        const interval = setInterval(() => {
            router.reload({ only: ['archives'] });
        }, 2500);

        return () => clearInterval(interval);
    }, [hasPendingJobs]);

    const openUploadRestore = () => {
        setRestoreTarget(null);
        setRestoreOpen(true);
    };

    const openArchiveRestore = (archive: BackupArchiveItem) => {
        setRestoreTarget(archive);
        setRestoreOpen(true);
    };

    const confirmDelete = (archive: BackupArchiveItem) => {
        setDeleteTarget(archive);
    };

    const executeDelete = () => {
        if (!deleteTarget || deleting) {
            return;
        }

        router.delete(`/admin/backups/${deleteTarget.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onSuccess: () => {
                setDeleteTarget(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <>
            <Head title="Backup & Restore" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className={connections.length > 1 ? 'grid grid-cols-1 gap-4 md:grid-cols-2' : 'grid grid-cols-1 gap-4'}>
                    {connections.map((conn) => (
                        <Card key={conn.key} className="border">
                            <CardContent className="flex items-start justify-between gap-3 p-4">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <HardDrive className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                                        <span className="text-sm font-semibold">{conn.label}</span>
                                        {conn.is_default && (
                                            <Badge variant="secondary" className="text-[11px]">
                                                Default Aktif
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        Database: <span className="font-mono">{conn.database || '-'}</span>
                                    </p>
                                    {conn.error && (
                                        <p className="text-xs text-rose-700 dark:text-rose-400">
                                            {conn.error}
                                        </p>
                                    )}
                                </div>
                                {conn.available ? (
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                    >
                                        <CheckCircle2 className="mr-1 h-3 w-3" />
                                        Ready
                                    </Badge>
                                ) : (
                                    <Badge
                                        variant="outline"
                                        className="border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400"
                                    >
                                        <XCircle className="mr-1 h-3 w-3" />
                                        Tidak Terhubung
                                    </Badge>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <Card className="border">
                    <CardHeader className="flex flex-col items-start justify-between gap-4 border-b pb-4 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <DatabaseBackup className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Backup &amp; Restore Center</CardTitle>
                                <CardDescription className="mt-1">
                                    Kelola cadangan database MySQL serta file media dan gambar storage dengan verifikasi checksum.
                                </CardDescription>
                            </div>
                        </div>

                        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                            <Button type="button" variant="outline" onClick={openUploadRestore}>
                                <Upload className="mr-1.5 h-4 w-4" />
                                Upload &amp; Restore
                            </Button>
                            <Button
                                type="button"
                                onClick={() => setCreateOpen(true)}
                                className="bg-emerald-700 text-white hover:bg-emerald-800"
                            >
                                <Plus className="mr-1.5 h-4 w-4" />
                                Buat Backup Baru
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="pt-6 space-y-4">
                        {flash.success && (
                            <div className="rounded-md border border-emerald-600/40 bg-emerald-500/10 p-3 text-sm text-emerald-800 dark:text-emerald-300">
                                {flash.success}
                            </div>
                        )}
                        {flash.error && (
                            <div className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-800 dark:text-rose-300">
                                {flash.error}
                            </div>
                        )}

                        <div className="overflow-x-auto rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40">
                                        <TableHead>Arsip &amp; Catatan</TableHead>
                                        <TableHead>Cakupan &amp; Format</TableHead>
                                        <TableHead>Sumber &amp; Isi</TableHead>
                                        <TableHead>Ukuran</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Dibuat</TableHead>
                                        <TableHead className="text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {archives.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                className="h-28 text-center text-muted-foreground"
                                            >
                                                Belum ada arsip backup tersimpan.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        archives.data.map((archive) => (
                                            <TableRow key={archive.id}>
                                                <TableCell className="align-middle">
                                                    <div className="font-mono text-xs font-medium text-foreground">
                                                        {archive.filename}
                                                    </div>
                                                    {archive.notes && (
                                                        <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground" title={archive.notes}>
                                                            {archive.notes}
                                                        </p>
                                                    )}
                                                    {archive.error_message && (
                                                        <p className="mt-1 max-w-xs truncate text-xs text-rose-700 dark:text-rose-400" title={archive.error_message}>
                                                            {archive.error_message}
                                                        </p>
                                                    )}
                                                </TableCell>
                                                <TableCell className="align-middle text-xs">
                                                    <div className="font-medium text-foreground">
                                                        {formatScopeLabel(archive.scope)}
                                                    </div>
                                                    <div className="text-muted-foreground">
                                                        {formatDialectLabel(archive.format)}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="align-middle text-xs">
                                                    <div className="font-medium uppercase text-foreground">
                                                        {archive.source_connection || 'Media'}
                                                    </div>
                                                    <div className="text-muted-foreground">
                                                        {archive.metadata?.total_rows !== undefined
                                                            ? `${archive.metadata.total_rows} baris`
                                                            : '-'}
                                                        {archive.includes_media && archive.metadata?.media_files !== undefined
                                                            ? ` • ${archive.metadata.media_files} file`
                                                            : ''}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="align-middle text-xs font-medium">
                                                    {archive.file_size_human}
                                                </TableCell>
                                                <TableCell className="align-middle">
                                                    <BackupStatusBadge status={archive.status} />
                                                </TableCell>
                                                <TableCell className="align-middle text-xs">
                                                    <div>{formatDateTime(archive.created_at)}</div>
                                                    {archive.creator && (
                                                        <div className="text-muted-foreground">
                                                            oleh {archive.creator.name}
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="align-middle text-right">
                                                    <div className="inline-flex items-center justify-end gap-1.5">
                                                        {archive.status === 'completed' && (
                                                            <Button size="sm" variant="outline" asChild className="h-8 px-2.5 text-xs">
                                                                <a href={`/admin/backups/${archive.id}/download`}>
                                                                    <Download className="mr-1 h-3.5 w-3.5" />
                                                                    Unduh
                                                                </a>
                                                            </Button>
                                                        )}
                                                        {archive.is_restorable && (
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => openArchiveRestore(archive)}
                                                                className="h-8 border-amber-500/40 px-2.5 text-xs text-amber-700 hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                                                            >
                                                                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                                                                Restore
                                                            </Button>
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => confirmDelete(archive)}
                                                            className="h-8 border-rose-500/40 px-2 text-xs text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                                            aria-label={`Hapus ${archive.filename}`}
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {archives.meta && archives.meta.last_page > 1 && (
                            <Pagination links={archives.links} meta={archives.meta} />
                        )}
                    </CardContent>
                </Card>
            </div>

            <BackupCreateDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                connections={connections}
                preferredExtension={archiveSupport.preferred_extension}
            />

            <BackupRestoreDialog
                key={restoreTarget ? `restore-${restoreTarget.id}` : 'restore-upload'}
                open={restoreOpen}
                onOpenChange={setRestoreOpen}
                selectedArchive={restoreTarget}
                connections={connections}
            />

            <Dialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Arsip Backup</DialogTitle>
                        <DialogDescription className="space-y-2 pt-1">
                            <span className="block">
                                Apakah Anda yakin ingin menghapus arsip{' '}
                                <span className="font-mono font-semibold text-foreground">
                                    {deleteTarget?.filename}
                                </span>
                                ?
                            </span>
                            <span className="block text-rose-700 dark:text-rose-400">
                                File backup pada storage privat akan dihapus permanen dan tidak dapat dikembalikan.
                            </span>
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleting}
                            onClick={executeDelete}
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                    Menghapus...
                                </>
                            ) : (
                                'Hapus Permanen'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

BackupsIndex.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin/users' },
        { title: 'Backup & Restore', href: '/admin/backups' },
    ],
};
