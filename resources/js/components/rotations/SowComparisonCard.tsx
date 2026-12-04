import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, CheckCircle2, AlertTriangle, FileText, Check, X } from 'lucide-react';
import { SowComplianceBadge } from '@/components/rotations/SowComplianceBadge';
import type { Sow, SowCompatibilityResult } from '@/types/rotation';

interface SowComparisonCardProps {
    originSow?: Sow | null;
    targetSow?: Sow | null;
    compatibility?: SowCompatibilityResult | null;
    loading?: boolean;
}

export function SowComparisonCard({
    originSow,
    targetSow,
    compatibility,
    loading = false,
}: SowComparisonCardProps) {
    if (!originSow && !targetSow) {
        return (
            <Card className="border-dashed bg-muted/20">
                <CardContent className="flex flex-col items-center justify-center p-6 text-center text-muted-foreground">
                    <FileText className="h-8 w-8 mb-2 opacity-50" />
                    <p className="text-sm font-medium">Pilih SOW Asal dan Target SOW untuk melihat komparasi keahlian</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border bg-card">
            <CardHeader className="pb-3 border-b">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                        <CardTitle className="text-base font-semibold">Validasi Kesesuaian SOW (Compliance Check)</CardTitle>
                    </div>
                    {compatibility && <SowComplianceBadge status={compatibility.status} />}
                </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
                {/* Side-by-side comparison grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Origin SOW */}
                    <div className="rounded-lg border p-3 bg-muted/10 space-y-2">
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            SOW Asal (Saat Ini)
                        </div>
                        {originSow ? (
                            <div>
                                <div className="font-semibold text-sm">{originSow.title}</div>
                                <div className="text-xs text-muted-foreground">{originSow.code} • {originSow.department || 'Operasional'}</div>
                                <div className="mt-2.5">
                                    <div className="text-xs text-muted-foreground mb-1.5 font-medium">Kualifikasi / Keahlian:</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {originSow.required_skills?.map((skill, idx) => (
                                            <Badge key={idx} variant="secondary" className="text-xs font-normal">
                                                {skill}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground italic">Belum terdefinisi</p>
                        )}
                    </div>

                    {/* Target SOW */}
                    <div className="rounded-lg border p-3 bg-muted/10 space-y-2">
                        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Target SOW Baru
                        </div>
                        {targetSow ? (
                            <div>
                                <div className="font-semibold text-sm">{targetSow.title}</div>
                                <div className="text-xs text-muted-foreground">{targetSow.code} • {targetSow.department || 'Operasional'}</div>
                                <div className="mt-2.5">
                                    <div className="text-xs text-muted-foreground mb-1.5 font-medium">Kualifikasi Target:</div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {targetSow.required_skills?.map((skill, idx) => {
                                            const isMatched = compatibility?.matching_skills.includes(skill);
                                            return (
                                                <Badge
                                                    key={idx}
                                                    variant="outline"
                                                    className={`text-xs font-normal flex items-center gap-1 ${
                                                        isMatched
                                                            ? 'border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30'
                                                            : 'border-amber-500/40 text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30'
                                                    }`}
                                                >
                                                    {isMatched ? (
                                                        <Check className="h-3 w-3 text-emerald-600" />
                                                    ) : (
                                                        <X className="h-3 w-3 text-amber-600" />
                                                    )}
                                                    {skill}
                                                </Badge>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground italic">Pilih target SOW</p>
                        )}
                    </div>
                </div>

                {/* Compatibility summary bar & notes */}
                {compatibility && (
                    <div className="rounded-lg border border-border/80 p-3 bg-card space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">Skor Keselarasan Kompetensi:</span>
                            <span className="font-bold text-sm text-emerald-700 dark:text-emerald-400">
                                {compatibility.compatibility_percentage}%
                            </span>
                        </div>
                        {/* Progress bar */}
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                            <div
                                className={`h-2 rounded-full transition-all duration-300 ${
                                    compatibility.compatibility_percentage >= 70
                                        ? 'bg-emerald-600'
                                        : compatibility.compatibility_percentage >= 40
                                        ? 'bg-amber-500'
                                        : 'bg-rose-500'
                                }`}
                                style={{ width: `${compatibility.compatibility_percentage}%` }}
                            />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {compatibility.recommendation}
                        </p>

                        {compatibility.historical_sows && compatibility.historical_sows.length > 0 && (
                            <div className="pt-2 border-t text-[11px] text-muted-foreground flex flex-wrap items-center gap-1.5">
                                <span className="font-medium text-foreground">Riwayat SOW diperhitungkan:</span>
                                {compatibility.historical_sows.map((title, idx) => (
                                    <Badge key={idx} variant="secondary" className="text-[10px] font-normal">
                                        {title}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
