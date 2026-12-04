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
import { Plus, Pencil, Trash2, Search, MapPin, CheckCircle2, XCircle, ArrowRightLeft } from 'lucide-react';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { Pagination } from '@/components/shared/Pagination';
import type { Workplace } from '@/types/rotation';

interface WorkplaceIndexProps {
    workplaces: {
        data: Workplace[];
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

export default function WorkplaceIndex({ workplaces, filters }: WorkplaceIndexProps) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.is_active ?? 'all');
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [workplaceToDelete, setWorkplaceToDelete] = useState<{ id: number; name: string; code: string } | null>(null);

    // Apply filters with debounce
    const applyFilters = useCallback(
        (searchVal: string, statusVal: string) => {
            const query: Record<string, string> = {};
            if (searchVal.trim()) query.search = searchVal.trim();
            if (statusVal !== 'all') query.is_active = statusVal;

            router.get('/admin/workplaces', query, {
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

    const confirmDelete = (wp: Workplace) => {
        setWorkplaceToDelete({ id: wp.id, name: wp.name, code: wp.code });
        setDeleteModalOpen(true);
    };

    const executeDelete = () => {
        if (workplaceToDelete) {
            router.delete(`/admin/workplaces/${workplaceToDelete.id}`, {
                onSuccess: () => {
                    setDeleteModalOpen(false);
                    setWorkplaceToDelete(null);
                },
            });
        }
    };

    return (
        <>
            <Head title="Manajemen Lokasi Kerja (Workplace)" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card className="border">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <MapPin className="h-6 w-6 text-brand-500" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Manajemen Lokasi Kerja (Workplace)</CardTitle>
                                <CardDescription className="mt-0.5">
                                    Kelola master data penempatan site fisik, workshop operasional, dan pangkalan kerja lapangan.
                                </CardDescription>
                            </div>
                        </div>
                        <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white">
                            <Link href="/admin/workplaces/create">
                                <Plus className="mr-2 h-4 w-4" /> Tambah Lokasi Baru
                            </Link>
                        </Button>
                    </CardHeader>

                    {/* Filter Toolbar */}
                    <div className="px-6 py-3 border-b bg-muted/15 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 max-w-md">
                            <div className="relative flex-1">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari kode site, nama lokasi, atau wilayah..."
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
                                        <TableHead className="w-[120px] text-xs">Kode Site</TableHead>
                                        <TableHead className="w-[240px] text-xs">Nama Lokasi / Site</TableHead>
                                        <TableHead className="text-xs">Wilayah / Area Operasional</TableHead>
                                        <TableHead className="w-[200px] text-xs">PIC Penanggung Jawab</TableHead>
                                        <TableHead className="w-[110px] text-xs text-center">Status</TableHead>
                                        <TableHead className="w-[120px] text-xs text-center">Rotasi Terkait</TableHead>
                                        <TableHead className="w-[100px] text-xs text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {workplaces.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={7} className="h-44 text-center">
                                                <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1.5">
                                                    <MapPin className="h-8 w-8 text-muted-foreground/40 mb-1" />
                                                    <p className="font-medium text-sm text-foreground">
                                                        Belum ada data lokasi kerja
                                                    </p>
                                                    <p className="text-xs text-muted-foreground max-w-sm">
                                                        Silakan tambahkan data site penempatan baru untuk mendukung formulir rotasi kerja engineer.
                                                    </p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        workplaces.data.map((wp) => {
                                            const totalRotations = (wp.origin_rotations_count || 0) + (wp.target_rotations_count || 0);
                                            const picDisplay = wp.pic_user?.name || '-';
                                            const picPhoneDisplay = wp.pic_user?.phone_number || '';

                                            return (
                                                <TableRow key={wp.id} className="hover:bg-muted/10 transition-colors">
                                                    {/* Code */}
                                                    <TableCell className="align-middle py-3 font-mono font-semibold text-xs text-foreground">
                                                        {wp.code}
                                                    </TableCell>

                                                    {/* Name */}
                                                    <TableCell className="align-middle py-3">
                                                        <div className="font-semibold text-sm text-foreground">
                                                            {wp.name}
                                                        </div>
                                                    </TableCell>

                                                    {/* Region / Area */}
                                                    <TableCell className="align-middle py-3 text-xs text-muted-foreground">
                                                        {wp.region_or_site || '-'}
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

                                                    {/* Status Active/Inactive */}
                                                    <TableCell className="align-middle text-center py-3">
                                                        {wp.is_active ? (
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
                                                                        <Link href={`/admin/workplaces/${wp.id}/edit`}>
                                                                            <Pencil className="h-4 w-4" />
                                                                        </Link>
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">Edit Lokasi</TooltipContent>
                                                            </Tooltip>

                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <Button
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        className="h-8 w-8 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                                                        onClick={() => confirmDelete(wp)}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">Hapus Lokasi</TooltipContent>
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

                        {workplaces.meta && workplaces.meta.last_page > 1 && (
                            <div className="p-4 border-t">
                                <Pagination links={workplaces.links} meta={workplaces.meta} />
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modal Konfirmasi Hapus */}
            <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Hapus Data Lokasi Kerja</DialogTitle>
                        <DialogDescription>
                            Apakah Anda yakin ingin menghapus data lokasi <strong>{workplaceToDelete?.name}</strong> ({workplaceToDelete?.code})? Tindakan ini tidak dapat dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
                            Batal
                        </Button>
                        <Button variant="destructive" onClick={executeDelete}>
                            Ya, Hapus Lokasi
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

WorkplaceIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Master Lokasi Kerja', href: '/admin/workplaces' },
    ],
};
