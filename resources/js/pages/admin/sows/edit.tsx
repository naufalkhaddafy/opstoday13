import { Head, Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { ArrowLeft, Save, Loader2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import InputError from '@/components/input-error';
import { PicAssignmentSection } from '@/components/rotations/PicAssignmentSection';
import type { Sow, PicUserOption } from '@/types/rotation';

interface SowEditProps {
    sow: Sow;
    picUsers: PicUserOption[];
}

export default function SowEdit({ sow, picUsers = [] }: SowEditProps) {
    const { data, setData, put, processing, errors } = useForm({
        code: sow.code || '',
        title: sow.title || '',
        department: sow.department || '',
        pic_user_id: sow.pic_user_id ? String(sow.pic_user_id) : '',
        required_skills: (sow.required_skills || []) as string[],
        is_active: Boolean(sow.is_active),
    });

    const [skillInput, setSkillInput] = useState('');

    const addSkill = () => {
        const trimmed = skillInput.trim();
        if (trimmed && !data.required_skills.includes(trimmed)) {
            setData('required_skills', [...data.required_skills, trimmed]);
            setSkillInput('');
        }
    };

    const removeSkill = (indexToRemove: number) => {
        setData(
            'required_skills',
            data.required_skills.filter((_, idx) => idx !== indexToRemove)
        );
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addSkill();
        }
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        put(`/admin/sows/${sow.id}`);
    };

    return (
        <>
            <Head title={`Edit SOW - ${sow.code}`} />

            <div className="flex h-full flex-1 flex-col gap-4 p-4 max-w-4xl mx-auto w-full">
                <Card className="border">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                        <div>
                            <CardTitle className="text-xl">Edit Master Data SOW</CardTitle>
                            <CardDescription className="mt-1">
                                Perbarui informasi peran teknis <strong>{sow.title}</strong> ({sow.code}).
                            </CardDescription>
                        </div>
                        <Button variant="outline" asChild size="sm">
                            <Link href="/admin/sows">
                                <ArrowLeft className="mr-2 h-4 w-4" /> Kembali
                            </Link>
                        </Button>
                    </CardHeader>

                    <CardContent>
                        <form onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Kode SOW */}
                                <div className="space-y-2">
                                    <Label htmlFor="code" className="text-sm font-medium">
                                        Kode SOW <span className="text-rose-500">*</span>
                                    </Label>
                                    <Input
                                        id="code"
                                        type="text"
                                        value={data.code}
                                        onChange={(e) => setData('code', e.target.value)}
                                        placeholder="Contoh: SOW-MECH-01"
                                        className="font-mono uppercase"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Kode unik identifikasi peran teknis (otomatis diubah ke huruf kapital).
                                    </p>
                                    <InputError message={errors.code} />
                                </div>

                                {/* Departemen / Divisi */}
                                <div className="space-y-2">
                                    <Label htmlFor="department" className="text-sm font-medium">
                                        Departemen / Divisi Teknis
                                    </Label>
                                    <Input
                                        id="department"
                                        type="text"
                                        value={data.department}
                                        onChange={(e) => setData('department', e.target.value)}
                                        placeholder="Contoh: Mechanical Maintenance"
                                    />
                                    <p className="text-[11px] text-muted-foreground">
                                        Unit kerja atau divisi yang menaungi lingkup SOW ini.
                                    </p>
                                    <InputError message={errors.department} />
                                </div>
                            </div>

                            {/* Judul / Lingkup Peran SOW */}
                            <div className="space-y-2">
                                <Label htmlFor="title" className="text-sm font-medium">
                                    Judul Peran / Lingkup SOW <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="title"
                                    type="text"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="Contoh: Senior Mechanical Technician"
                                />
                                <InputError message={errors.title} />
                            </div>

                            {/* Penanggung Jawab / PIC */}
                            <PicAssignmentSection
                                picUsers={picUsers}
                                picUserId={data.pic_user_id}
                                onPicUserChange={(val) => setData('pic_user_id', val)}
                                error={errors.pic_user_id}
                                entityLabel="SOW"
                            />

                            {/* Required Skills Tag Manager */}
                            <div className="space-y-2">
                                <Label htmlFor="skill_input" className="text-sm font-medium">
                                    Daftar Kompetensi / Keahlian Wajib (Required Skills)
                                </Label>
                                <div className="flex gap-2">
                                    <Input
                                        id="skill_input"
                                        type="text"
                                        value={skillInput}
                                        onChange={(e) => setSkillInput(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        placeholder="Ketik nama skill/sertifikasi lalu tekan Enter atau tombol Tambah..."
                                        className="flex-1"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={addSkill}
                                        disabled={!skillInput.trim()}
                                    >
                                        <Plus className="h-4 w-4 mr-1" /> Tambah
                                    </Button>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    Daftar keahlian ini akan digunakan oleh sistem untuk menganalisis kesenjangan (*skill gap*) saat engineer dirotasi ke SOW ini.
                                </p>

                                {/* Skills Chips List */}
                                <div className="p-3 rounded-lg border bg-muted/15 min-h-[52px] flex flex-wrap gap-2 items-center">
                                    {data.required_skills.length === 0 ? (
                                        <span className="text-xs text-muted-foreground italic">
                                            Belum ada skill yang ditambahkan. Ketik di atas untuk menambahkan.
                                        </span>
                                    ) : (
                                        data.required_skills.map((skill, idx) => (
                                            <Badge
                                                key={idx}
                                                variant="secondary"
                                                className="px-2.5 py-1 text-xs bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-900 flex items-center gap-1.5"
                                            >
                                                <span>{skill}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeSkill(idx)}
                                                    className="hover:text-rose-600 rounded-full p-0.5 transition-colors"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        ))
                                    )}
                                </div>
                                <InputError message={errors.required_skills} />
                            </div>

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
                                        Status SOW Aktif
                                    </label>
                                    <p className="text-xs text-muted-foreground">
                                        Hanya SOW berstatus aktif yang dapat dipilih dalam formulir pengajuan dan penugasan rotasi.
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

SowEdit.layout = {
    breadcrumbs: [
        { title: 'Operational', href: '/rotations/monitoring' },
        { title: 'Master SOW', href: '/admin/sows' },
        { title: 'Edit', href: '#' },
    ],
};
