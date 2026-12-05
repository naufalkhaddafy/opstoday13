import axios from 'axios';
import { format } from 'date-fns';
import { AlertTriangle, Clock } from 'lucide-react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { MailLogStatusBadge } from '@/components/admin/mail-logs/MailLogStatusBadge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import type { MailLogDetail } from '@/types/mail-log';

interface MailLogDetailDialogProps {
    logId: number;
    subject: string;
    children: ReactNode;
}

function formatDateTime(value?: string | null): string {
    if (!value) {
        return '-';
    }

    const parsed = new Date(value);

    if (Number.isNaN(parsed.getTime())) {
        return '-';
    }

    return format(parsed, 'dd MMM yyyy HH:mm:ss');
}

export function MailLogDetailDialog({ logId, subject, children }: MailLogDetailDialogProps) {
    const [open, setOpen] = useState(false);
    const [detail, setDetail] = useState<MailLogDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);

        if (!nextOpen || detail || loading) {
            return;
        }

        setLoading(true);
        setFetchError(null);

        axios
            .get<MailLogDetail>(`/admin/mail-logs/${logId}`)
            .then((res) => {
                setDetail(res.data);
            })
            .catch(() => {
                setFetchError('Gagal memuat detail log pengiriman email.');
            })
            .finally(() => {
                setLoading(false);
            });
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>{children}</DialogTrigger>
            <DialogContent className="sm:max-w-[620px]">
                <DialogHeader>
                    <DialogTitle className="text-base leading-snug">{subject}</DialogTitle>
                    <DialogDescription>
                        Detail status pengiriman, penerima, dan catatan diagnosa email.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex justify-center p-8">
                        <Clock className="h-7 w-7 animate-spin text-muted-foreground" />
                    </div>
                ) : fetchError ? (
                    <div className="rounded-md border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-400">
                        {fetchError}
                    </div>
                ) : detail ? (
                    <div className="space-y-4 text-sm">
                        <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/20 p-3.5 sm:grid-cols-2">
                            <div>
                                <p className="text-xs text-muted-foreground">Status</p>
                                <div className="mt-1">
                                    <MailLogStatusBadge status={detail.status} />
                                </div>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Mailer</p>
                                <p className="mt-1 font-medium">{detail.mailer || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Penerima</p>
                                <p className="mt-1 font-medium break-all">
                                    {detail.recipient_name
                                        ? `${detail.recipient_name} <${detail.recipient_email}>`
                                        : detail.recipient_email}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Jenis Mailable</p>
                                <p className="mt-1 font-medium">{detail.mailable || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Waktu Dibuat</p>
                                <p className="mt-1 font-medium">{formatDateTime(detail.created_at)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Waktu Terkirim</p>
                                <p className="mt-1 font-medium">{formatDateTime(detail.sent_at)}</p>
                            </div>
                            <div className="sm:col-span-2">
                                <p className="text-xs text-muted-foreground">Message ID</p>
                                <p className="mt-1 font-mono text-xs break-all text-foreground">
                                    {detail.message_id || '-'}
                                </p>
                            </div>
                        </div>

                        {detail.error_message && (
                            <div className="space-y-1.5">
                                <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-rose-700 uppercase dark:text-rose-400">
                                    <AlertTriangle className="h-3.5 w-3.5" />
                                    Pesan Error Pengiriman
                                </h4>
                                <div className="max-h-48 overflow-y-auto rounded-md border border-rose-500/40 bg-rose-500/10 p-3 font-mono text-xs whitespace-pre-wrap text-rose-800 dark:text-rose-300">
                                    {detail.error_message}
                                </div>
                            </div>
                        )}

                        {detail.metadata && Object.keys(detail.metadata).length > 0 && (
                            <div className="space-y-1.5">
                                <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                                    Metadata Ringkas
                                </h4>
                                <div className="max-h-44 overflow-x-auto rounded-md border bg-muted/40 p-3 font-mono text-xs">
                                    <pre>{JSON.stringify(detail.metadata, null, 2)}</pre>
                                </div>
                            </div>
                        )}
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    );
}
