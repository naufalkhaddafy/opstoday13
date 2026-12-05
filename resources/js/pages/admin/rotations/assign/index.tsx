import { Head, Link, useForm } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Save, Loader2, MapPin, Briefcase, UserCheck, ShieldAlert, Layers } from 'lucide-react';
import InputError from '@/components/input-error';
import { SowComparisonCard } from '@/components/rotations/SowComparisonCard';
import { findOverlappingRotationRange, formatRotationRangeLabel } from '@/utils/rotation-date';
import type { Sow, Workplace, RotationType, SowCompatibilityResult, BookedRotationRange } from '@/types/rotation';

interface EngineerOption {
    id: number;
    name: string;
    employee_id?: string | null;
    company_name?: string | null;
    current_sow_id?: number | null;
    current_workplace_id?: number | null;
    booked_dates?: BookedRotationRange[];
}

interface AssignRotationSeed {
    id: number;
    user_id: number;
    status?: string;
    rotation_type?: string;
    origin_sow_id?: number | null;
    target_sow_id?: number | null;
    origin_workplace_id?: number | null;
    target_workplace_id?: number | null;
    start_date?: string | null;
    end_date?: string | null;
    is_permanent?: boolean;
    reason?: string | null;
}

interface AssignIndexProps {
    sows: Sow[] | { data: Sow[] };
    workplaces: Workplace[] | { data: Workplace[] };
    engineers: EngineerOption[];
    preselectedUserId?: number | null;
    preselectedRequest?: AssignRotationSeed | null;
    editingRotation?: AssignRotationSeed | null;
}

