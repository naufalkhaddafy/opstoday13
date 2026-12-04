import { useState, type FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { PlusCircle, Search, ArrowRightLeft, FileQuestion, Calendar, UserCheck, MapPin, Briefcase, XCircle, Loader2 } from 'lucide-react';
import InputError from '@/components/input-error';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { RotationTypeBadge } from '@/components/rotations/RotationTypeBadge';
import type { RotationItem } from '@/types/rotation';

interface RequestsIndexProps {
    requests: {
        data: RotationItem[];
        links: any[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        search?: string;
        rotation_type?: string;
        status?: string;
    };
    isEngineer: boolean;
}

export default function RotationRequestsIndex({
    requests,
    filters,
    isEngineer,
}: RequestsIndexProps) {
    const [search, setSearch] = useDebouncedSearch(filters?.search || '');
    const [rejectTarget, setRejectTarget] = useState<RotationItem | null>(null);
    const rejectForm = useForm<{ status: 'rejected'; reason: string }>({
        status: 'rejected',
        reason: '',
    });

    const showActionColumn =
        !isEngineer || requests.data.some((req) => Boolean(req.can_review));

    const openRejectDialog = (req: RotationItem) => {
        rejectForm.clearErrors();
        rejectForm.setData({ status: 'rejected', reason: '' });
        setRejectTarget(req);
    };

    const closeRejectDialog = () => {
        if (rejectForm.processing) {
            return;
        }
        setRejectTarget(null);
        rejectForm.clearErrors();
        rejectForm.reset();
    };

    const handleRejectSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!rejectTarget) {
            return;
        }

        rejectForm.post(`/admin/rotations/${rejectTarget.id}/status`, {
            preserveScroll: true,
            onSuccess: () => {
                setRejectTarget(null);
                rejectForm.reset();
            },
        });
    };

    const handleFilterChange = (key: string, value: string) => {
        router.get(
            '/rotations/requests',
            {
                ...filters,
                search,
                [key]: value === 'all' ? undefined : value,
            },
            { preserveState: true, replace: true }
        );
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'requested':
                return (
                    <Badge variant="outline" className="border-amber-500/50 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                        Pending Review
                    </Badge>
                );
            case 'rejected':
                return (
                    <Badge variant="outline" className="border-rose-500/50 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
                        Ditolak
                    </Badge>
                );
            case 'completed':
            case 'assigned':
                return (
                    <Badge variant="outline" className="border-emerald-600/50 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                        Disetujui / Ditugaskan
                    </Badge>
                );
            default:
                return <Badge variant="secondary">{status}</Badge>;
        }
    };

    return (
        <>
            <Head title="Pengajuan Rotasi Kerja" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card className="border">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <ArrowRightLeft className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">
                                    {isEngineer ? 'Pengajuan Rotasi Mandiri' : 'Daftar Permohonan Rotasi Engineer'}
                                </CardTitle>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {isEngineer
                                        ? 'Ajukan permohonan kepindahan lokasi (Workplace) atau alih fungsi tugas (Job Rotation)'
                                        : 'Kelola dan review permohonan mutasi lokasi atau fungsi tugas yang diajukan engineer'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                            <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white">
                                <Link href="/rotations/requests/create">
                                    <PlusCircle className="mr-2 h-4 w-4" />
                                    Buat Pengajuan Baru
                                </Link>
                            </Button>
                        </div>
                    </CardHeader>

                    <CardContent className="space-y-4">
                        {/* Filters */}
                        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari nama atau NIK..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="pl-9 text-sm"
                                />
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <Select
                                    value={filters?.rotation_type || 'all'}
                                    onValueChange={(val) => handleFilterChange('rotation_type', val)}
                                >
                                    <SelectTrigger className="w-[160px] text-xs">
                                        <SelectValue placeholder="Tipe Rotasi" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Tipe</SelectItem>
                                        <SelectItem value="workplace">Workplace Rotation</SelectItem>
                                        <SelectItem value="job">Job Rotation</SelectItem>
                                        <SelectItem value="combined">Dual (Lokasi & SOW)</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Select
                                    value={filters?.status || 'all'}
                                    onValueChange={(val) => handleFilterChange('status', val)}
                                >
                                    <SelectTrigger className="w-[150px] text-xs">
                                        <SelectValue placeholder="Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="requested">Pending Review</SelectItem>
                                        <SelectItem value="completed">Disetujui</SelectItem>
                                        <SelectItem value="rejected">Ditolak</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Requests Table */}
                        {requests.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-12 text-center border rounded-lg bg-muted/10">
                                <FileQuestion className="h-10 w-10 text-muted-foreground mb-3 opacity-60" />
                                <h3 className="font-semibold text-base">Belum Ada Pengajuan Rotasi</h3>
                                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                                    {isEngineer
                                        ? 'Anda belum memiliki riwayat pengajuan rotasi. Klik tombol di atas untuk mengajukan.'
                                        : 'Tidak ada pengajuan rotasi yang cocok dengan kriteria filter saat ini.'}
                                </p>
                            </div>
                        ) : (
                            <div className="rounded-md border overflow-hidden">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-[200px]">Engineer</TableHead>
                                            <TableHead>Jenis Rotasi</TableHead>
                                            <TableHead>Target Kepindahan</TableHead>
                                            <TableHead>Estimasi Mulai</TableHead>
                                            <TableHead>Alasan / Justifikasi</TableHead>
                                            <TableHead>Status</TableHead>
                                            {showActionColumn && <TableHead className="text-right">Aksi</TableHead>}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {requests.data.map((req) => (
                                            <TableRow key={req.id}>
                                                <TableCell className="font-medium">
                                                    <div>{req.user?.name}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        NIK: {req.user?.employee_id || '-'}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <RotationTypeBadge type={req.rotation_type} />
                                                </TableCell>
                                                <TableCell className="text-sm">
                                                    {req.rotation_type === 'workplace' && (
                                                        <div>
                                                            <span className="font-semibold">{req.target_workplace?.name || 'Site Tujuan'}</span>
                                                            {req.origin_workplace && (
                                                                <div className="text-xs text-muted-foreground">
                                                                    Asal: {req.origin_workplace.name}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {req.rotation_type === 'job' && (
                                                        <div>
                                                            <span className="font-semibold">{req.target_sow?.title || 'Target SOW'}</span>
                                                            {req.origin_sow && (
                                                                <div className="text-xs text-muted-foreground">
                                                                    Asal: {req.origin_sow.title}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                    {req.rotation_type === 'combined' && (
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-1.5 text-xs">
                                                                <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                <span className="font-semibold text-foreground">{req.target_workplace?.name || 'Site Tujuan'}</span>
                                                                {req.origin_workplace && (
                                                                    <span className="text-[11px] text-muted-foreground">({req.origin_workplace.name})</span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-xs">
                                                                <Briefcase className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                                                                <span className="font-semibold text-foreground">{req.target_sow?.title || 'Target SOW'}</span>
                                                                {req.origin_sow && (
                                                                    <span className="text-[11px] text-muted-foreground">({req.origin_sow.title})</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-xs">
                                                    {req.start_date || 'Fleksibel'}
                                                </TableCell>
                                                <TableCell className="text-xs max-w-xs truncate" title={req.reason || ''}>
                                                    {req.reason || '-'}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="space-y-1">
                                                        {getStatusBadge(req.status)}
                                                        {req.status === 'rejected' && req.rejection_reason && (
                                                            <p
                                                                className="text-xs text-rose-700 dark:text-rose-400 max-w-[240px] line-clamp-2"
                                                                title={req.rejection_reason}
                                                            >
                                                                Alasan: {req.rejection_reason}
                                                                {req.rejected_by ? ` (${req.rejected_by})` : ''}
                                                            </p>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                {showActionColumn && (
                                                    <TableCell className="text-right">
                                                        {req.status === 'requested' && req.can_review ? (
                                                            <div className="inline-flex items-center justify-end gap-2">
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    asChild
                                                                    className="text-xs border-emerald-600/40 text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                                                                >
                                                                    <Link
                                                                        href={`/admin/rotations/assign?user_id=${req.user_id}&request_id=${req.id}`}
                                                                    >
                                                                        <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                                                                        Proses Penugasan
                                                                    </Link>
                                                                </Button>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="outline"
                                                                    onClick={() => openRejectDialog(req)}
                                                                    className="text-xs border-rose-500/40 text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                                                >
                                                                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                                                    Tolak
                                                                </Button>
                                                            </div>
                                                        ) : req.status === 'requested' && isEngineer ? (
                                                            <span className="text-xs text-muted-foreground">
                                                                Pengajuan Anda
                                                            </span>
                                                        ) : null}
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Dialog
                open={Boolean(rejectTarget)}
                onOpenChange={(open) => {
                    if (!open) {
                        closeRejectDialog();
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <form onSubmit={handleRejectSubmit} className="space-y-4">
                        <DialogHeader>
                            <DialogTitle>Tolak Pengajuan Rotasi</DialogTitle>
                            <DialogDescription>
                                Berikan alasan penolakan untuk pengajuan rotasi dari{' '}
                                <span className="font-medium text-foreground">
                                    {rejectTarget?.user?.name || 'Engineer'}
                                </span>
                                . Catatan ini akan tersimpan pada riwayat pengajuan.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-2">
                            <Label htmlFor="reject-reason">Alasan Penolakan</Label>
                            <Textarea
                                id="reject-reason"
                                value={rejectForm.data.reason}
                                onChange={(e) => rejectForm.setData('reason', e.target.value)}
                                placeholder="Tuliskan alasan penolakan (minimal 5 karakter)..."
                                rows={4}
                                disabled={rejectForm.processing}
                                required
                            />
                            <InputError message={rejectForm.errors.reason} />
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={closeRejectDialog}
                                disabled={rejectForm.processing}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="destructive"
                                disabled={rejectForm.processing}
                            >
                                {rejectForm.processing && (
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                )}
                                Tolak Pengajuan
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

RotationRequestsIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Rotation Requests', href: '/rotations/requests' },
    ],
};
