import { Badge } from '@/components/ui/badge';
import type { RotationStatus } from '@/types/rotation';

interface RotationStatusBadgeProps {
    status: RotationStatus | string;
    className?: string;
}

export function RotationStatusBadge({ status, className = '' }: RotationStatusBadgeProps) {
    switch (status) {
        case 'active':
            return (
                <Badge
                    variant="outline"
                    className={`border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-medium capitalize ${className}`}
                >
                    Aktif
                </Badge>
            );
        case 'completed':
            return (
                <Badge
                    variant="outline"
                    className={`border-blue-600/40 text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 text-xs font-medium capitalize ${className}`}
                >
                    Selesai
                </Badge>
            );
        case 'assigned':
            return (
                <Badge
                    variant="outline"
                    className={`border-indigo-600/40 text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 text-xs font-medium capitalize ${className}`}
                >
                    Ditugaskan
                </Badge>
            );
        case 'requested':
            return (
                <Badge
                    variant="outline"
                    className={`border-amber-500/50 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium capitalize ${className}`}
                >
                    Diajukan
                </Badge>
            );
        case 'cancelled':
            return (
                <Badge
                    variant="outline"
                    className={`border-slate-400 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 text-xs font-medium capitalize ${className}`}
                >
                    Dibatalkan
                </Badge>
            );
        case 'rejected':
            return (
                <Badge
                    variant="outline"
                    className={`border-rose-500/40 text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 text-xs font-medium capitalize ${className}`}
                >
                    Ditolak
                </Badge>
            );
        default:
            return (
                <Badge variant="outline" className={`text-xs capitalize ${className}`}>
                    {status}
                </Badge>
            );
    }
}