export default function AssignRotationIndex({
    sows,
    workplaces,
    engineers,
    preselectedUserId,
    preselectedRequest,
    editingRotation,
}: AssignIndexProps) {
    const sowList = Array.isArray(sows) ? sows : (sows?.data || []);
    const workplaceList = Array.isArray(workplaces) ? workplaces : (workplaces?.data || []);
    const sourceRotation = editingRotation || preselectedRequest;
    const isEditing = Boolean(editingRotation);

    const initialUserId = preselectedUserId
        ? String(preselectedUserId)
        : (sourceRotation?.user_id ? String(sourceRotation.user_id) : '');
    const initialEngineer = engineers.find((e) => String(e.id) === initialUserId);

        const { data, setData, post, put, processing, errors } = useForm({
            user_id: initialUserId,
        request_id: !isEditing && preselectedRequest?.id ? String(preselectedRequest.id) : '',
            rotation_type: (sourceRotation?.rotation_type || 'job') as RotationType,
            origin_sow_id: sourceRotation?.origin_sow_id
                ? String(sourceRotation.origin_sow_id)
                : initialEngineer?.current_sow_id
                    ? String(initialEngineer.current_sow_id)
                    : (sowList[0]?.id ? String(sowList[0].id) : ''),
        target_sow_id: sourceRotation?.target_sow_id ? String(sourceRotation.target_sow_id) : '',
            origin_workplace_id: sourceRotation?.origin_workplace_id
                ? String(sourceRotation.origin_workplace_id)
                : initialEngineer?.current_workplace_id
                    ? String(initialEngineer.current_workplace_id)
                    : (workplaceList[0]?.id ? String(workplaceList[0].id) : ''),
            target_workplace_id: sourceRotation?.target_workplace_id ? String(sourceRotation.target_workplace_id) : '',
            start_date: sourceRotation?.start_date || new Date().toISOString().split('T')[0],
            end_date: sourceRotation?.end_date || '',
            is_permanent: sourceRotation?.is_permanent || false,
            reason: sourceRotation?.reason || '',
            override_approved: false,
            override_reason: '',
        });

        const [compatibility, setCompatibility] = useState<SowCompatibilityResult | null>(null);
        const [evaluatingSow, setEvaluatingSow] = useState(false);

        const selectedOriginSow = sowList.find((s) => String(s.id) === data.origin_sow_id);
        const selectedTargetSow = sowList.find((s) => String(s.id) === data.target_sow_id);
        const selectedEngineer = engineers.find((e) => String(e.id) === data.user_id);
        const bookedDates = selectedEngineer?.booked_dates ?? [];

        const conflictingRange = findOverlappingRotationRange(
            bookedDates,
            data.start_date,
            data.end_date,
            data.is_permanent
        );
        const startDateClientError = conflictingRange
            ? `Engineer sudah memiliki pengajuan atau rotasi aktif pada rentang tanggal ${formatRotationRangeLabel(conflictingRange)}. Silakan pilih tanggal lain.`
            : undefined;
        const endDateClientError =
            !data.is_permanent && data.start_date && data.end_date && data.end_date <= data.start_date
                ? 'Tanggal selesai harus setelah tanggal mulai rotasi.'
                : undefined;
        const startDateError = startDateClientError || errors.start_date;
        const endDateError = endDateClientError || errors.end_date;

        const handleEngineerChange = (userId: string) => {
            const eng = engineers.find((e) => String(e.id) === userId);
            setData((prev) => ({
                ...prev,
                user_id: userId,
                origin_sow_id: eng?.current_sow_id ? String(eng.current_sow_id) : prev.origin_sow_id,
                origin_workplace_id: eng?.current_workplace_id ? String(eng.current_workplace_id) : prev.origin_workplace_id,
            }));
        };

        // Live SOW Compatibility Check (termasuk riwayat rotasi SOW engineer)
        useEffect(() => {
        if ((data.rotation_type === 'job' || data.rotation_type === 'combined') && data.origin_sow_id && data.target_sow_id) {
            setEvaluatingSow(true);
            fetch('/rotations/check-compatibility', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '',
                },
                body: JSON.stringify({
                    user_id: data.user_id ? Number(data.user_id) : null,
                    origin_sow_id: Number(data.origin_sow_id),
                    target_sow_id: Number(data.target_sow_id),
                }),
            })
                .then((res) => res.json())
                .then((result) => {
                    setCompatibility(result);
                    setEvaluatingSow(false);
                })
                .catch(() => {
                    setEvaluatingSow(false);
                });
        } else {
            setCompatibility(null);
        }
    }, [data.user_id, data.origin_sow_id, data.target_sow_id, data.rotation_type]);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (startDateClientError || endDateClientError) {
            return;
        }
        if (editingRotation) {
            put(`/admin/rotations/${editingRotation.id}`);
            return;
        }
        post('/admin/rotations/assign');
    };

    return (
        <>
            <Head title={isEditing ? 'Perbarui Penugasan Rotasi Aktif' : 'Penugasan Rotasi Kerja'} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4 max-w-4xl mx-auto w-full">
                <Card className="border">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div>
                            <CardTitle className="text-xl flex items-center gap-2">
                                <UserCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                                {isEditing
                                    ? 'Perbarui Penugasan Rotasi Aktif'
                                    : 'Penugasan Rotasi Kerja (Assign Rotation)'}
                            </CardTitle>
                            <CardDescription className="mt-1">
                                {isEditing
                                    ? 'Ubah penugasan aktif atau tingkatkan menjadi Dual Rotation (mis. menambahkan target SOW pada rotasi workplace yang berjalan).'
                                    : 'Tetapkan penugasan perpindahan site kerja atau rotasi peran/tugas dengan validasi kesesuaian SOW otomatis.'}
                            </CardDescription>
                        </div>
                        <Button variant="outline" asChild size="sm">
                            <Link href="/rotations/monitoring">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                            </Link>
                        </Button>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            <InputError message={(errors as Record<string, string>).request_id} />

                            {/* Pemilihan Engineer */}
                            <div className="space-y-2">
                                <Label htmlFor="user_id" className="text-sm font-semibold">
                                    Pilih Engineer yang Ditugaskan <span className="text-rose-500">*</span>
                                </Label>
                                <Select
                                    value={data.user_id}
                                    onValueChange={handleEngineerChange}
                                    disabled={Boolean(sourceRotation)}
                                >
                                    <SelectTrigger id="user_id">
                                        <SelectValue placeholder="Pilih nama atau NIK engineer..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {engineers.map((eng) => (
                                            <SelectItem key={eng.id} value={String(eng.id)}>
                                                {eng.name} ({eng.employee_id || '-'} • {eng.company_name || 'Engineer'})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={errors.user_id} />
                            </div>

                            {/* Jenis Rotasi: Workplace vs Job Rotation vs Combined */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold">Jenis Penugasan Rotasi</Label>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'workplace')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${data.rotation_type === 'workplace'
                                                ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-emerald-600'
                                                : 'border-border hover:bg-muted/30'
                                            }`}
                                    >
                                        <MapPin className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'workplace' ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Workplace Rotation</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Rotasi perpindahan site/lokasi fisik kerja tanpa pergantian SOW.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'job')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${data.rotation_type === 'job'
                                                ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-600'
                                                : 'border-border hover:bg-muted/30'
                                            }`}
                                    >
                                        <Briefcase className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'job' ? 'text-blue-700 dark:text-blue-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Job Rotation</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Rotasi alih fungsi tugas teknis dan lingkup tanggung jawab SOW baru.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'combined')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${data.rotation_type === 'combined'
                                                ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600'
                                                : 'border-border hover:bg-muted/30'
                                            }`}
                                    >
                                        <Layers className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'combined' ? 'text-purple-700 dark:text-purple-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Dual Rotation (Lokasi & SOW)</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Pindah penempatan site kerja sekaligus alih peran ke SOW baru.
                                            </p>
                                        </div>
                                    </button>
                                </div>
                                <InputError message={errors.rotation_type} />
                            </div>

                            {/* Section Workplace (ditampilkan jika Workplace atau Combined) */}
                            {(data.rotation_type === 'workplace' || data.rotation_type === 'combined') && (
                                <div className="space-y-3">
                                    {data.rotation_type === 'combined' && (
                                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                                            <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                                            1. Penempatan Lokasi / Site Kerja
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border bg-muted/10">
                                        <div className="space-y-2">
                                            <Label htmlFor="origin_workplace_id" className="text-xs font-semibold uppercase text-muted-foreground">
                                                Lokasi / Site Asal (Saat Ini)
                                            </Label>
                                            <Select
                                                value={data.origin_workplace_id}
                                                onValueChange={(val) => setData('origin_workplace_id', val)}
                                            >
                                                <SelectTrigger id="origin_workplace_id">
                                                    <SelectValue placeholder="Pilih site asal..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {workplaceList.map((wp) => (
                                                        <SelectItem key={wp.id} value={String(wp.id)}>
                                                            {wp.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError message={errors.origin_workplace_id} />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="target_workplace_id" className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                                                Target Lokasi Baru <span className="text-rose-500">*</span>
                                            </Label>
                                            <Select
                                                value={data.target_workplace_id}
                                                onValueChange={(val) => setData('target_workplace_id', val)}
                                            >
                                                <SelectTrigger id="target_workplace_id">
                                                    <SelectValue placeholder="Pilih target lokasi penugasan..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {workplaceList.map((wp) => (
                                                        <SelectItem key={wp.id} value={String(wp.id)}>
                                                            {wp.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError message={errors.target_workplace_id} />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Section SOW & Validasi Gap (ditampilkan jika Job atau Combined) */}
                            {(data.rotation_type === 'job' || data.rotation_type === 'combined') && (
                                <div className="space-y-4">
                                    {data.rotation_type === 'combined' && (
                                        <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 pt-1">
                                            <Briefcase className="h-3.5 w-3.5 text-blue-600" />
                                            2. Penugasan Peran & Kualifikasi SOW
                                        </div>
                                    )}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border bg-muted/10">
                                        <div className="space-y-2">
                                            <Label htmlFor="origin_sow_id" className="text-xs font-semibold uppercase text-muted-foreground">
                                                SOW Asal (Penugasan Aktif)
                                            </Label>
                                            <Select
                                                value={data.origin_sow_id}
                                                onValueChange={(val) => setData('origin_sow_id', val)}
                                            >
                                                <SelectTrigger id="origin_sow_id">
                                                    <SelectValue placeholder="Pilih SOW asal..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {sowList.map((sow) => (
                                                        <SelectItem key={sow.id} value={String(sow.id)}>
                                                            {sow.title} ({sow.code})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError message={errors.origin_sow_id} />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="target_sow_id" className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-400">
                                                Target SOW Baru <span className="text-rose-500">*</span>
                                            </Label>
                                            <Select
                                                value={data.target_sow_id}
                                                onValueChange={(val) => setData('target_sow_id', val)}
                                            >
                                                <SelectTrigger id="target_sow_id">
                                                    <SelectValue placeholder="Pilih SOW penugasan target..." />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {sowList.map((sow) => (
                                                        <SelectItem key={sow.id} value={String(sow.id)}>
                                                            {sow.title} ({sow.code})
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <InputError message={errors.target_sow_id} />
                                        </div>
                                    </div>

                                    {/* Interactive SOW Comparison Card */}
                                    <SowComparisonCard
                                        originSow={selectedOriginSow}
                                        targetSow={selectedTargetSow}
                                        compatibility={compatibility}
                                        loading={evaluatingSow}
                                    />

                                    {/* Mismatch Override Options */}
                                    {compatibility && (compatibility.status === 'mismatch' || compatibility.status === 'gap_detected') && (
                                        <div className="rounded-lg border border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/30 p-4 space-y-3">
                                            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold text-sm">
                                                <ShieldAlert className="h-4 w-4 text-amber-600" />
                                                Persetujuan Khusus / Supervisor Override
                                            </div>
                                            <div className="flex items-start space-x-2">
                                                <Checkbox
                                                    id="override_approved"
                                                    checked={data.override_approved}
                                                    onCheckedChange={(checked) => setData('override_approved', Boolean(checked))}
                                                />
                                                <label
                                                    htmlFor="override_approved"
                                                    className="text-xs text-muted-foreground leading-snug cursor-pointer"
                                                >
                                                    Saya menyetujui penugasan rotasi ini meskipun terdapat gap keahlian, dan bertanggung jawab atas pendampingan kerja.
                                                </label>
                                            </div>
                                            {data.override_approved && (
                                                <div className="space-y-1.5 pt-1">
                                                    <Label htmlFor="override_reason" className="text-xs font-medium">
                                                        Justifikasi & Rencana Pelatihan / Mentoring <span className="text-rose-500">*</span>
                                                    </Label>
                                                    <Textarea
                                                        id="override_reason"
                                                        rows={2}
                                                        value={data.override_reason}
                                                        onChange={(e) => setData('override_reason', e.target.value)}
                                                        placeholder="Jelaskan program pendampingan, rencana training 2 minggu pertama, atau supervisor pendamping..."
                                                        className="text-xs resize-none"
                                                    />
                                                    <InputError message={errors.override_reason} />
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Periode Rotasi */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="start_date" className="text-sm font-medium">
                                        Tanggal Mulai Efektif <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="start_date"
                                        type="date"
                                        value={data.start_date}
                                        onChange={(e) => setData('start_date', e.target.value)}
                                        aria-invalid={Boolean(startDateError)}
                                        className={startDateError ? 'border-rose-500 focus-visible:ring-rose-500' : ''}
                                    />
                                    {bookedDates.length > 0 && (
                                        <p className="text-xs text-amber-700 dark:text-amber-400">
                                            Rentang tanggal terpakai engineer:{' '}
                                            {bookedDates
                                                .slice(0, 5)
                                                .map((item) => formatRotationRangeLabel(item))
                                                .join(', ')}
                                            {bookedDates.length > 5
                                                ? ` (+${bookedDates.length - 5} lainnya)`
                                                : ''}
                                        </p>
                                    )}
                                    <InputError message={startDateError} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="end_date" className="text-sm font-medium">
                                        Tanggal Selesai Masa Rotasi {!data.is_permanent && <span className="text-rose-500">*</span>}
                                    </Label>
                                    <Input
                                        id="end_date"
                                        type="date"
                                        min={data.start_date || undefined}
                                        disabled={data.is_permanent}
                                        value={data.end_date}
                                        onChange={(e) => setData('end_date', e.target.value)}
                                        aria-invalid={Boolean(endDateError)}
                                        className={endDateError ? 'border-rose-500 focus-visible:ring-rose-500' : ''}
                                    />
                                    <div className="flex items-center space-x-2 pt-1">
                                        <Checkbox
                                            id="is_permanent"
                                            checked={data.is_permanent}
                                            onCheckedChange={(checked) => setData('is_permanent', Boolean(checked))}
                                        />
                                        <label
                                            htmlFor="is_permanent"
                                            className="text-xs text-muted-foreground font-medium cursor-pointer"
                                        >
                                            Penugasan Permanen (Tanpa Batas Waktu Rotasi)
                                        </label>
                                    </div>
                                    <InputError message={endDateError} />
                                </div>
                            </div>

                            {/* Catatan Tambahan Penugasan */}
                            <div className="space-y-2">
                                <Label htmlFor="reason" className="text-sm font-medium">
                                    Catatan / Instruksi Kerja Penugasan
                                </Label>
                                <Textarea
                                    id="reason"
                                    rows={3}
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    placeholder="Tuliskan target operasional awal, kontak person PIC site tujuan, atau catatan rotasi..."
                                    className="resize-none text-sm"
                                />
                                <InputError message={errors.reason} />
                            </div>

                            {/* Tombol Simpan Form */}
                            <div className="flex justify-end pt-6 border-t mt-6">
                                <Button
                                    type="submit"
                                    disabled={processing || Boolean(startDateClientError) || Boolean(endDateClientError)}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            {isEditing ? 'Menyimpan Perubahan...' : 'Menyimpan Penugasan...'}
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />
                                            {isEditing ? 'Simpan Perubahan Rotasi' : 'Tetapkan Penugasan Rotasi'}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

AssignRotationIndex.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Assign Rotation', href: '/admin/rotations/assign' },
    ],
};
