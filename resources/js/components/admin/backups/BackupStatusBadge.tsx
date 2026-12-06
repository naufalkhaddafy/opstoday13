import { AlertCircle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { BackupStatus } from '@/types/backup';

export function BackupStatusBadge({ status }: { status: BackupStatus }) {
    switch (status) {
        case 'completed':
            return (
                <Badge
                    variant="outline"
                    className="border-emerald-600/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                >
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    Selesai
                </Badge>
            );
        case 'processing':
            return (
                <Badge
                    variant="outline"
                    className="border-blue-500/40 bg-blue-500/15 text-blue-700 dark:text-blue-300"
                >
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                    Memproses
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
                    Antrean
                </Badge>
            );
    }
}
