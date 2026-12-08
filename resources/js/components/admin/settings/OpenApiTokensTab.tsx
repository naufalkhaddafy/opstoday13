import { Link, router, useForm } from '@inertiajs/react';
import { format } from 'date-fns';
import {
    BookOpen,
    Check,
    Copy,
    KeyRound,
    Loader2,
    Plus,
    Power,
    ShieldAlert,
    Terminal,
    Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type {
    ApiCompanyOption,
    ApiTokenItem,
    NewApiTokenFlash,
} from '@/types/api-token';

interface OpenApiTokensTabProps {
    tokens: ApiTokenItem[];
    companies: ApiCompanyOption[];
}

const ABILITY_OPTIONS = [
    {
        value: 'engineers:read',
        label: 'engineers:read',
        description: 'Daftar profil kerja engineer',
    },
    {
        value: 'tickets:read',
        label: 'tickets:read',
        description: 'Record & ringkasan tiket engineer',
    },
    {
        value: 'attendance:read',
        label: 'attendance:read',
        description: 'Record & ringkasan absensi harian engineer',
    },
    {
        value: 'daily-activities:read',
        label: 'daily-activities:read',
        description: 'Membaca daftar & detail log aktivitas harian engineer',
    },
    {
        value: 'daily-activities:write',
        label: 'daily-activities:write',
        description: 'Menambahkan log aktivitas harian (single / batch) via API',
    },
];

function formatDateTime(value: string | null): string {
    if (!value) {
        return '-';
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return '-';
    }

    return format(parsed, 'dd MMM yyyy HH:mm');
}

export function OpenApiTokensTab({ tokens, companies }: OpenApiTokensTabProps) {
    const [createOpen, setCreateOpen] = useState(false);
    const [revealedToken, setRevealedToken] = useState<NewApiTokenFlash | null>(null);
    const [copied, setCopied] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<ApiTokenItem | null>(null);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState(false);

    const { data, setData, post, transform, processing, errors, reset, clearErrors } = useForm<{
        name: string;
        abilities: string[];
        company_id: string;
        expires_at: string;
    }>({
        name: '',
        abilities: ['engineers:read', 'tickets:read', 'attendance:read'],
        company_id: 'all',
        expires_at: '',
    });

    useEffect(() => {
        return router.on('flash', (event) => {
            const flash = (event as CustomEvent).detail?.flash;
            const newToken = flash?.new_api_token as NewApiTokenFlash | undefined;

            if (newToken?.plain_text_token) {
                setRevealedToken(newToken);
                setCopied(false);
            }
        });
    }, []);

    const handleCloseCreate = (nextOpen: boolean) => {
        if (processing) {
            return;
        }

        if (!nextOpen) {
            clearErrors();
            reset();
        }

        setCreateOpen(nextOpen);
    };

    const toggleAbility = (ability: string, checked: boolean) => {
        setData(
            'abilities',
            checked
                ? Array.from(new Set([...data.abilities, ability]))
                : data.abilities.filter((a) => a !== ability)
        );
    };

    const submitCreate = () => {
        transform((form) => ({
            name: form.name,
            abilities: form.abilities,
            company_id: form.company_id === 'all' ? null : Number(form.company_id),
            expires_at: form.expires_at || null,
        }));

        post('/admin/api-tokens', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setCreateOpen(false);
            },
        });
    };

    const handleCopy = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    const handleToggleActive = (token: ApiTokenItem) => {
        if (togglingId !== null) {
            return;
        }

        router.patch(
            `/admin/api-tokens/${token.id}/toggle`,
            {},
            {
                preserveScroll: true,
                onStart: () => setTogglingId(token.id),
                onFinish: () => setTogglingId(null),
            }
        );
    };

    const executeDelete = () => {
        if (!deleteTarget || deleting) {
            return;
        }

        router.delete(`/admin/api-tokens/${deleteTarget.id}`, {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://domain-anda';

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-emerald-600/30 bg-emerald-500/5 p-4 sm:flex-row sm:items-center">
                <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                        <KeyRound className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                        Open API Bearer Token (Automation)
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Buat token Bearer untuk integrasi automation mengambil data JSON record tiket &amp; absensi berbasis engineer dengan filter tanggal atau bulan/tahun.
                    </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" asChild>
                        <Link href="/admin/api-docs">
                            <BookOpen className="mr-1.5 h-4 w-4" />
                            Dokumentasi &amp; Uji Coba
                        </Link>
                    </Button>
                    <Button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="bg-emerald-700 text-white hover:bg-emerald-800"
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        Buat Bearer Token
                    </Button>
                </div>
            </div>

            {revealedToken && (
                <div className="space-y-2.5 rounded-lg border border-amber-500/50 bg-amber-500/10 p-4">
                    <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                        <div>
                            <p className="font-semibold">
                                Salin Bearer Token sekarang ({revealedToken.name})
                            </p>
                            <p className="mt-0.5">
                                Token asli ini hanya ditampilkan <strong>satu kali</strong> demi keamanan dan tidak dapat dilihat kembali setelah halaman dimuat ulang.
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <code className="flex-1 overflow-x-auto rounded border bg-background px-3 py-2 font-mono text-xs text-foreground">
                            {revealedToken.plain_text_token}
                        </code>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopy(revealedToken.plain_text_token)}
                            className="shrink-0"
                        >
                            {copied ? (
                                <>
                                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                                    Tersalin
                                </>
                            ) : (
                                <>
                                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                                    Salin Token
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow className="bg-muted/40">
                            <TableHead>Nama &amp; Prefix</TableHead>
                            <TableHead>Hak Akses (Scopes)</TableHead>
                            <TableHead>Cakupan Perusahaan</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Terakhir Dipakai</TableHead>
                            <TableHead className="text-right">Aksi</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {tokens.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                                    Belum ada Bearer token API yang dibuat.
                                </TableCell>
                            </TableRow>
                        ) : (
                            tokens.map((token) => (
                                <TableRow key={token.id}>
                                    <TableCell className="align-middle">
                                        <div className="text-sm font-medium text-foreground">{token.name}</div>
                                        <div className="font-mono text-xs text-muted-foreground">
                                            {token.token_prefix}••••••••
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-middle">
                                        <div className="flex flex-wrap gap-1">
                                            {token.abilities.map((ab) => (
                                                <Badge key={ab} variant="secondary" className="font-mono text-[11px]">
                                                    {ab}
                                                </Badge>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="align-middle text-xs">
                                        {token.company ? token.company.name : 'Semua Perusahaan'}
                                    </TableCell>
                                    <TableCell className="align-middle">
                                        {token.is_expired ? (
                                            <Badge variant="outline" className="border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400">
                                                Kedaluwarsa
                                            </Badge>
                                        ) : token.is_active ? (
                                            <Badge variant="outline" className="border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400">
                                                Aktif
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300">
                                                Nonaktif
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="align-middle text-xs text-muted-foreground">
                                        <div>{formatDateTime(token.last_used_at)}</div>
                                        {token.last_used_ip && (
                                            <div className="font-mono text-[11px]">{token.last_used_ip}</div>
                                        )}
                                    </TableCell>
                                    <TableCell className="align-middle text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={togglingId === token.id || token.is_expired}
                                                onClick={() => handleToggleActive(token)}
                                                className="h-8 px-2.5 text-xs"
                                            >
                                                <Power className="mr-1 h-3.5 w-3.5" />
                                                {token.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setDeleteTarget(token)}
                                                className="h-8 border-rose-500/40 px-2 text-xs text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                                                aria-label={`Hapus token ${token.name}`}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
                <h4 className="flex items-center gap-2 text-sm font-semibold">
                    <Terminal className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    Panduan Endpoint Automation (JSON)
                </h4>
                <div className="grid grid-cols-1 gap-3 text-xs md:grid-cols-2">
                    <div className="space-y-1.5 rounded-md border bg-background p-3">
                        <p className="font-semibold text-foreground">1. Engineer-Based JSON (Gabungan Tiket &amp; Absensi)</p>
                        <code className="block break-all font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                            GET {origin}/api/v1/engineers/records?year=2026&amp;month=12
                        </code>
                        <code className="block break-all font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                            GET {origin}/api/v1/engineers/&#123;id_atau_employee_id&#125;/records?date_from=2026-12-01&amp;date_to=2026-12-06
                        </code>
                    </div>
                    <div className="space-y-1.5 rounded-md border bg-background p-3">
                        <p className="font-semibold text-foreground">2. Endpoint Terpisah &amp; Filter Tanggal / Bulan</p>
                        <code className="block break-all font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                            GET {origin}/api/v1/tickets?date=2026-12-06
                        </code>
                        <code className="block break-all font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                            GET {origin}/api/v1/attendance?year=2026&amp;month=12
                        </code>
                    </div>
                </div>
                <pre className="overflow-x-auto rounded-md border bg-background p-3 font-mono text-[11px] text-muted-foreground">
{`curl -H "Authorization: Bearer <TOKEN_ANDA>" \\
     "${origin}/api/v1/engineers/records?year=2026&month=12"`}
                </pre>
            </div>

            <Dialog open={createOpen} onOpenChange={handleCloseCreate}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <KeyRound className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                            Buat API Bearer Token
                        </DialogTitle>
                        <DialogDescription>
                            Token digunakan pada header <span className="font-mono">Authorization: Bearer</span> oleh skrip automation Anda.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="token-name">Nama Integrasi</Label>
                            <Input
                                id="token-name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Misal: n8n Monthly Sync / PowerBI Report"
                            />
                            <InputError message={errors.name} />
                        </div>

                        <div className="space-y-2">
                            <Label>Hak Akses API (Scopes)</Label>
                            <div className="space-y-2 rounded-md border bg-muted/20 p-3">
                                {ABILITY_OPTIONS.map((opt) => (
                                    <div key={opt.value} className="flex items-start space-x-2">
                                        <Checkbox
                                            id={`ab-${opt.value}`}
                                            checked={data.abilities.includes(opt.value)}
                                            onCheckedChange={(c) => toggleAbility(opt.value, Boolean(c))}
                                        />
                                        <div className="leading-tight">
                                            <label
                                                htmlFor={`ab-${opt.value}`}
                                                className="cursor-pointer font-mono text-xs font-medium"
                                            >
                                                {opt.label}
                                            </label>
                                            <p className="text-[11px] text-muted-foreground">{opt.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <InputError message={errors.abilities} />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="token-company">Batasi Perusahaan (Opsional)</Label>
                            <Select value={data.company_id} onValueChange={(v) => setData('company_id', v)}>
                                <SelectTrigger id="token-company">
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

                        <div className="space-y-2">
                            <Label htmlFor="token-expires">Tanggal Kedaluwarsa (Opsional)</Label>
                            <Input
                                id="token-expires"
                                type="date"
                                value={data.expires_at}
                                onChange={(e) => setData('expires_at', e.target.value)}
                            />
                            <InputError message={errors.expires_at} />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={processing}
                            onClick={() => handleCloseCreate(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={processing || !data.name.trim() || data.abilities.length === 0}
                            onClick={submitCreate}
                            className="bg-emerald-700 text-white hover:bg-emerald-800"
                        >
                            {processing && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                            Generate Token
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !deleting) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Cabut &amp; Hapus API Token</DialogTitle>
                        <DialogDescription className="pt-1">
                            Integrasi yang memakai token <strong>{deleteTarget?.name}</strong> (
                            <span className="font-mono">{deleteTarget?.token_prefix}••••••••</span>) akan langsung ditolak (<span className="font-mono">401</span>).
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            disabled={deleting}
                            onClick={() => setDeleteTarget(null)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={deleting}
                            onClick={executeDelete}
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                                    Menghapus...
                                </>
                            ) : (
                                'Cabut Token'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
