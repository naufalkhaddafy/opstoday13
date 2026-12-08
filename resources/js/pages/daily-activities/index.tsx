import { Head, router } from '@inertiajs/react';
import {
    ClipboardList,
    Download,
    Globe,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    Users,
    Webhook,
} from 'lucide-react';
import { useState } from 'react';
import { DailyActivityFormDialog } from '@/components/daily-activities/DailyActivityFormDialog';
import { Pagination } from '@/components/shared/Pagination';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { BRAND_ICON_BOX, BRAND_PAGE_HEADER } from '@/lib/brand';
import type { BreadcrumbItem } from '@/types';
import type { DailyActivityItem, DailyActivityPageProps } from '@/types/daily-activity';

export default function DailyActivityIndex({
    activities,
    summary,
    filters,
    shifts,
    companies,
    engineers,
    can_select_user,
}: DailyActivityPageProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from);
    const [dateTo, setDateTo] = useState(filters.date_to);
    const [shiftId, setShiftId] = useState(filters.shift_id ?? 'all');
    const [source, setSource] = useState(filters.source ?? 'all');
    const [companyId, setCompanyId] = useState(filters.company_id ?? 'all');
    const [userId, setUserId] = useState(filters.user_id ?? 'all');

    const [formOpen, setFormOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<DailyActivityItem | null>(null);
    const [deletingItem, setDeletingItem] = useState<DailyActivityItem | null>(null);
    const [deleting, setDeleting] = useState(false);

    const buildQueryParams = () => {
        const params: Record<string, string> = {};

        if (search.trim()) {
            params.search = search.trim();
        }

        if (dateFrom) {
            params.date_from = dateFrom;
        }

        if (dateTo) {
            params.date_to = dateTo;
        }

        if (shiftId && shiftId !== 'all') {
            params.shift_id = shiftId;
        }

        if (source && source !== 'all') {
            params.source = source;
        }

        if (companyId && companyId !== 'all') {
            params.company_id = companyId;
        }

        if (can_select_user && userId && userId !== 'all') {
            params.user_id = userId;
        }

        return params;
    };

    const handleFilterSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        router.get('/daily-activities', buildQueryParams(), {
            preserveState: true,
            preserveScroll: true,
        });
    };

    const handleReset = () => {
        setSearch('');
        setShiftId('all');
        setSource('all');
        setCompanyId('all');
        setUserId(can_select_user ? 'all' : (filters.user_id ?? 'all'));
        router.get('/daily-activities');
    };

    const exportUrl = `/daily-activities/export?${new URLSearchParams(buildQueryParams()).toString()}`;

    const openCreateModal = () => {
        setEditingItem(null);
        setFormOpen(true);
    };

    const openEditModal = (item: DailyActivityItem) => {
        setEditingItem(item);
        setFormOpen(true);
    };

    const confirmDelete = () => {
        if (!deletingItem) {
            return;
        }

        setDeleting(true);
        router.delete(`/daily-activities/${deletingItem.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setDeleting(false);
                setDeletingItem(null);
            },
        });
    };

    return (
        <>
            <Head title="Daily Activity Log" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className={`${BRAND_PAGE_HEADER} p-5`}>
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div className="flex items-start gap-4">
                            <div className={BRAND_ICON_BOX}>
                                <ClipboardList className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                                    Daily Activity Log
                                </h1>
                                <p className="text-sm text-muted-foreground">
                                    Catat dan pantau aktivitas harian tim operasional.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" variant="outline" asChild>
                                <a href={exportUrl}>
                                    <Download className="mr-1.5 h-4 w-4" />
                                    Export Excel
                                </a>
                            </Button>
                            <Button
                                type="button"
                                onClick={openCreateModal}
                                className="bg-[#2E7D32] text-white hover:bg-[#1B5E20]"
                            >
                                <Plus className="mr-1.5 h-4 w-4" />
                                Tambah Aktivitas
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">Total Aktivitas</p>
                                <p className="mt-1 text-2xl font-bold">{summary.total}</p>
                            </div>
                            <div className="rounded-lg bg-emerald-500/10 p-2.5 text-[#2E7D32] dark:text-[#4CAF50]">
                                <ClipboardList className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">Engineer Aktif</p>
                                <p className="mt-1 text-2xl font-bold">{summary.contributors_count}</p>
                            </div>
                            <div className="rounded-lg bg-muted p-2.5 text-foreground">
                                <Users className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">Sumber Web</p>
                                <p className="mt-1 text-2xl font-bold">{summary.web_count}</p>
                            </div>
                            <div className="rounded-lg bg-emerald-500/10 p-2.5 text-[#2E7D32] dark:text-[#4CAF50]">
                                <Globe className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="flex items-center justify-between p-4">
                            <div>
                                <p className="text-xs font-medium text-muted-foreground">Sumber API</p>
                                <p className="mt-1 text-2xl font-bold">{summary.api_count}</p>
                            </div>
                            <div className="rounded-lg bg-amber-500/10 p-2.5 text-amber-700 dark:text-amber-300">
                                <Webhook className="h-5 w-5" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Filter &amp; Pencarian</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                            <div className="space-y-1 sm:col-span-2">
                                <Label htmlFor="filter-search" className="text-xs">
                                    Cari Aktivitas / Deskripsi / Shift / Nama
                                </Label>
                                <div className="relative">
                                    <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="filter-search"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Kata kunci..."
                                        className="pl-8"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="filter-date-from" className="text-xs">
                                    Dari Tanggal
                                </Label>
                                <Input
                                    id="filter-date-from"
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                />
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="filter-date-to" className="text-xs">
                                    Sampai Tanggal
                                </Label>
                                <Input
                                    id="filter-date-to"
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                />
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="filter-shift" className="text-xs">
                                    Master Shift
                                </Label>
                                <Select value={shiftId} onValueChange={setShiftId}>
                                    <SelectTrigger id="filter-shift">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Shift</SelectItem>
                                        {shifts.map((shift) => (
                                            <SelectItem key={shift.id} value={String(shift.id)}>
                                                {shift.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-1">
                                <Label htmlFor="filter-source" className="text-xs">
                                    Source
                                </Label>
                                <Select value={source} onValueChange={setSource}>
                                    <SelectTrigger id="filter-source">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Source</SelectItem>
                                        <SelectItem value="web">Web</SelectItem>
                                        <SelectItem value="api">API</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {can_select_user && (
                                <>
                                    <div className="space-y-1 sm:col-span-2">
                                        <Label htmlFor="filter-user" className="text-xs">
                                            Engineer
                                        </Label>
                                        <Select value={userId} onValueChange={setUserId}>
                                            <SelectTrigger id="filter-user">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Semua Engineer</SelectItem>
                                                {engineers.map((eng) => (
                                                    <SelectItem key={eng.id} value={String(eng.id)}>
                                                        {eng.name}
                                                        {eng.employee_id ? ` (${eng.employee_id})` : ''}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {companies.length > 1 && (
                                        <div className="space-y-1 sm:col-span-2">
                                            <Label htmlFor="filter-company" className="text-xs">
                                                Perusahaan
                                            </Label>
                                            <Select value={companyId} onValueChange={setCompanyId}>
                                                <SelectTrigger id="filter-company">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">Semua Perusahaan</SelectItem>
                                                    {companies.map((c) => (
                                                        <SelectItem key={c.id} value={String(c.id)}>
                                                            {c.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="flex items-end gap-2 sm:col-span-2">
                                <Button
                                    type="submit"
                                    className="bg-[#2E7D32] text-white hover:bg-[#1B5E20]"
                                >
                                    Terapkan Filter
                                </Button>
                                <Button type="button" variant="outline" onClick={handleReset}>
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">
                            Catatan Aktivitas ({activities.meta.total})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-lg border">
                            <table className="w-full min-w-[780px] text-left text-sm">
                                <thead className="border-b bg-muted/40 text-xs font-semibold text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3">Tanggal</th>
                                        <th className="px-4 py-3">Engineer</th>
                                        <th className="px-4 py-3">Shift</th>
                                        <th className="px-4 py-3">Aktivitas &amp; Deskripsi</th>
                                        <th className="px-4 py-3">Source</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {activities.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="px-4 py-10 text-center text-sm text-muted-foreground"
                                            >
                                                Belum ada catatan aktivitas untuk filter yang dipilih.
                                            </td>
                                        </tr>
                                    ) : (
                                        activities.data.map((item) => (
                                            <tr key={item.id} className="hover:bg-muted/20">
                                                <td className="px-4 py-3 align-top font-mono text-xs whitespace-nowrap">
                                                    {item.activity_date}
                                                </td>
                                                <td className="px-4 py-3 align-top">
                                                    <div className="font-medium text-foreground">
                                                        {item.user?.name ?? '-'}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {[item.user?.employee_id, item.user?.company?.name]
                                                            .filter(Boolean)
                                                            .join(' • ') || '-'}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 align-top whitespace-nowrap">
                                                    {item.shift_name ? (
                                                        <Badge variant="secondary" className="text-xs font-medium">
                                                            {item.shift_name}
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">-</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 align-top max-w-md">
                                                    <div className="font-medium text-foreground">
                                                        {item.activity}
                                                    </div>
                                                    {item.description && (
                                                        <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">
                                                            {item.description}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 align-top whitespace-nowrap">
                                                    <Badge
                                                        variant="outline"
                                                        className={
                                                            item.source === 'api'
                                                                ? 'border-amber-500/40 bg-amber-500/10 font-mono text-xs text-amber-800 dark:text-amber-300'
                                                                : 'border-emerald-600/40 bg-emerald-500/10 font-mono text-xs text-emerald-800 dark:text-emerald-300'
                                                        }
                                                    >
                                                        {item.source}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        {item.can_edit && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => openEditModal(item)}
                                                                aria-label={`Edit ${item.activity}`}
                                                            >
                                                                <Pencil className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                        {item.can_delete && (
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => setDeletingItem(item)}
                                                                aria-label={`Hapus ${item.activity}`}
                                                                className="text-destructive hover:text-destructive"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <Pagination links={activities.links} meta={activities.meta} />
                    </CardContent>
                </Card>
            </div>

            <DailyActivityFormDialog
                open={formOpen}
                onOpenChange={setFormOpen}
                editingItem={editingItem}
                shifts={shifts}
                engineers={engineers}
                canSelectUser={can_select_user}
                defaultDate={filters.date_to}
            />

            <Dialog open={deletingItem !== null} onOpenChange={(open) => !open && setDeletingItem(null)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Hapus Daily Activity?</DialogTitle>
                        <DialogDescription>
                            Catatan aktivitas <strong className="text-foreground">{deletingItem?.activity}</strong> pada tanggal{' '}
                            <span className="font-mono">{deletingItem?.activity_date}</span> akan dihapus permanen.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="border-t pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeletingItem(null)}
                            disabled={deleting}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={confirmDelete}
                            disabled={deleting}
                        >
                            Hapus Aktivitas
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Daily Activity Log',
        href: '/daily-activities',
    },
];

DailyActivityIndex.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);
