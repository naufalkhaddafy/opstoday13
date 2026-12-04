import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Star, User, ShieldCheck, Calendar, MapPin, Briefcase, Layers, UserCheck } from 'lucide-react';
import { RotationTypeBadge } from '@/components/rotations/RotationTypeBadge';
import type { RotationItem } from '@/types/rotation';

interface EvaluationDetailDialogProps {
    rotation: RotationItem | null;
    isOpen: boolean;
    onClose: () => void;
}

export function EvaluationDetailDialog({
    rotation,
    isOpen,
    onClose,
}: EvaluationDetailDialogProps) {
    if (!rotation) return null;

    const engineerEval = rotation.evaluations?.find((e) => e.evaluator_role === 'engineer');
    const reviewerEvals =
        rotation.evaluations?.filter(
            (e) => e.evaluator_role === 'pic' || e.evaluator_role === 'supervisor' || e.evaluator_role === 'client'
        ) || [];
    const responsiblePics = rotation.responsible_pics || [];

    const getRecommendationLabel = (rec?: string | null) => {
        switch (rec) {
            case 'extend':
                return 'Perpanjang Masa Rotasi';
            case 'make_permanent':
                return 'Ditetapkan Permanen';
            case 'return_origin':
                return 'Kembali ke Asal';
            case 'needs_training':
                return 'Perlu Pelatihan Tambahan';
            default:
                return rec || '-';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader className="pb-3 border-b">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                            <DialogTitle className="text-lg font-bold flex items-center gap-2">
                                <span>{rotation.user?.name}</span>
                                <RotationTypeBadge type={rotation.rotation_type} />
                            </DialogTitle>
                            <DialogDescription className="text-xs mt-1">
                                NIK: {rotation.user?.employee_id || '-'} • {rotation.user?.company?.name || 'Operasional'}
                            </DialogDescription>
                        </div>
                        <Badge variant="outline" className="self-start text-xs capitalize">
                            Status: {rotation.status}
                        </Badge>
                    </div>

                    {/* Transition Details */}
                    <div className="mt-3 p-3 rounded-lg bg-muted/20 border text-xs grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-start gap-2">
                            {rotation.rotation_type === 'workplace' && (
                                <MapPin className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            )}
                            {rotation.rotation_type === 'job' && (
                                <Briefcase className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                            )}
                            {rotation.rotation_type === 'combined' && (
                                <Layers className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                            )}
                            <div>
                                <span className="text-muted-foreground">Perpindahan: </span>
                                {rotation.rotation_type === 'workplace' && (
                                    <span className="font-semibold">
                                        {rotation.origin_workplace?.name || 'Awal'} → {rotation.target_workplace?.name || '-'}
                                    </span>
                                )}
                                {rotation.rotation_type === 'job' && (
                                    <span className="font-semibold">
                                        {rotation.origin_sow?.title || 'Awal'} → {rotation.target_sow?.title || '-'}
                                    </span>
                                )}
                                {rotation.rotation_type === 'combined' && (
                                    <div className="space-y-0.5 mt-0.5">
                                        <div className="font-semibold flex items-center gap-1">
                                            <span className="text-muted-foreground font-normal">Lokasi:</span> {rotation.origin_workplace?.name || 'Awal'} → {rotation.target_workplace?.name || '-'}
                                        </div>
                                        <div className="font-semibold flex items-center gap-1">
                                            <span className="text-muted-foreground font-normal">SOW:</span> {rotation.origin_sow?.title || 'Awal'} → {rotation.target_sow?.title || '-'}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                                <div>
                                    <span className="text-muted-foreground">Periode: </span>
                                    <span className="font-semibold">
                                        {rotation.start_date} s/d {rotation.is_permanent ? 'Permanen' : (rotation.end_date || '-')}
                                    </span>
                                </div>
                            </div>

                            {responsiblePics.length > 0 && (
                                <div className="flex items-start gap-2">
                                    <UserCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <div>
                                        <span className="text-muted-foreground">PIC Penanggung Jawab: </span>
                                        <span className="font-semibold text-foreground">
                                            {responsiblePics.map((p) => `${p.name} (${p.scope})`).join(', ')}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Evaluasi Engineer */}
                    <div className="rounded-lg border p-4 bg-card space-y-3">
                        <div className="flex items-center justify-between border-b pb-2">
                            <div className="flex items-center gap-2 font-semibold text-sm">
                                <div className="p-1 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400">
                                    <User className="h-4 w-4" />
                                </div>
                                <span>Ulasan Mandiri Engineer</span>
                            </div>
                            {engineerEval ? (
                                <Badge variant="outline" className="border-blue-600/40 text-blue-800 dark:text-blue-300 bg-blue-50/60 flex items-center gap-1">
                                    <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                    <span>Skor: {engineerEval.average_score} / 5</span>
                                </Badge>
                            ) : (
                                <Badge variant="secondary" className="text-xs">Belum Diisi</Badge>
                            )}
                        </div>

                        {engineerEval ? (
                            <div className="space-y-3">
                                {/* Score Breakdown */}
                                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                    <div className="p-2 rounded bg-muted/20 border">
                                        <div className="text-muted-foreground">Performa Teknis</div>
                                        <div className="font-bold text-sm text-foreground mt-0.5">{engineerEval.technical_score} / 5</div>
                                    </div>
                                    <div className="p-2 rounded bg-muted/20 border">
                                        <div className="text-muted-foreground">Adaptasi Lapangan</div>
                                        <div className="font-bold text-sm text-foreground mt-0.5">{engineerEval.adaptability_score} / 5</div>
                                    </div>
                                    <div className="p-2 rounded bg-muted/20 border">
                                        <div className="text-muted-foreground">Kepatuhan SOW</div>
                                        <div className="font-bold text-sm text-foreground mt-0.5">{engineerEval.sow_compliance_score} / 5</div>
                                    </div>
                                </div>

                                <div>
                                    <div className="text-xs font-semibold text-muted-foreground mb-1">Catatan Pengalaman & Usulan:</div>
                                    <p className="text-xs text-foreground bg-muted/10 p-3 rounded border italic leading-relaxed">
                                        "{engineerEval.notes}"
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-muted-foreground italic py-1">
                                Engineer belum mengirimkan ulasan dan feedback terkait pengalaman rotasi ini.
                            </p>
                        )}
                    </div>

                    {/* Evaluasi PIC / Supervisor */}
                    {reviewerEvals.length > 0 ? (
                        reviewerEvals.map((revEval) => (
                            <div key={revEval.id} className="rounded-lg border p-4 bg-card space-y-3">
                                <div className="flex items-center justify-between border-b pb-2">
                                    <div className="flex items-center gap-2 font-semibold text-sm">
                                        <div className="p-1 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                            <ShieldCheck className="h-4 w-4" />
                                        </div>
                                        <div>
                                            <span>
                                                {revEval.evaluator_role === 'pic'
                                                    ? 'Penilaian PIC Penanggung Jawab'
                                                    : 'Penilaian Supervisor / Admin'}
                                            </span>
                                            {revEval.evaluator?.name && (
                                                <span className="text-xs font-normal text-muted-foreground ml-1.5">
                                                    ({revEval.evaluator.name})
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <Badge variant="outline" className="border-emerald-600/40 text-emerald-800 dark:text-emerald-300 bg-emerald-50/60 flex items-center gap-1">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                                        <span>Skor: {revEval.average_score} / 5</span>
                                    </Badge>
                                </div>

                                <div className="space-y-3">
                                    {/* Score Breakdown */}
                                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                        <div className="p-2 rounded bg-muted/20 border">
                                            <div className="text-muted-foreground">Kualitas Teknis</div>
                                            <div className="font-bold text-sm text-foreground mt-0.5">{revEval.technical_score} / 5</div>
                                        </div>
                                        <div className="p-2 rounded bg-muted/20 border">
                                            <div className="text-muted-foreground">Adaptasi Tim</div>
                                            <div className="font-bold text-sm text-foreground mt-0.5">{revEval.adaptability_score} / 5</div>
                                        </div>
                                        <div className="p-2 rounded bg-muted/20 border">
                                            <div className="text-muted-foreground">Kesesuaian SOW</div>
                                            <div className="font-bold text-sm text-foreground mt-0.5">{revEval.sow_compliance_score} / 5</div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between text-xs p-2 rounded bg-muted/15 border">
                                        <span className="font-semibold text-muted-foreground">Rekomendasi Tindak Lanjut:</span>
                                        <Badge variant="outline" className="border-emerald-600/50 text-emerald-800 dark:text-emerald-300 bg-emerald-50/50 font-semibold">
                                            {getRecommendationLabel(revEval.recommendation)}
                                        </Badge>
                                    </div>

                                    <div>
                                        <div className="text-xs font-semibold text-muted-foreground mb-1">
                                            {revEval.evaluator_role === 'pic' ? 'Catatan Evaluasi PIC:' : 'Catatan Evaluasi Supervisor:'}
                                        </div>
                                        <p className="text-xs text-foreground bg-muted/10 p-3 rounded border italic leading-relaxed">
                                            "{revEval.notes}"
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="rounded-lg border p-4 bg-card space-y-3">
                            <div className="flex items-center justify-between border-b pb-2">
                                <div className="flex items-center gap-2 font-semibold text-sm">
                                    <div className="p-1 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                                        <ShieldCheck className="h-4 w-4" />
                                    </div>
                                    <span>Penilaian PIC Penanggung Jawab</span>
                                </div>
                                <Badge variant="secondary" className="text-xs">Belum Diisi</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground italic py-1">
                                {responsiblePics.length > 0
                                    ? `Menunggu feedback penilaian kinerja dan rekomendasi dari PIC (${responsiblePics.map((p) => p.name).join(', ')}).`
                                    : 'Belum ada PIC yang ditunjuk pada SOW/Workplace tujuan untuk memberikan evaluasi.'}
                            </p>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
