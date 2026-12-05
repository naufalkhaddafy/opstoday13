import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import {
    Activity,
    Search,
    UserCheck,
    Clock,
    AlertCircle,
    CalendarRange,
    History,
    CheckCircle2,
    FileSpreadsheet,
    MessageSquare,
    ArrowRight,
    User,
    MapPin,
    Briefcase,
    Pencil,
} from 'lucide-react';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { useDebouncedSearch } from '@/hooks/use-debounced-search';
import { RotationTypeBadge } from '@/components/rotations/RotationTypeBadge';
import { RotationCountdownBadge } from '@/components/rotations/RotationCountdownBadge';
import { SowComplianceBadge } from '@/components/rotations/SowComplianceBadge';
import { RotationStatusBadge } from '@/components/rotations/RotationStatusBadge';
import { Pagination } from '@/components/shared/Pagination';
import type { RotationItem } from '@/types/rotation';

interface MonitoringProps {
    activeRotations: {
        data: RotationItem[];
        links: any;
        total?: number;
        meta?: any;
    };
    historyRotations: {
        data: RotationItem[];
        links: any;
        total?: number;
        meta?: any;
    };
    stats?: {
        total_active: number;
        critical_count: number;
        permanent_count: number;
        total_history: number;
    };
    filters: {
        search?: string;
        rotation_type?: string;
        urgency?: string;
        status?: string;
        tab?: string;
    };
    currentTab: string;
    isSupervisor: boolean;
}

