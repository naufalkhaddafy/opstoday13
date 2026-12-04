import { Head, router } from '@inertiajs/react';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    Star,
    MessageSquarePlus,
    User,
    ShieldCheck,
    FileCheck,
    CheckCircle2,
    Clock,
    Search,
    Eye,
    ArrowRight,
    MapPin,
    Briefcase,
    UserCheck,
} from 'lucide-react';
import { BRAND_ICON_BOX } from '@/lib/brand';
import { RotationTypeBadge } from '@/components/rotations/RotationTypeBadge';
import { EvaluationRatingDialog } from '@/components/rotations/EvaluationRatingDialog';
import { EvaluationDetailDialog } from '@/components/rotations/EvaluationDetailDialog';
import { Pagination } from '@/components/shared/Pagination';
import type { RotationItem, EvaluatorRole } from '@/types/rotation';

interface EvaluationStats {
    total_count: number;
    needs_action_count: number;
    my_evaluated_count: number;
    has_feedback_count: number;
    pic_evaluated_count: number;
    waiting_pic_count: number;
    overall_avg: number;
}

interface PaginationMeta {
    current_page: number;
    from: number | null;
    last_page: number;
    links?: { url: string | null; label: string; active: boolean }[];
    path?: string;
    per_page: number;
    to: number | null;
    total: number;
}

interface PaginationLinks {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
}

interface EvaluationsIndexProps {
    rotations: {
        data: RotationItem[];
        meta?: PaginationMeta;
        links?: PaginationLinks;
    } | RotationItem[];
    stats?: EvaluationStats;
    filters?: {
        search?: string;
        rotation_type?: string;
        tab?: string;
    };
    currentUserRole: EvaluatorRole;
    currentUserId: number;
    isSuperAdmin?: boolean;
}

