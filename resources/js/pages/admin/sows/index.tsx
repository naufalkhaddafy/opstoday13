import { Head, Link, router } from '@inertiajs/react';
import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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
import { Plus, Pencil, Trash2, Search, Briefcase, CheckCircle2, XCircle, ArrowRightLeft } from 'lucide-react';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { Pagination } from '@/components/shared/Pagination';
import type { Sow } from '@/types/rotation';

interface SowIndexProps {
    sows: {
        data: Sow[];
        meta: {
            current_page: number;
            last_page: number;
            per_page: number;
            total: number;
            from: number | null;
            to: number | null;
            links?: Array<{
                url: string | null;
                label: string;
                active: boolean;
            }>;
        };
        links: {
            first?: string | null;
            last?: string | null;
            prev?: string | null;
            next?: string | null;
        };
    };
    filters: {
        search?: string;
        is_active?: string;
    };
}

export default function SowIndex({ sows, filters }: SowIndexProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.is_active ?? 'all');
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [sowToDelete, setSowToDelete] = useState<{ id: number; title: string; code: string } | null>(null);

    // Apply filters with debounce
    const applyFilters = useCallback(
        (searchVal: string, statusVal: string) => {
            const query: Record<string, string> = {};
            if (searchVal.trim()) query.search = searchVal.trim();
            if (statusVal !== 'all') query.is_active = statusVal;

            router.get('/admin/sows', query, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        []
    );

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchTerm !== (filters.search || '') || statusFilter !== (filters.is_active ?? 'all')) {
                applyFilters(searchTerm, statusFilter);
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, statusFilter, filters.search, filters.is_active, applyFilters]);

    const confirmDelete = (sow: Sow) => {
        setSowToDelete({ id: sow.id, title: sow.title, code: sow.code });
        setDeleteModalOpen(true);
    };

    const executeDelete = () => {
        if (sowToDelete) {
            router.delete(`/admin/sows/${sowToDelete.id}`, {
                onSuccess: () => {
                    setDeleteModalOpen(false);
                    setSowToDelete(null);
                },
            });
        }
    };

    return (
        <>
            <Head title="Manajemen SOW (Scope of Work)" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card className="border">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <Briefcase className="h-6 w-6 text-brand-500" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Manajemen SOW (Scope of Work)</CardTitle>
                                <CardDescription className="mt-0.5">
                                    Kelola master data posisi kerja teknis, departemen, dan kualifikasi keahlian wajib.
                                </CardDescription>
                            </div>
                        </div>
                        <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white">
                            <Link href="/admin/sows/create">
                                <Plus className="mr-2 h-4 w-4" /> Tambah SOW Baru
                            </Link>
                        </Button>
                    </CardHeader>

                    {/* Filter Toolbar */}
                    <div className="px-6 py-3 border-b bg-muted/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 max-w-md">
                            <div className="relative flex-1">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari kode SOW, judul peran, atau divisi..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-8 text-xs h-9"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <Select
                                value={statusFilter}
                                onValueChange={(val) => setStatusFilter(val)}
                            >
                                <SelectTrigger className="w-[140px] text-xs h-9">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Status</SelectItem>
                                    <SelectItem value="1">Aktif Saja</SelectItem>
                                    <SelectItem value="0">Nonaktif</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow>
                                        <TableHead className="w-[120px] text-xs">Kode SOW</TableHead>
                                        <TableHead className="w-[220px] text-xs">Judul & Divisi</TableHead>
                                        <TableHead className="w-[190px] text-xs">PIC Penanggung Jawab</TableHead>
                                        <TableHead className="text-xs">Kompetensi Wajib (Skills)</TableHead>
                                        <TableHead className="w-[110px] text-xs text-center">Status</TableHead>
                                        <TableHead className="w-[120px] text-xs text-center">Rotasi Terkait</TableHead>
                                        <TableHead className="w-[100px] text-xs text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {sows.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="h-44 text-center">
                                                <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1.5">
                                                    <Briefcase className="h-8 w-8 text-muted-foreground/40 mb-1" />
                                                    <p className="font-medium text-sm text-foreground">
                                                        Belum ada data SOW
                                                    </p>
                                                    <p className="text-xs text-muted-foreground max-w-sm">
                                                        Silakan tambahkan data master SOW baru untuk mendukung penetapan penugasan dan analisis kualifikasi rotasi.
                                                    </p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        sows.data.map((sow) => {
                                            const totalRotations = (sow.origin_rotations_count || 0) + (sow.target_rotations_count || 0);
                                            const picDisplay = sow.pic_user?.name || '-';
                                            const picPhoneDisplay = sow.pic_user?.phone_number || '';

                                            return (
                                                <TableRow key={sow.id} className="hover:bg-muted/10 transition-colors">
                                                    {/* Code */}
                                                    <TableCell className="align-middle py-3 font-mono font-semibold text-xs text-foreground">
                                                        {sow.code}
                                                    </TableCell>

                                                    {/* Title & Department */}
                                                    <TableCell className="align-middle py-3">
                                                        <div className="font-semibold text-sm text-foreground">
                                                            {sow.title}
                                                        </div>
                                                        <div className="text-xs text-muted-foreground mt-0.5">
                                                            {sow.department || 'Umum / Lintas Divisi'}
                                                        </div>
                                                    </TableCell>

                                                    {/* PIC */}
                                                    <TableCell className="align-middle py-3">
                                                        <div className="font-medium text-xs text-foreground">
                                                            {picDisplay}
                                                        </div>
                                                        {picPhoneDisplay && (
                                                            <div className="text-[11px] text-muted-foreground mt-0.5">
                                                                {picPhoneDisplay}
                                                            </div>
                                                        )}
                                                    </TableCell>

                                                    {/* Required Skills Chips */}
                                                    <TableCell className="align-middle py-3">
                                                        {sow.required_skills && sow.required_skills.length > 0 ? (
                                                            <div className="flex flex-wrap gap-1.5 max-w-md">
                                                                {sow.required_skills.slice(0, 4).map((skill, idx) => (
                                                                    <Badge
                                                                        key={idx}
                                                                        variant="secondary"
                                                                        className="text-[11px] font-normal px-2 py-0.5 bg-blue-50/60 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-900"
                                                                    >
                                                                        {skill}
                                                                    </Badge>
                                                                ))}
                                                                {sow.required_skills.length > 4 && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="text-[10px] text-muted-foreground"
                                                                    >
                                                                        +{sow.required_skills.length - 4} lainnya
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground italic">
                                                                Tidak ada spesifikasi keahlian khusus
                                                            </span>
                                                        )}
                                                    </TableCell>

                                                    {/* Status Active/Inactive */}
                                                    <TableCell className="align-middle text-center py-3">
                                                        {sow.is_active ? (
                                                            <Badge
                                                                variant="outline"
                                                                className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800 text-[11px]"
                                                            >
                                                                <CheckCircle2 className="mr-1 h-3 w-3" /> Aktif
                                                            </Badge>
                                                        ) : (
                                                            <Badge
                                                                variant="outline"
                                                                className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-300 dark:border-slate-700 text-[11px]"
                                                            >
                                                                <XCircle className="mr-1 h-3 w-3" /> Nonaktif
                                                            </Badge>
                                                        )}
                                                    </TableCell>

                                                    {/* Rotasi Terkait */}
                                                    <TableCell className="align-middle text-center py-3 text-xs">
                                                        {totalRotations > 0 ? (
                                                            <Badge variant="secondary" className="text-[11px] font-medium">
                                                                <ArrowRightLeft className="mr-1 h-3 w-3" />
                                                                {totalRotations} Rotasi
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-muted-foreground text-xs">-</span>
                                                        )}
                                                    </TableCell>

                                                    {/* Actions */}
                                                    <TableCell className="align-middle text-right py-3">
                                                        <div className="flex items-center justify-end gap-1">
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                                                        asChild
                                                                    >
                                                                        <Link href={`/admin/sows/${sow.id}/edit`}>
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Link>
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">Edit SOW</TooltipContent>
                                                            </Tooltip>

                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                                                        onClick={() => confirmDelete(sow)}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">Hapus SOW</TooltipContent>
                                                            </Tooltip>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {sows.meta && sows.meta.last_page > 1 && (
                            <div className="p-4 border-t">
                                <Pagination links={sows.links} meta={sows.meta} />
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modal Konfirmasi Hapus */}
            <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Data SOW</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus data SOW <strong>{sowToDelete?.title}</strong> ({sowToDelete?.code})? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={executeDelete}>
                            Ya, Hapus SOW
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

SowIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Master SOW', href: '/admin/sows' },
    ],
};
