import { ClipboardList, Globe, Webhook } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import type { DailyActivityDashboardData, EngineerSummary } from '@/types/dashboard';

interface EngineerDailyLogDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    engineer: EngineerSummary | null;
    dailyActivities?: DailyActivityDashboardData;
    periodLabel: string;
}

export function EngineerDailyLogDialog({
    open,
    onOpenChange,
    engineer,
    dailyActivities,
    periodLabel,
}: EngineerDailyLogDialogProps) {
    const engineerRecords =
        engineer && dailyActivities
            ? dailyActivities.records.filter((item) => item.user?.id === engineer.id)
            : [];

    const summaryTotal =
        engineer && dailyActivities
            ? (dailyActivities.summary.by_engineer.find((entry) => entry.user_id === engineer.id)?.total ??
                engineerRecords.length)
            : 0;

    const webCount = engineerRecords.filter((item) => item.source === 'web').length;
    const apiCount = engineerRecords.filter((item) => item.source === 'api').length;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-[#2E7D32] dark:text-[#4CAF50]" />
                        <span>Additional Activity Log — {engineer?.name ?? '-'}</span>
                    </DialogTitle>
                    <DialogDescription>
                        {engineer?.employee_id ? `${engineer.employee_id} • ` : ''}
                        Periode {periodLabel}
                    </DialogDescription>
                </DialogHeader>

                {!dailyActivities ? (
                    <div className="space-y-3 py-2">
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-16 w-full" />
                    </div>
                ) : (
                    <>
                        <div className="flex flex-wrap items-center gap-2 border-b pb-3 text-xs">
                            <Badge variant="secondary" className="font-mono">
                                Total: {summaryTotal} aktivitas
                            </Badge>
                            <Badge
                                variant="outline"
                                className="border-emerald-600/40 bg-emerald-500/10 font-mono text-emerald-800 dark:text-emerald-300"
                            >
                                <Globe className="mr-1 h-3 w-3" />
                                Web: {webCount}
                            </Badge>
                            <Badge
                                variant="outline"
                                className="border-amber-500/40 bg-amber-500/10 font-mono text-amber-800 dark:text-amber-300"
                            >
                                <Webhook className="mr-1 h-3 w-3" />
                                API: {apiCount}
                            </Badge>
                        </div>

                        <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
                            {engineerRecords.length === 0 ? (
                                <div className="rounded-lg border border-dashed bg-muted/20 p-8 text-center text-sm text-muted-foreground">
                                    Belum ada catatan daily activity untuk engineer ini pada periode yang dipilih.
                                </div>
                            ) : (
                                engineerRecords.map((item) => (
                                    <div
                                        key={item.id}
                                        className="rounded-lg border bg-card p-3.5 transition-colors hover:bg-muted/20"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-mono text-xs font-semibold text-foreground">
                                                    {item.activity_date}
                                                </span>
                                                {item.shift_name && (
                                                    <Badge variant="secondary" className="text-[11px] font-medium">
                                                        {item.shift_name}
                                                    </Badge>
                                                )}
                                            </div>
                                            <Badge
                                                variant="outline"
                                                className={
                                                    item.source === 'api'
                                                        ? 'border-amber-500/40 bg-amber-500/10 font-mono text-[11px] text-amber-800 dark:text-amber-300'
                                                        : 'border-emerald-600/40 bg-emerald-500/10 font-mono text-[11px] text-emerald-800 dark:text-emerald-300'
                                                }
                                            >
                                                {item.source}
                                            </Badge>
                                        </div>
                                        <div className="mt-2 text-sm font-semibold text-foreground">
                                            {item.activity}
                                        </div>
                                        {item.description && (
                                            <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                                                {item.description}
                                            </p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}
