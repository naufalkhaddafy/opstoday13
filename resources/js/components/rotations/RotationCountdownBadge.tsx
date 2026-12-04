import { Badge } from '@/components/ui/badge';
import { Clock, AlertCircle, Infinity as InfinityIcon } from 'lucide-react';

interface RotationCountdownBadgeProps {
    remainingDays?: number | null;
    isPermanent?: boolean;
    className?: string;
}

export function RotationCountdownBadge({
    remainingDays,
    isPermanent = false,
    className = '',
}: RotationCountdownBadgeProps) {
    if (isPermanent) {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/60 ${className}`}
            >
                <InfinityIcon className="h-3.5 w-3.5 text-slate-500" />
                <span>Rotasi Permanen</span>
            </Badge>
        );
    }

    if (remainingDays === null || remainingDays === undefined) {
        return <span className="text-xs text-muted-foreground">-</span>;
    }

    // Critical: 1 to 7 days remaining
    if (remainingDays > 0 && remainingDays <= 7) {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold border-amber-500/50 text-amber-800 dark:text-amber-200 bg-amber-100/70 dark:bg-amber-950/60 ${className}`}
            >
                <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{remainingDays} hari tersisa (Mendekati Akhir)</span>
            </Badge>
        );
    }

    // Expired or due today
    if (remainingDays <= 0) {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold border-rose-500/50 text-rose-800 dark:text-rose-200 bg-rose-100/70 dark:bg-rose-950/60 ${className}`}
            >
                <AlertCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                <span>Jatuh Tempo (Perlu Evaluasi)</span>
            </Badge>
        );
    }

    // Warning / intermediate: 8 - 14 days
    if (remainingDays <= 14) {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium border-sky-500/40 text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/40 ${className}`}
            >
                <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>{remainingDays} hari tersisa</span>
            </Badge>
        );
    }

    // Safe / healthy: > 14 days (b-hero green)
    return (
        <Badge
            variant="outline"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-medium border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 ${className}`}
        >
            <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{remainingDays} hari tersisa</span>
        </Badge>
    );
}
