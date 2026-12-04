import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertTriangle, XCircle, ShieldCheck } from 'lucide-react';
import type { SowComplianceStatus } from '@/types/rotation';

interface SowComplianceBadgeProps {
    status?: SowComplianceStatus | null;
    className?: string;
}

export function SowComplianceBadge({ status, className = '' }: SowComplianceBadgeProps) {
    if (!status) {
        return null;
    }

    switch (status) {
        case 'matched':
            return (
                <Badge
                    variant="outline"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 ${className}`}
                >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>SOW Matched</span>
                </Badge>
            );

        case 'gap_detected':
            return (
                <Badge
                    variant="outline"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-amber-500/40 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 ${className}`}
                >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Gap Terdeteksi</span>
                </Badge>
            );

        case 'mismatch':
            return (
                <Badge
                    variant="outline"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-rose-500/40 text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 ${className}`}
                >
                    <XCircle className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    <span>SOW Mismatch</span>
                </Badge>
            );

        case 'override_approved':
            return (
                <Badge
                    variant="outline"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-purple-500/40 text-purple-800 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 ${className}`}
                >
                    <ShieldCheck className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                    <span>Override Approved</span>
                </Badge>
            );

        default:
            return null;
    }
}