export default function RotationMonitoringIndex({
    activeRotations,
    historyRotations,
    stats,
    filters,
    currentTab = 'active',
    isSupervisor,
}: MonitoringProps) {
    const [search, setSearch] = useDebouncedSearch(filters?.search || '');
    const [activeTab, setActiveTab] = useState(currentTab);

    const handleFilterChange = (key: string, value: string) => {
        router.get(
            '/rotations/monitoring',
            {
                ...filters,
                search,
                tab: activeTab,
                [key]: value === 'all' ? undefined : value,
            },
            { preserveState: true, replace: true }
        );
    };

    // Calculate actual counts using server-provided stats with robust fallbacks
    const totalActive = stats?.total_active ?? activeRotations.meta?.total ?? activeRotations.total ?? activeRotations.data.length ?? 0;
    const criticalCount = stats?.critical_count ?? activeRotations.data.filter(
        (r) => r.remaining_days !== null && r.remaining_days !== undefined && r.remaining_days <= 7
    ).length;
    const permanentCount = stats?.permanent_count ?? activeRotations.data.filter((r) => r.is_permanent).length;
    const totalHistory = stats?.total_history ?? historyRotations.meta?.total ?? historyRotations.total ?? historyRotations.data.length ?? 0;

    const getInitials = (name?: string) => {
        if (!name) return 'EN';
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    return (
        <>
            <Head title="Monitoring Rotasi Kerja & Riwayat Perpindahan" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card className="hover:shadow-md transition-all border-l-4 border-l-[#2E7D32]">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">Total Rotasi Aktif</p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-emerald-800 dark:text-emerald-300">
                                        {totalActive}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Engineer bertugas saat ini
                                    </p>
                                </div>
                                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-[#2E7D32]">
                                    <Activity className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-all border-l-4 border-l-amber-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">Mendekati Akhir (≤ 7 Hari)</p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-amber-700 dark:text-amber-400">
                                        {criticalCount ?? 0}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Perlu evaluasi / perpanjangan
                                    </p>
                                </div>
                                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-600">
                                    <AlertCircle className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-all border-l-4 border-l-blue-600">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">Penugasan Permanen</p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-blue-700 dark:text-blue-300">
                                        {permanentCount ?? 0}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Status mutasi definitif
                                    </p>
                                </div>
                                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-xl text-blue-600">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-all border-l-4 border-l-slate-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">Riwayat Perpindahan</p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-slate-800 dark:text-slate-200">
                                        {totalHistory}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Total rekaman mutasi
                                    </p>
                                </div>
                                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-600 dark:text-slate-300">
                                    <History className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Monitoring Card */}
                <Card className="border">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <Activity className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Active & History Monitoring</CardTitle>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    Pemantauan sisa hari rotasi aktif dan riwayat transisi mutasi penugasan engineer.
                                </p>
                            </div>
                        </div>

                        {isSupervisor && (
                            <div className="flex items-center gap-2">
                                <Button asChild className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs">
                                    <Link href="/admin/rotations/assign">
                                        <UserCheck className="mr-1.5 h-4 w-4" />
                                        Penugasan Baru
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </CardHeader>

                    <Tabs
                        value={activeTab}
                        onValueChange={(val) => {
                            setActiveTab(val);
                            router.get(
                                '/rotations/monitoring',
                                { ...filters, tab: val },
                                { preserveState: true, replace: true }
                            );
                        }}
                        className="w-full"
                    >
                        {/* Toolbar: Tabs & Search Filter */}
                        <div className="px-6 py-3 border-y bg-muted/15 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                            <TabsList className="grid grid-cols-2 w-full md:w-auto">
                                <TabsTrigger value="active" className="text-xs flex items-center gap-1.5">
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>Rotasi Aktif ({totalActive})</span>
                                </TabsTrigger>
                                <TabsTrigger value="history" className="text-xs flex items-center gap-1.5">
                                    <History className="h-3.5 w-3.5" />
                                    <span>Riwayat ({totalHistory})</span>
                                </TabsTrigger>
                            </TabsList>

                            {/* Search Bar & Urgency Filter */}
                            <div className="flex items-center gap-2 w-full md:w-auto">
                                <div className="relative flex-1 md:w-64">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        placeholder="Cari engineer atau NIK..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="pl-8 text-xs h-9"
                                    />
                                </div>

                                {activeTab === 'active' && (
                                    <Select
                                        value={filters?.urgency || 'all'}
                                        onValueChange={(val) => handleFilterChange('urgency', val)}
                                    >
                                        <SelectTrigger className="w-[150px] text-xs h-9">
                                            <SelectValue placeholder="Sisa Hari" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Semua Sisa Hari</SelectItem>
                                            <SelectItem value="critical">≤ 7 Hari (Kritis)</SelectItem>
                                            <SelectItem value="warning">8 - 14 Hari</SelectItem>
                                        </SelectContent>
                                    </Select>
                                )}
                            </div>
                        </div>

                        {/* Tab 1: Rotasi Aktif */}
                        <TabsContent value="active" className="m-0 border-0 p-0">
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-muted/30">
                                            <TableRow>
                                                <TableHead className="w-[220px] text-xs">Engineer</TableHead>
                                                <TableHead className="w-[140px] text-xs">Tipe</TableHead>
                                                <TableHead className="text-xs">Penugasan & Perpindahan</TableHead>
                                                <TableHead className="w-[180px] text-xs">Periode Rotasi</TableHead>
                                                <TableHead className="w-[140px] text-xs">Sisa Waktu</TableHead>
                                                <TableHead className="w-[140px] text-xs">Kesesuaian SOW</TableHead>
                                                <TableHead className="w-[210px] text-xs text-right">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {activeRotations.data.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={7} className="h-44 text-center">
                                                        <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1.5">
                                                            <Activity className="h-8 w-8 text-muted-foreground/40 mb-1" />
                                                            <p className="font-medium text-sm text-foreground">
                                                                Tidak ada rotasi aktif
                                                            </p>
                                                            <p className="text-xs text-muted-foreground max-w-sm">
                                                                Tidak ada data penugasan rotasi kerja aktif yang sesuai dengan kriteria filter saat ini.
                                                            </p>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                activeRotations.data.map((rot) => (
                                                    <TableRow key={rot.id} className="hover:bg-muted/10 transition-colors">
                                                        {/* Column 1: Engineer */}
                                                        <TableCell className="align-middle py-3">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="h-8 w-8 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold flex items-center justify-center text-xs shrink-0">
                                                                    {getInitials(rot.user?.name)}
                                                                </div>
                                                                <div className="space-y-0.5 min-w-0">
                                                                    <div className="font-semibold text-sm text-foreground truncate">
                                                                        {rot.user?.name || '-'}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground truncate">
                                                                        {rot.user?.employee_id || '-'} • {rot.user?.company?.name || 'Operasional'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TableCell>

                                                        {/* Column 2: Tipe */}
                                                        <TableCell className="align-middle py-3">
                                                            <RotationTypeBadge type={rot.rotation_type} />
                                                        </TableCell>

                                                        {/* Column 3: Transition & Assignment */}
                                                        <TableCell className="align-middle py-3">
                                                            {rot.rotation_type === 'workplace' && (
                                                                <div className="space-y-0.5">
                                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_workplace?.name || 'Site Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-emerald-700 dark:text-emerald-400">
                                                                            {rot.target_workplace?.name || '-'}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-[11px] text-muted-foreground">
                                                                        Penugasan lokasi kerja (Workplace)
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {rot.rotation_type === 'job' && (
                                                                <div className="space-y-0.5">
                                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_sow?.title || 'SOW Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-emerald-700 dark:text-emerald-400">
                                                                            {rot.target_sow?.title || '-'}
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-[11px] text-muted-foreground">
                                                                        Rotasi job desk & spesifikasi tugas (SOW)
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {rot.rotation_type === 'combined' && (
                                                                <div className="space-y-1">
                                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                        <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_workplace?.name || 'Site Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-emerald-700 dark:text-emerald-400">
                                                                            {rot.target_workplace?.name || '-'}
                                                                        </span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                        <Briefcase className="h-3 w-3 text-blue-600 shrink-0" />
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_sow?.title || 'SOW Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-blue-700 dark:text-blue-400">
                                                                            {rot.target_sow?.title || '-'}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {rot.responsible_pics && rot.responsible_pics.length > 0 && (
                                                                <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1">
                                                                    PIC: {rot.responsible_pics.map((p) => p.name).join(', ')}
                                                                </div>
                                                            )}
                                                        </TableCell>

                                                        {/* Column 4: Period */}
                                                        <TableCell className="align-middle py-3 text-xs">
                                                            <div className="font-medium text-foreground">{rot.start_date}</div>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                s/d {rot.is_permanent ? 'Permanen' : (rot.end_date || '-')}
                                                            </div>
                                                        </TableCell>

                                                        {/* Column 5: Sisa Waktu */}
                                                        <TableCell className="align-middle py-3">
                                                            <RotationCountdownBadge
                                                                remainingDays={rot.remaining_days}
                                                                isPermanent={rot.is_permanent}
                                                            />
                                                        </TableCell>

                                                        {/* Column 6: SOW Compliance */}
                                                        <TableCell className="align-middle py-3">
                                                            {rot.rotation_type === 'job' || rot.rotation_type === 'combined' ? (
                                                                <SowComplianceBadge status={rot.sow_compliance_status} />
                                                            ) : (
                                                                <span className="text-xs text-muted-foreground">-</span>
                                                            )}
                                                        </TableCell>

                                                        {/* Column 7: Action */}
                                                        <TableCell className="align-middle text-right py-3">
                                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                                {rot.can_update && (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="outline"
                                                                        asChild
                                                                        className="h-8 px-2.5 text-xs border-blue-600/40 text-blue-700 hover:text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                                                                    >
                                                                        <Link href={`/admin/rotations/${rot.id}/edit`}>
                                                                            <Pencil className="mr-1 h-3.5 w-3.5" />
                                                                            {rot.rotation_type === 'workplace' ? 'Edit' : 'Ubah'}
                                                                        </Link>
                                                                    </Button>
                                                                )}
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    asChild
                                                                    className="h-8 px-2.5 text-xs text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                                                                >
                                                                    <Link href="/rotations/evaluations">
                                                                        <MessageSquare className="mr-1 h-3.5 w-3.5" />
                                                                        Feedback
                                                                    </Link>
                                                                </Button>
                                                            </div>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>

                                {activeRotations.meta && activeRotations.meta.last_page > 1 && (
                                    <div className="p-4 border-t">
                                        <Pagination links={activeRotations.links} meta={activeRotations.meta} />
                                    </div>
                                )}
                            </CardContent>
                        </TabsContent>

                        {/* Tab 2: Riwayat Perpindahan */}
                        <TabsContent value="history" className="m-0 border-0 p-0">
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <Table>
                                        <TableHeader className="bg-muted/30">
                                            <TableRow>
                                                <TableHead className="w-[220px] text-xs">Engineer</TableHead>
                                                <TableHead className="w-[140px] text-xs">Tipe</TableHead>
                                                <TableHead className="text-xs">Transisi Riwayat Perpindahan</TableHead>
                                                <TableHead className="w-[180px] text-xs">Periode Penugasan</TableHead>
                                                <TableHead className="w-[130px] text-xs">Status Akhir</TableHead>
                                                <TableHead className="w-[160px] text-xs text-right">Ditugaskan Oleh</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {historyRotations.data.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={6} className="h-44 text-center">
                                                        <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1.5">
                                                            <History className="h-8 w-8 text-muted-foreground/40 mb-1" />
                                                            <p className="font-medium text-sm text-foreground">
                                                                Belum ada riwayat perpindahan
                                                            </p>
                                                            <p className="text-xs text-muted-foreground max-w-sm">
                                                                Seluruh catatan mutasi penugasan yang telah selesai atau berubah status akan otomatis tercatat di sini.
                                                            </p>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                historyRotations.data.map((rot) => (
                                                    <TableRow key={rot.id} className="hover:bg-muted/10 transition-colors">
                                                        {/* Column 1: Engineer */}
                                                        <TableCell className="align-middle py-3">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="h-8 w-8 rounded-full bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 font-bold flex items-center justify-center text-xs shrink-0">
                                                                    {getInitials(rot.user?.name)}
                                                                </div>
                                                                <div className="space-y-0.5 min-w-0">
                                                                    <div className="font-semibold text-sm text-foreground truncate">
                                                                        {rot.user?.name || '-'}
                                                                    </div>
                                                                    <div className="text-xs text-muted-foreground truncate">
                                                                        {rot.user?.employee_id || '-'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </TableCell>

                                                        {/* Column 2: Tipe */}
                                                        <TableCell className="align-middle py-3">
                                                            <RotationTypeBadge type={rot.rotation_type} />
                                                        </TableCell>

                                                        {/* Column 3: Transition */}
                                                        <TableCell className="align-middle py-3">
                                                            {rot.rotation_type === 'workplace' && (
                                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                    <span className="text-muted-foreground font-normal">
                                                                        {rot.origin_workplace?.name || 'Site Awal'}
                                                                    </span>
                                                                    <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                    <span>{rot.target_workplace?.name || '-'}</span>
                                                                </div>
                                                            )}

                                                            {rot.rotation_type === 'job' && (
                                                                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                                                    <span className="text-muted-foreground font-normal">
                                                                        {rot.origin_sow?.title || 'SOW Awal'}
                                                                    </span>
                                                                    <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                    <span>{rot.target_sow?.title || '-'}</span>
                                                                </div>
                                                            )}

                                                            {rot.rotation_type === 'combined' && (
                                                                <div className="space-y-1 text-xs">
                                                                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                                                                        <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_workplace?.name || 'Site Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span>{rot.target_workplace?.name || '-'}</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                                                                        <Briefcase className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-muted-foreground font-normal">
                                                                            {rot.origin_sow?.title || 'SOW Awal'}
                                                                        </span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span>{rot.target_sow?.title || '-'}</span>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </TableCell>

                                                        {/* Column 4: Period */}
                                                        <TableCell className="align-middle py-3 text-xs">
                                                            <div className="font-medium text-foreground">{rot.start_date}</div>
                                                            <div className="text-[11px] text-muted-foreground">
                                                                s/d {rot.end_date || 'Permanen'}
                                                            </div>
                                                        </TableCell>

                                                        {/* Column 5: Status */}
                                                        <TableCell className="align-middle py-3">
                                                            <RotationStatusBadge status={rot.status} />
                                                        </TableCell>

                                                        {/* Column 6: Ditugaskan Oleh */}
                                                        <TableCell className="align-middle text-right py-3 text-xs text-muted-foreground">
                                                            {rot.assigner?.name || 'Administrator'}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </div>

                                {historyRotations.meta && historyRotations.meta.last_page > 1 && (
                                    <div className="p-4 border-t">
                                        <Pagination links={historyRotations.links} meta={historyRotations.meta} />
                                    </div>
                                )}
                            </CardContent>
                        </TabsContent>
                    </Tabs>
                </Card>
            </div>
        </>
    );
}

RotationMonitoringIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Active & History Monitoring', href: '/rotations/monitoring' },
    ],
};
