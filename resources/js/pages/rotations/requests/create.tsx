import { Head, Link, useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Save, Loader2, MapPin, Briefcase, Layers } from 'lucide-react';
import InputError from '@/components/input-error';
import {
    findOverlappingRotationRange,
    formatRotationRangeLabel,
    getLocalTodayIso,
} from '@/utils/rotation-date';
import type { Sow, Workplace, RotationType, BookedRotationRange } from '@/types/rotation';

interface CreateRequestProps {
    sows: Sow[] | { data: Sow[] };
    workplaces: Workplace[] | { data: Workplace[] };
    bookedDates?: BookedRotationRange[];
    currentUser: {
        id: number;
        name: string;
        employee_id?: string | null;
    };
}

export default function RotationRequestCreate({
    sows,
    workplaces,
    bookedDates = [],
    currentUser,
}: CreateRequestProps) {
    const sowList = Array.isArray(sows) ? sows : (sows?.data || []);
    const workplaceList = Array.isArray(workplaces) ? workplaces : (workplaces?.data || []);
    const todayIso = getLocalTodayIso();

    const { data, setData, post, processing, errors } = useForm({
        rotation_type: 'workplace' as RotationType,
        target_workplace_id: '',
        target_sow_id: '',
        start_date: '',
        reason: '',
    });

    const conflictingRange = findOverlappingRotationRange(bookedDates, data.start_date);
    const isPastDate = Boolean(data.start_date && data.start_date < todayIso);
    const dateClientError = isPastDate
        ? 'Tanggal mulai tidak boleh sebelum hari ini.'
        : conflictingRange
          ? `Anda sudah memiliki pengajuan atau rotasi aktif pada rentang tanggal ${formatRotationRangeLabel(conflictingRange)}. Silakan pilih tanggal lain.`
          : undefined;
    const startDateError = dateClientError || errors.start_date;

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (dateClientError) {
            return;
        }
        post('/rotations/requests');
    };

    return (
        <>
            <Head title="Buat Pengajuan Rotasi Baru" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4 max-w-4xl mx-auto w-full">
                <Card className="border">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div>
                            <CardTitle className="text-xl">Formulir Pengajuan Rotasi Kerja</CardTitle>
                            <CardDescription className="mt-1">
                                Pemohon: <span className="font-semibold text-foreground">{currentUser.name}</span> (NIK: {currentUser.employee_id || '-'})
                            </CardDescription>
                        </div>
                        <Button variant="outline" asChild size="sm">
                            <Link href="/rotations/requests">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                            </Link>
                        </Button>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            {/* Selector Tipe Rotasi */}
                            <div className="space-y-2">
                                <Label className="text-sm font-semibold">Jenis Rotasi yang Diharapkan</Label>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'workplace')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                                            data.rotation_type === 'workplace'
                                                ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-emerald-600'
                                                : 'border-border hover:bg-muted/30'
                                        }`}
                                    >
                                        <MapPin className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'workplace' ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Workplace Rotation</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Pindah penempatan lokasi/site fisik dengan lingkup tugas sejenis.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'job')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                                            data.rotation_type === 'job'
                                                ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-600'
                                                : 'border-border hover:bg-muted/30'
                                        }`}
                                    >
                                        <Briefcase className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'job' ? 'text-blue-700 dark:text-blue-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Job Rotation</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Alih fungsi tugas ke lingkup SOW baru di lokasi penempatan saat ini.
                                            </p>
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setData('rotation_type', 'combined')}
                                        className={`p-3.5 rounded-lg border text-left transition-all flex items-start gap-2.5 ${
                                            data.rotation_type === 'combined'
                                                ? 'border-purple-600 bg-purple-50/50 dark:bg-purple-950/30 ring-1 ring-purple-600'
                                                : 'border-border hover:bg-muted/30'
                                        }`}
                                    >
                                        <Layers className={`h-4.5 w-4.5 mt-0.5 ${data.rotation_type === 'combined' ? 'text-purple-700 dark:text-purple-400' : 'text-muted-foreground'}`} />
                                        <div>
                                            <div className="font-semibold text-xs sm:text-sm">Dual Rotation (Lokasi & SOW)</div>
                                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                                Pindah penempatan site fisik sekaligus alih lingkup peran tugas SOW baru.
                                            </p>
                                        </div>
                                    </button>
                                </div>
                                <InputError message={errors.rotation_type} />
                            </div>

                            {/* Pilihan Target Sesuai Tipe */}
                            {data.rotation_type === 'workplace' && (
                                <div className="space-y-2">
                                    <Label htmlFor="target_workplace_id" className="text-sm font-medium">
                                        Target Lokasi / Site Tujuan <span className="text-rose-500">*</span>
                                    </Label>
                                    <Select
                                        value={data.target_workplace_id}
                                        onValueChange={(val) => setData('target_workplace_id', val)}
                                    >
                                        <SelectTrigger id="target_workplace_id">
                                            <SelectValue placeholder="Pilih site/lokasi kerja yang dituju..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {workplaceList.map((wp) => (
                                                <SelectItem key={wp.id} value={String(wp.id)}>
                                                    {wp.name} ({wp.region_or_site || wp.code})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.target_workplace_id} />
                                </div>
                            )}

                            {data.rotation_type === 'job' && (
                                <div className="space-y-2">
                                    <Label htmlFor="target_sow_id" className="text-sm font-medium">
                                        Target SOW / Bidang Teknis Tujuan <span className="text-rose-500">*</span>
                                    </Label>
                                    <Select
                                        value={data.target_sow_id}
                                        onValueChange={(val) => setData('target_sow_id', val)}
                                    >
                                        <SelectTrigger id="target_sow_id">
                                            <SelectValue placeholder="Pilih lingkup SOW target..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sowList.map((sow) => (
                                                <SelectItem key={sow.id} value={String(sow.id)}>
                                                    {sow.title} ({sow.department || sow.code})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.target_sow_id} />
                                </div>
                            )}

                            {data.rotation_type === 'combined' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border bg-muted/10">
                                    <div className="space-y-2">
                                        <Label htmlFor="target_workplace_id" className="text-xs font-semibold uppercase text-emerald-700 dark:text-emerald-400">
                                            Target Lokasi / Site Tujuan <span className="text-rose-500">*</span>
                                        </Label>
                                        <Select
                                            value={data.target_workplace_id}
                                            onValueChange={(val) => setData('target_workplace_id', val)}
                                        >
                                            <SelectTrigger id="target_workplace_id">
                                                <SelectValue placeholder="Pilih site tujuan..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {workplaceList.map((wp) => (
                                                    <SelectItem key={wp.id} value={String(wp.id)}>
                                                        {wp.name} ({wp.region_or_site || wp.code})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError message={errors.target_workplace_id} />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="target_sow_id" className="text-xs font-semibold uppercase text-purple-700 dark:text-purple-400">
                                            Target SOW / Bidang Teknis <span className="text-rose-500">*</span>
                                        </Label>
                                        <Select
                                            value={data.target_sow_id}
                                            onValueChange={(val) => setData('target_sow_id', val)}
                                        >
                                            <SelectTrigger id="target_sow_id">
                                                <SelectValue placeholder="Pilih lingkup SOW target..." />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {sowList.map((sow) => (
                                                    <SelectItem key={sow.id} value={String(sow.id)}>
                                                        {sow.title} ({sow.department || sow.code})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError message={errors.target_sow_id} />
                                    </div>
                                </div>
                            )}

                            {/* Tanggal Mulai yang Diharapkan */}
                            <div className="space-y-2">
                                <Label htmlFor="start_date" className="text-sm font-medium">
                                    Perkiraan Tanggal Mulai Efektif yang Diharapkan
                                </Label>
                                <Input
                                    id="start_date"
                                    type="date"
                                    min={todayIso}
                                    value={data.start_date}
                                    onChange={(e) => setData('start_date', e.target.value)}
                                    aria-invalid={Boolean(startDateError)}
                                    className={`max-w-xs ${startDateError ? 'border-rose-500 focus-visible:ring-rose-500' : ''}`}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Opsional. Tanggal resmi akan ditentukan bersama supervisor operasional saat approval.
                                </p>
                                {bookedDates.length > 0 && (
                                    <p className="text-xs text-amber-700 dark:text-amber-400">
                                        Rentang tanggal dengan pengajuan / rotasi aktif:{' '}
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

                            {/* Alasan / Justifikasi Pengajuan */}
                            <div className="space-y-2">
                                <Label htmlFor="reason" className="text-sm font-medium">
                                    Alasan & Justifikasi Pengajuan <span className="text-rose-500">*</span>
                                </Label>
                                <Textarea
                                    id="reason"
                                    rows={4}
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    placeholder="Jelaskan latar belakang permohonan kepindahan lokasi atau rotasi peran teknis, riwayat pengalaman terkait, serta kesiapan Anda..."
                                    className="resize-none"
                                />
                                <InputError message={errors.reason} />
                            </div>

                            {/* Tombol Simpan Form (setelah garis pemisah) */}
                            <div className="flex justify-end pt-6 border-t mt-6">
                                <Button
                                    type="submit"
                                    disabled={processing || Boolean(dateClientError)}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Mengirimkan...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />
                                            Kirimkan Pengajuan Rotasi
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

RotationRequestCreate.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Rotation Requests', href: '/rotations/requests' },
        { title: 'Create', href: '/rotations/requests/create' },
    ],
};
