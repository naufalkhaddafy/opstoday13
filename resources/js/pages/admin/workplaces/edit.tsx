import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import InputError from '@/components/input-error';
import { PicAssignmentSection } from '@/components/rotations/PicAssignmentSection';
import type { Workplace, PicUserOption } from '@/types/rotation';

interface WorkplaceEditProps {
    workplace: Workplace;
    picUsers: PicUserOption[];
}

export default function WorkplaceEdit({ workplace, picUsers = [] }: WorkplaceEditProps) {
    const { data, setData, put, processing, errors } = useForm({
        code: workplace.code || '',
        name: workplace.name || '',
        region_or_site: workplace.region_or_site || '',
        pic_user_id: workplace.pic_user_id ? String(workplace.pic_user_id) : '',
        is_active: Boolean(workplace.is_active),
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/workplaces/${workplace.id}`);
    };

    return (
        <>
            <Head title={`Edit Lokasi Kerja - ${workplace.code}`} />

            <div className="flex h-full flex-1 flex-col gap-4 p-4 max-w-4xl mx-auto w-full">
                <Card className="border">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div>
                            <CardTitle className="text-xl">Edit Master Lokasi Kerja</CardTitle>
                            <CardDescription className="mt-1">
                                Perbarui informasi lokasi kerja <strong>{workplace.name}</strong> ({workplace.code}).
                            </CardDescription>
                        </div>
                        <Button variant="outline" asChild size="sm">
                            <Link href="/admin/workplaces">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                            </Link>
                        </Button>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Kode Site */}
                                <div className="space-y-2">
                                    <Label htmlFor="code" className="text-sm font-medium">
                                        Kode Lokasi / Site <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="code"
                                        type="text"
                                        value={data.code}
                                        onChange={(e) => setData('code', e.target.value)}
                                        placeholder="Contoh: SITE-SGT"
                                        className="font-mono uppercase"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Kode unik identifikasi site (otomatis diubah ke huruf kapital).
                                    </p>
                                    <InputError message={errors.code} />
                                </div>

                                {/* Wilayah / Area */}
                                <div className="space-y-2">
                                    <Label htmlFor="region_or_site" className="text-sm font-medium">
                                        Wilayah / Area Operasional
                                    </Label>
                                    <Input
                                        id="region_or_site"
                                        type="text"
                                        value={data.region_or_site}
                                        onChange={(e) => setData('region_or_site', e.target.value)}
                                        placeholder="Contoh: Kalimantan Timur"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Informasi provinsi, pulau, atau region penempatan.
                                    </p>
                                    <InputError message={errors.region_or_site} />
                                </div>
                            </div>

                            {/* Nama Lokasi / Site */}
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-sm font-medium">
                                    Nama Lengkap Lokasi Kerja <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="name"
                                    type="text"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Contoh: Site Sangatta Coal Mine Base"
                                />
                                <InputError message={errors.name} />
                            </div>

                            {/* Penanggung Jawab / PIC */}
                            <PicAssignmentSection
                                picUsers={picUsers}
                                picUserId={data.pic_user_id}
                                onPicUserChange={(val) => setData('pic_user_id', val)}
                                error={errors.pic_user_id}
                                entityLabel="Lokasi Kerja"
                            />

                            {/* Status Aktif */}
                            <div className="flex items-start space-x-2 pt-2">
                                <Checkbox
                                    id="is_active"
                                    checked={data.is_active}
                                    onCheckedChange={(checked) => setData('is_active', Boolean(checked))}
                                />
                                <div className="space-y-0.5 leading-none">
                                    <label
                                        htmlFor="is_active"
                                        className="text-sm font-medium cursor-pointer"
                                    >
                                        Status Lokasi Aktif
                                    </label>
                                    <p className="text-xs text-muted-foreground">
                                        Hanya lokasi berstatus aktif yang dapat dipilih dalam formulir penugasan dan rotasi kerja.
                                    </p>
                                </div>
                            </div>

                            {/* Tombol Simpan Form */}
                            <div className="flex justify-end pt-6 border-t mt-6">
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="bg-emerald-700 hover:bg-emerald-800 text-white"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Menyimpan Perubahan...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="mr-2 h-4 w-4" />
                                            Simpan Perubahan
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

WorkplaceEdit.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Master Lokasi Kerja', href: '/admin/workplaces' },
        { title: 'Edit', href: '#' },
    ],
};