export default function RotationEvaluationsIndex({
    rotations,
    stats,
    filters = {},
    currentUserRole,
    currentUserId,
    isSuperAdmin = false,
}: EvaluationsIndexProps) {
    const rawList: RotationItem[] = Array.isArray(rotations) ? rotations : (rotations?.data || []);
    const paginationMeta = !Array.isArray(rotations) ? rotations?.meta : undefined;
    const paginationLinks = !Array.isArray(rotations) ? rotations?.links : undefined;

    const defaultTab = filters.tab || (isSuperAdmin ? 'all' : 'needs_action');
    const [activeTab, setActiveTab] = useState<string>(defaultTab);
    const [searchTerm, setSearchTerm] = useState<string>(filters.search || '');
    const [typeFilter, setTypeFilter] = useState<string>(filters.rotation_type || 'all');

    // Sync state when Inertia props update
    useEffect(() => {
        if (filters.tab) {
            setActiveTab(filters.tab);
        }
    }, [filters.tab]);

    // Dialog States
    const [selectedDetailRotation, setSelectedDetailRotation] = useState<RotationItem | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    const [selectedRatingRotation, setSelectedRatingRotation] = useState<RotationItem | null>(null);
    const [isRatingOpen, setIsRatingOpen] = useState(false);

    const applyServerFilters = useCallback(
        (nextTab: string, nextSearch: string, nextType: string) => {
            const query: Record<string, string> = {
                tab: nextTab,
            };
            if (nextSearch.trim()) query.search = nextSearch.trim();
            if (nextType && nextType !== 'all') query.rotation_type = nextType;

            router.get('/rotations/evaluations', query, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        []
    );

    // Debounced search
    useEffect(() => {
        const timeoutId = setTimeout(() => {
            if (searchTerm !== (filters.search || '')) {
                applyServerFilters(activeTab, searchTerm, typeFilter);
            }
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, filters.search, activeTab, typeFilter, applyServerFilters]);

    const handleTabChange = (val: string) => {
        setActiveTab(val);
        applyServerFilters(val, searchTerm, typeFilter);
    };

    const handleTypeFilterChange = (val: string) => {
        setTypeFilter(val);
        applyServerFilters(activeTab, searchTerm, val);
    };

    const getInitials = (name?: string) => {
        if (!name) return 'EN';
        const parts = name.trim().split(' ');
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const getRecommendationBadge = (rec?: string | null) => {
        switch (rec) {
            case 'extend':
                return (
                    <Badge
                        variant="outline"
                        className="border-blue-500/40 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 text-[11px] font-medium"
                    >
                        Perpanjang
                    </Badge>
                );
            case 'make_permanent':
                return (
                    <Badge
                        variant="outline"
                        className="border-emerald-600/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 text-[11px] font-medium"
                    >
                        Jadikan Permanen
                    </Badge>
                );
            case 'return_origin':
                return (
                    <Badge
                        variant="outline"
                        className="border-amber-500/40 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 text-[11px] font-medium"
                    >
                        Kembali ke Asal
                    </Badge>
                );
            case 'needs_training':
                return (
                    <Badge
                        variant="outline"
                        className="border-rose-500/40 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 text-[11px] font-medium"
                    >
                        Perlu Pelatihan
                    </Badge>
                );
            default:
                return null;
        }
    };

    // Helper functions for evaluation status
    const getEvalStatus = (rot: RotationItem) => {
        const engineerEval = rot.evaluations?.find((e) => e.evaluator_role === 'engineer');
        const reviewerEvals =
            rot.evaluations?.filter(
                (e) => e.evaluator_role === 'pic' || e.evaluator_role === 'supervisor' || e.evaluator_role === 'client'
            ) || [];
        const hasReviewerEval = reviewerEvals.length > 0;
        const hasMyEval = Boolean(rot.evaluations?.some((e) => e.evaluator_id === currentUserId));
        const responsiblePics = rot.responsible_pics || [];
        const isAssignedPic = responsiblePics.some((p) => p.id === currentUserId);
        const isOwner = rot.user_id === currentUserId;
        const canEvaluate = Boolean(rot.can_evaluate);

        const isMyActionRequired =
            !hasMyEval && canEvaluate && (isOwner || isAssignedPic);

        const scores: number[] = [];
        rot.evaluations?.forEach((ev) => {
            if (ev.average_score) scores.push(Number(ev.average_score));
        });
        const avgScore = scores.length > 0 ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;

        return {
            engineerEval,
            reviewerEvals,
            hasReviewerEval,
            hasMyEval,
            responsiblePics,
            isAssignedPic,
            isOwner,
            canEvaluate,
            isMyActionRequired,
            avgScore,
        };
    };

    const metrics = {
        totalCount: stats?.total_count ?? rawList.length,
        needsActionCount: stats?.needs_action_count ?? 0,
        myEvaluatedCount: stats?.my_evaluated_count ?? 0,
        hasFeedbackCount: stats?.has_feedback_count ?? 0,
        picEvaluatedCount: stats?.pic_evaluated_count ?? 0,
        waitingPicCount: stats?.waiting_pic_count ?? 0,
        overallAvg: stats?.overall_avg ?? 0,
    };

    const handleOpenDetail = (rotation: RotationItem) => {
        setSelectedDetailRotation(rotation);
        setIsDetailOpen(true);
    };

    const handleOpenRating = (rotation: RotationItem) => {
        setSelectedRatingRotation(rotation);
        setIsRatingOpen(true);
    };

    return (
        <>
            <Head title="Feedback & Evaluasi Rotasi Kerja" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Card className="hover:shadow-md transition-all border-l-4 border-l-amber-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">
                                        {isSuperAdmin ? 'Menunggu Feedback PIC' : 'Butuh Tindakan Saya'}
                                    </p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-amber-700 dark:text-amber-400">
                                        {isSuperAdmin ? metrics.waitingPicCount : metrics.needsActionCount}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        {isSuperAdmin ? 'Belum mendapat penilaian PIC' : 'Menunggu ulasan Anda'}
                                    </p>
                                </div>
                                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl text-amber-600">
                                    <Clock className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-all border-l-4 border-l-[#2E7D32]">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">
                                        {isSuperAdmin ? 'Sudah Dinilai PIC' : 'Sudah Saya Evaluasi'}
                                    </p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-emerald-800 dark:text-emerald-300">
                                        {isSuperAdmin ? metrics.picEvaluatedCount : metrics.myEvaluatedCount}
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        {isSuperAdmin ? 'Evaluasi & rekomendasi masuk' : 'Ulasan berhasil dikirim'}
                                    </p>
                                </div>
                                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl text-[#2E7D32]">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-md transition-all border-l-4 border-l-yellow-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs text-muted-foreground font-medium">Rata-rata Skor Total</p>
                                    <p className="text-2xl sm:text-3xl font-bold mt-1 text-foreground">
                                        {metrics.overallAvg ?? 0}
                                        <span className="text-xs font-normal text-muted-foreground ml-1">/ 5.0</span>
                                    </p>
                                    <p className="text-[11px] text-muted-foreground mt-1">
                                        Skor performa & adaptasi
                                    </p>
                                </div>
                                <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded-xl text-yellow-600">
                                    <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Card */}
                <Card className="border">
                    <CardHeader className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <FileCheck className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Feedback & Evaluation Hub</CardTitle>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    Penilaian kinerja teknis, adaptasi lapangan, dan catatan evaluasi dua arah ketaatan SOW.
                                </p>
                            </div>
                        </div>
                    </CardHeader>

                    {/* Dedicated Toolbar: Tabs & Search Filter */}
                    <div className="px-6 py-3 border-y bg-muted/15 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                        {/* Role-Adaptive Tabs */}
                        <Tabs
                            value={activeTab}
                            onValueChange={handleTabChange}
                            className="w-full md:w-auto"
                        >
                            {isSuperAdmin ? (
                                <TabsList className="grid grid-cols-3 w-full md:w-auto">
                                    <TabsTrigger value="all" className="text-xs flex items-center gap-1.5">
                                        <FileCheck className="h-3.5 w-3.5" />
                                        <span>Semua ({metrics.totalCount})</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="has_feedback" className="text-xs flex items-center gap-1.5">
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        <span>Hasil Masuk ({metrics.hasFeedbackCount})</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="waiting_pic" className="text-xs flex items-center gap-1.5 relative">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>Menunggu PIC</span>
                                        {metrics.waitingPicCount > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="ml-1 px-1.5 py-0 text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold"
                                            >
                                                {metrics.waitingPicCount}
                                            </Badge>
                                        )}
                                    </TabsTrigger>
                                </TabsList>
                            ) : (
                                <TabsList className="grid grid-cols-3 w-full md:w-auto">
                                    <TabsTrigger value="needs_action" className="text-xs flex items-center gap-1.5 relative">
                                        <Clock className="h-3.5 w-3.5" />
                                        <span>Butuh Tindakan</span>
                                        {metrics.needsActionCount > 0 && (
                                            <Badge
                                                variant="secondary"
                                                className="ml-1 px-1.5 py-0 text-[10px] bg-amber-500/15 text-amber-700 dark:text-amber-400 font-semibold"
                                            >
                                                {metrics.needsActionCount}
                                            </Badge>
                                        )}
                                    </TabsTrigger>
                                    <TabsTrigger value="evaluated" className="text-xs flex items-center gap-1.5">
                                        <MessageSquarePlus className="h-3.5 w-3.5" />
                                        <span>Sudah Dievaluasi ({metrics.myEvaluatedCount})</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="all" className="text-xs flex items-center gap-1.5">
                                        <FileCheck className="h-3.5 w-3.5" />
                                        <span>Semua ({metrics.totalCount})</span>
                                    </TabsTrigger>
                                </TabsList>
                            )}
                        </Tabs>

                        {/* Search & Select Type */}
                        <div className="flex items-center gap-2 w-full md:w-auto">
                            <div className="relative flex-1 md:w-64">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Cari engineer, PIC, site, atau SOW..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-8 h-9 text-xs"
                                />
                            </div>

                            <Select
                                value={typeFilter}
                                onValueChange={handleTypeFilterChange}
                            >
                                <SelectTrigger className="h-9 w-[150px] text-xs">
                                    <SelectValue placeholder="Tipe Rotasi" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Tipe</SelectItem>
                                    <SelectItem value="workplace">Workplace</SelectItem>
                                    <SelectItem value="job">Job Rotation</SelectItem>
                                    <SelectItem value="combined">Dual (Lokasi & SOW)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {/* Table Content */}
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader className="bg-muted/30">
                                    <TableRow>
                                        <TableHead className="w-[220px] text-xs">Engineer</TableHead>
                                        <TableHead className="text-xs">Tipe & Perpindahan</TableHead>
                                        <TableHead className="w-[175px] text-xs">Status Evaluasi</TableHead>
                                        <TableHead className="w-[155px] text-xs">Rekomendasi PIC</TableHead>
                                        <TableHead className="w-[120px] text-xs text-center">Skor Rata-rata</TableHead>
                                        <TableHead className="w-[160px] text-xs text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {rawList.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="h-44 text-center">
                                                <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1.5">
                                                    <FileCheck className="h-8 w-8 text-muted-foreground/40 mb-1" />
                                                    <p className="font-medium text-sm text-foreground">
                                                        {activeTab === 'needs_action'
                                                            ? 'Semua rotasi sudah Anda evaluasi'
                                                            : activeTab === 'waiting_pic'
                                                              ? 'Tidak ada rotasi yang menunggu penilaian PIC'
                                                              : 'Tidak ada data rotasi yang sesuai'}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground max-w-sm">
                                                        {activeTab === 'needs_action'
                                                            ? 'Bagus sekali! Tidak ada rotasi aktif yang sedang menunggu ulasan atau penilaian dari Anda.'
                                                            : 'Coba ubah filter pencarian atau beralih ke tab lainnya untuk melihat data.'}
                                                    </p>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        rawList.map((rot) => {
                                            const status = getEvalStatus(rot);

                                            return (
                                                <TableRow key={rot.id} className="hover:bg-muted/10 transition-colors">
                                                    {/* Column 1: Engineer Details */}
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

                                                    {/* Column 2: Transition & Route */}
                                                    <TableCell className="align-middle py-3">
                                                        <div className="space-y-1">
                                                            <div className="flex items-center gap-2">
                                                                <RotationTypeBadge type={rot.rotation_type} />
                                                                {rot.rotation_type === 'workplace' && (
                                                                    <span className="text-xs font-medium text-foreground flex items-center gap-1">
                                                                        <span>{rot.origin_workplace?.name || 'Site Awal'}</span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                                                            {rot.target_workplace?.name || '-'}
                                                                        </span>
                                                                    </span>
                                                                )}
                                                                {rot.rotation_type === 'job' && (
                                                                    <span className="text-xs font-medium text-foreground flex items-center gap-1">
                                                                        <span>{rot.origin_sow?.title || 'SOW Awal'}</span>
                                                                        <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                        <span className="text-blue-700 dark:text-blue-400 font-semibold">
                                                                            {rot.target_sow?.title || '-'}
                                                                        </span>
                                                                    </span>
                                                                )}
                                                                {rot.rotation_type === 'combined' && (
                                                                    <div className="flex flex-col text-xs font-medium text-foreground gap-0.5">
                                                                        <span className="flex items-center gap-1">
                                                                            <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                                                                            <span>{rot.origin_workplace?.name || 'Site Awal'}</span>
                                                                            <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                                                                {rot.target_workplace?.name || '-'}
                                                                            </span>
                                                                        </span>
                                                                        <span className="flex items-center gap-1">
                                                                            <Briefcase className="h-3 w-3 text-blue-600 shrink-0" />
                                                                            <span>{rot.origin_sow?.title || 'SOW Awal'}</span>
                                                                            <ArrowRight className="h-3 w-3 text-muted-foreground shrink-0" />
                                                                            <span className="text-blue-700 dark:text-blue-400 font-semibold">
                                                                                {rot.target_sow?.title || '-'}
                                                                            </span>
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                                                                <span>
                                                                    Mulai: {rot.start_date} s/d {rot.is_permanent ? 'Permanen' : (rot.end_date || '-')}
                                                                </span>
                                                                {status.responsiblePics.length > 0 && (
                                                                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                                                                        <UserCheck className="h-3 w-3 shrink-0" />
                                                                        PIC: {status.responsiblePics.map((p) => p.name).join(', ')}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    {/* Column 3: Progress Badges */}
                                                    <TableCell className="align-middle py-3">
                                                        <div className="space-y-1.5">
                                                            {/* Pill status */}
                                                            {status.hasMyEval ? (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] gap-1 font-medium"
                                                                >
                                                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                                                    Sudah Dievaluasi
                                                                </Badge>
                                                            ) : status.isMyActionRequired ? (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-amber-500/50 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 text-[11px] gap-1 font-medium"
                                                                >
                                                                    <Clock className="h-3.5 w-3.5 text-amber-500" />
                                                                    Butuh Tindakan
                                                                </Badge>
                                                            ) : status.hasReviewerEval ? (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-blue-500/40 text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 text-[11px] gap-1 font-medium"
                                                                >
                                                                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                                                                    Sudah Dinilai PIC
                                                                </Badge>
                                                            ) : status.responsiblePics.length === 0 ? (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-300 bg-rose-50/70 dark:bg-rose-950/30 text-[11px] gap-1 font-medium"
                                                                >
                                                                    <Clock className="h-3.5 w-3.5 text-rose-500" />
                                                                    PIC Belum Ditunjuk
                                                                </Badge>
                                                            ) : (
                                                                <Badge
                                                                    variant="outline"
                                                                    className="border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 text-[11px] gap-1 font-medium"
                                                                >
                                                                    <Clock className="h-3.5 w-3.5 text-slate-500" />
                                                                    Menunggu PIC
                                                                </Badge>
                                                            )}

                                                            {/* Mini Indicators for Engineer and PIC */}
                                                            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                                                                <div className="flex items-center gap-1.5">
                                                                    <User className="h-3 w-3 text-muted-foreground" />
                                                                    <span>Eng:</span>
                                                                    {status.engineerEval ? (
                                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                    ) : (
                                                                        <Clock className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                                                                    )}
                                                                </div>

                                                                <div className="flex items-center gap-1.5">
                                                                    <ShieldCheck className="h-3 w-3 text-muted-foreground" />
                                                                    <span>PIC:</span>
                                                                    {status.hasReviewerEval ? (
                                                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                                                    ) : (
                                                                        <Clock className="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </TableCell>

                                                    {/* Column 4: Rekomendasi PIC */}
                                                    <TableCell className="align-middle py-3">
                                                        {status.reviewerEvals.length > 0 ? (
                                                            <div className="flex flex-wrap gap-1">
                                                                {status.reviewerEvals.map((rev) => (
                                                                    <span key={rev.id}>
                                                                        {getRecommendationBadge(rev.recommendation) || (
                                                                            <span className="text-xs text-muted-foreground">-</span>
                                                                        )}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-muted-foreground">-</span>
                                                        )}
                                                    </TableCell>

                                                    {/* Column 5: Average Score */}
                                                    <TableCell className="align-middle text-center py-3">
                                                        {status.avgScore ? (
                                                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 font-bold text-xs">
                                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                                                <span>{status.avgScore}</span>
                                                                <span className="text-[10px] text-muted-foreground font-normal">/ 5</span>
                                                            </div>
                                                        ) : (
                                                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-muted/40 border border-border/50 text-muted-foreground font-medium text-xs">
                                                                <Star className="h-3.5 w-3.5 text-muted-foreground/40" />
                                                                <span>0</span>
                                                                <span className="text-[10px] text-muted-foreground/60 font-normal">/ 5</span>
                                                            </div>
                                                        )}
                                                    </TableCell>

                                                    {/* Column 6: Action Buttons */}
                                                    <TableCell className="align-middle text-right py-3">
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleOpenDetail(rot)}
                                                                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                                                                title="Lihat Detail Ulasan"
                                                            >
                                                                <Eye className="h-3.5 w-3.5 mr-1" />
                                                                Detail
                                                            </Button>

                                                            {status.canEvaluate && (
                                                                <Button
                                                                    size="sm"
                                                                    onClick={() => handleOpenRating(rot)}
                                                                    className={`h-8 px-2.5 text-xs text-white ${
                                                                        status.hasMyEval
                                                                            ? 'bg-slate-700 hover:bg-slate-800 dark:bg-slate-600'
                                                                            : 'bg-emerald-700 hover:bg-emerald-800'
                                                                    }`}
                                                                >
                                                                    <MessageSquarePlus className="h-3.5 w-3.5 mr-1" />
                                                                    {status.hasMyEval ? 'Ubah' : 'Beri Nilai'}
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        {paginationMeta && paginationMeta.last_page > 1 && paginationLinks && (
                            <div className="p-4 border-t">
                                <Pagination links={paginationLinks} meta={paginationMeta} />
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modal Dialog Beri / Edit Penilaian */}
            <EvaluationRatingDialog
                rotation={selectedRatingRotation}
                isOpen={isRatingOpen}
                onClose={() => setIsRatingOpen(false)}
                evaluatorRole={selectedRatingRotation?.my_evaluator_role || currentUserRole}
            />

            {/* Modal Dialog Detail Penilaian Lengkap */}
            <EvaluationDetailDialog
                rotation={selectedDetailRotation}
                isOpen={isDetailOpen}
                onClose={() => setIsDetailOpen(false)}
            />
        </>
    );
}

RotationEvaluationsIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Feedback & Evaluation', href: '/rotations/evaluations' },
    ],
};
