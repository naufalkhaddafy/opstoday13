import { Head, router } from '@inertiajs/react';
import { format } from 'date-fns';
import { Eye, Mail, Search } from 'lucide-react';
import { useState } from 'react';
import type { KeyboardEvent } from 'react';
import { MailLogDetailDialog } from '@/components/admin/mail-logs/MailLogDetailDialog';
import { MailLogStatusBadge } from '@/components/admin/mail-logs/MailLogStatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { BRAND_ICON_BOX } from '@/lib/brand';
import type { MailLogFilters, MailLogItem } from '@/types/mail-log';

interface MailLogsPaginated {
    data: MailLogItem[];
    links?: {
        prev?: string | null;
        next?: string | null;
    };
    meta?: {
        current_page: number;
    };
    prev_page_url?: string | null;
    next_page_url?: string | null;
    current_page?: number;
}

interface MailLogsIndexProps {
    logs: MailLogsPaginated;
    filters: MailLogFilters;
}

function formatDateParts(value?: string | null): { date: string; time: string } | null {
    if (!value) {
        return null;
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return null;
    }

    return {
        date: format(parsed, 'dd MMM yyyy'),
        time: format(parsed, 'HH:mm:ss'),
    };
}

export default function MailLogsIndex({ logs, filters }: MailLogsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [date, setDate] = useState(filters.date || '');

    const prevUrl = logs.links?.prev ?? logs.prev_page_url ?? null;
    const nextUrl = logs.links?.next ?? logs.next_page_url ?? null;
    const currentPage = logs.meta?.current_page ?? logs.current_page ?? 1;

    const applyFilters = () => {
        router.get(
            '/admin/mail-logs',
            {
                search: search || undefined,
                status: status !== 'all' ? status : undefined,
                date: date || undefined,
            },
            { preserveState: true, replace: true }
        );
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('all');
        setDate('');
        router.get('/admin/mail-logs');
    };

    const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            applyFilters();
        }
    };

    return (
        <>
            <Head title="Mail Logs" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b pb-4">
                        <div className="flex items-center gap-3">
                            <div className={BRAND_ICON_BOX}>
                                <Mail className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
                            </div>
                            <div>
                                <CardTitle className="text-xl">Mail Logs</CardTitle>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Pantau status pengiriman email dari sistem dan diagnosa kegagalan pengiriman.
                                </p>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className="pt-6">
                        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
                            <div className="flex-1 space-y-2">
                                <Label htmlFor="mail-log-search" className="text-sm font-medium">
                                    Penerima / Subjek
                                </Label>
                                <div className="relative">
                                    <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                    <Input
                                        id="mail-log-search"
                                        placeholder="Cari email penerima, subjek, atau mailable..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        onKeyDown={handleSearchKeyDown}
                                        className="pl-9"
                                    />
                                </div>
                            </div>

                            <div className="w-full space-y-2 sm:w-48">
                                <Label htmlFor="mail-log-status" className="text-sm font-medium">
                                    Status
                                </Label>
                                <Select value={status} onValueChange={setStatus}>
                                    <SelectTrigger id="mail-log-status">
                                        <SelectValue placeholder="Semua Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Semua Status</SelectItem>
                                        <SelectItem value="sent">Terkirim</SelectItem>
                                        <SelectItem value="failed">Gagal</SelectItem>
                                        <SelectItem value="sending">Mengirim</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="w-full space-y-2 sm:w-48">
                                <Label htmlFor="mail-log-date" className="text-sm font-medium">
                                    Tanggal
                                </Label>
                                <Input
                                    id="mail-log-date"
                                    type="date"
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                />
                            </div>

                            <div className="flex gap-2">
                                <Button type="button" onClick={applyFilters}>
                                    Filter
                                </Button>
                                <Button type="button" variant="outline" onClick={resetFilters}>
                                    Reset
                                </Button>
                            </div>
                        </div>

                        <div className="overflow-x-auto rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-muted/40">
                                        <TableHead className="w-[150px]">Waktu</TableHead>
                                        <TableHead>Penerima</TableHead>
                                        <TableHead>Subjek &amp; Jenis</TableHead>
                                        <TableHead className="w-[130px]">Status</TableHead>
                                        <TableHead className="w-[110px] text-right">Aksi</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {logs.data.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={5}
                                                className="h-28 text-center text-muted-foreground"
                                            >
                                                Belum ada catatan pengiriman email yang sesuai filter.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        logs.data.map((log) => {
                                            const createdParts = formatDateParts(log.created_at);
                                            const sentParts = formatDateParts(log.sent_at);

                                            return (
                                                <TableRow key={log.id}>
                                                    <TableCell className="align-middle text-xs">
                                                        {createdParts ? (
                                                            <div>
                                                                <div className="font-medium text-foreground">
                                                                    {createdParts.date}
                                                                </div>
                                                                <div className="text-muted-foreground">
                                                                    {createdParts.time}
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            '-'
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="align-middle">
                                                        <div className="text-sm font-medium text-foreground">
                                                            {log.recipient_name || log.recipient_email}
                                                        </div>
                                                        {log.recipient_name && (
                                                            <div className="text-xs text-muted-foreground">
                                                                {log.recipient_email}
                                                            </div>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="align-middle">
                                                        <div
                                                            className="max-w-md truncate text-sm font-medium text-foreground"
                                                            title={log.subject}
                                                        >
                                                            {log.subject}
                                                        </div>
                                                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                                            <span>{log.mailable || 'System Mail'}</span>
                                                            {log.mailer && <span>• {log.mailer}</span>}
                                                            {sentParts && (
                                                                <span>
                                                                    • Terkirim {sentParts.time}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="align-middle">
                                                        <MailLogStatusBadge status={log.status} />
                                                    </TableCell>
                                                    <TableCell className="align-middle text-right">
                                                        <MailLogDetailDialog logId={log.id} subject={log.subject}>
                                                            <Button variant="outline" size="sm" className="h-8 gap-1.5">
                                                                <Eye className="h-3.5 w-3.5" />
                                                                Detail
                                                            </Button>
                                                        </MailLogDetailDialog>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="mt-4 flex items-center justify-between px-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={!prevUrl}
                                onClick={() => prevUrl && router.get(prevUrl)}
                            >
                                Previous
                            </Button>
                            <span className="text-sm text-muted-foreground">
                                Page {currentPage}
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={!nextUrl}
                                onClick={() => nextUrl && router.get(nextUrl)}
                            >
                                Next
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

MailLogsIndex.layout = {
    breadcrumbs: [
        { title: 'Admin', href: '/admin/users' },
        { title: 'Mail Logs', href: '/admin/mail-logs' },
    ],
};
