import { Deferred } from '@inertiajs/react';
import { Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EngineerCard } from '@/components/dashboard/EngineerCard';
import { EngineerDailyLogDialog } from '@/components/dashboard/EngineerDailyLogDialog';
import { EngineerCardSkeleton } from '@/components/dashboard/Skeletons';
import { Card, CardContent } from '@/components/ui/card';
import type { DailyActivityDashboardData, EngineerSummary } from '@/types/dashboard';

interface EngineerWorkloadSectionProps {
    engineers?: EngineerSummary[];
    attendance?: any;
    attendanceByUserId: Map<number, any>;
    slaHighTicketLoad?: number;
    dailyActivities?: DailyActivityDashboardData;
    periodLabel?: string;
}

export function EngineerWorkloadSection({
    engineers,
    attendance,
    attendanceByUserId,
    slaHighTicketLoad,
    dailyActivities,
    periodLabel = '-',
}: EngineerWorkloadSectionProps) {
    const [selectedEngineer, setSelectedEngineer] = useState<EngineerSummary | null>(null);

    const activityCountByUserId = useMemo(() => {
        const counts = new Map<number, number>();

        dailyActivities?.summary.by_engineer.forEach((entry) => {
            counts.set(entry.user_id, entry.total);
        });

        return counts;
    }, [dailyActivities]);

    return (
        <section className="flex flex-col gap-4">
            <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <Users className="h-5 w-5 text-[#2E7D32]" /> Team Ticket Workload
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                    Engineer ticket workload for the selected filters.
                </p>
            </div>
            <Deferred
                data={['engineers', 'attendance']}
                fallback={
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        <EngineerCardSkeleton />
                        <EngineerCardSkeleton />
                        <EngineerCardSkeleton />
                    </div>
                }
            >
                {engineers &&
                    attendance &&
                    (engineers.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            {engineers.map((engineer) => (
                                <EngineerCard
                                    key={engineer.id}
                                    engineer={engineer}
                                    attendance={attendanceByUserId.get(engineer.id) ?? null}
                                    variant="tickets"
                                    slaHighTicketLoad={slaHighTicketLoad}
                                    dailyLogCount={
                                        dailyActivities
                                            ? (activityCountByUserId.get(engineer.id) ?? 0)
                                            : null
                                    }
                                    onOpenDailyLog={() => setSelectedEngineer(engineer)}
                                />
                            ))}
                        </div>
                    ) : (
                        <Card className="border-border/60 shadow-sm">
                            <CardContent className="p-8 text-center text-muted-foreground">
                                No engineers registered yet.
                            </CardContent>
                        </Card>
                    ))}
            </Deferred>

            <EngineerDailyLogDialog
                open={selectedEngineer !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedEngineer(null);
                    }
                }}
                engineer={selectedEngineer}
                dailyActivities={dailyActivities}
                periodLabel={periodLabel}
            />
        </section>
    );
}
