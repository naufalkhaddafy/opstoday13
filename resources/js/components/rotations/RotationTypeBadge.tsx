import { Badge } from '@/components/ui/badge';
import { Briefcase, MapPin, Layers } from 'lucide-react';
import type { RotationType } from '@/types/rotation';

interface RotationTypeBadgeProps {
    type: RotationType;
    className?: string;
}

export function RotationTypeBadge({ type, className = '' }: RotationTypeBadgeProps) {
    if (type === 'workplace') {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-emerald-600/30 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 ${className}`}
            >
                <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Workplace</span>
            </Badge>
        );
    }

    if (type === 'job') {
        return (
            <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-blue-600/30 text-blue-800 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 ${className}`}
            >
                <Briefcase className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                <span>Job SOW</span>
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 font-medium border-purple-600/30 text-purple-800 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 ${className}`}
        >
            <Layers className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            <span>Dual (Lokasi & SOW)</span>
        </Badge>
    );
}
