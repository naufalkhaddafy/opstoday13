import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { MailLogStatus } from '@/types/mail-log';

export function MailLogStatusBadge({ status }: { status: MailLogStatus }) {
    switch (status) {
        case 'sent':
            return (
                <Badge
                    variant="outline"
                    className="border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                >
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Terkirim
                </Badge>
            );
        case 'failed':
            return (
                <Badge
                    variant="outline"
                    className="border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400"
                >
                    <AlertCircle className="mr-1 h-3 w-3" />
                    Gagal
                </Badge>
            );
        default:
            return (
                <Badge
                    variant="outline"
                    className="border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                >
                    <Clock className="mr-1 h-3 w-3" />
                    Mengirim
                </Badge>
            );
    }
}
