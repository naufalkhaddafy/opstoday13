import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Star, Save, Loader2 } from 'lucide-react';
import InputError from '@/components/input-error';
import type { RotationItem, EvaluatorRole } from '@/types/rotation';

interface EvaluationRatingDialogProps {
    rotation: RotationItem | null;
    isOpen: boolean;
    onClose: () => void;
    evaluatorRole: EvaluatorRole;
}

export function EvaluationRatingDialog({
    rotation,
    isOpen,
    onClose,
    evaluatorRole,
}: EvaluationRatingDialogProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        evaluator_role: evaluatorRole,
        technical_score: 4,
        adaptability_score: 4,
        sow_compliance_score: 4,
        notes: '',
        recommendation: 'extend' as string,
    });

    const isReviewer = evaluatorRole === 'pic' || evaluatorRole === 'supervisor' || evaluatorRole === 'client';

    useEffect(() => {
        if (rotation && isOpen) {
            const existingEval = rotation.evaluations?.find(
                (e) => e.evaluator_role === evaluatorRole
            );
            if (existingEval) {
                setData({
                    evaluator_role: evaluatorRole,
                    technical_score: Number(existingEval.technical_score) || 4,
                    adaptability_score: Number(existingEval.adaptability_score) || 4,
                    sow_compliance_score: Number(existingEval.sow_compliance_score) || 4,
                    notes: existingEval.notes || '',
                    recommendation: existingEval.recommendation || 'extend',
                });
            } else {
                setData({
                    evaluator_role: evaluatorRole,
                    technical_score: 4,
                    adaptability_score: 4,
                    sow_compliance_score: 4,
                    notes: '',
                    recommendation: 'extend',
                });
            }
        }
    }, [rotation, isOpen, evaluatorRole]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!rotation) return;

        post(`/rotations/${rotation.id}/evaluations`, {
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        {evaluatorRole === 'pic'
                            ? 'Penilaian Kinerja & Feedback PIC'
                            : isReviewer
                              ? 'Penilaian Kinerja & Evaluasi Rotasi'
                              : 'Feedback Pengalaman Rotasi Kerja'}
                    </DialogTitle>
                    <DialogDescription className="text-xs">
                        {rotation?.user?.name} • {rotation?.rotation_type === 'workplace' ? 'Workplace Rotation' : rotation?.rotation_type === 'combined' ? 'Dual Rotation (Lokasi & SOW)' : 'Job Rotation'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 py-2">
                    {/* Score Sliders / Selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium">Performa Teknis (1-5)</Label>
                            <Select
                                value={String(data.technical_score)}
                                onValueChange={(val) => setData('technical_score', Number(val))}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1, 2, 3, 4, 5].map((val) => (
                                        <SelectItem key={val} value={String(val)}>
                                            <div className="flex items-center gap-1">
                                                <span>{val}</span>
                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.technical_score} />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium">Adaptasi Lapangan (1-5)</Label>
                            <Select
                                value={String(data.adaptability_score)}
                                onValueChange={(val) => setData('adaptability_score', Number(val))}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1, 2, 3, 4, 5].map((val) => (
                                        <SelectItem key={val} value={String(val)}>
                                            <div className="flex items-center gap-1">
                                                <span>{val}</span>
                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.adaptability_score} />
                        </div>

                        <div className="space-y-1.5">
                            <Label className="text-xs font-medium">Kepatuhan SOW (1-5)</Label>
                            <Select
                                value={String(data.sow_compliance_score)}
                                onValueChange={(val) => setData('sow_compliance_score', Number(val))}
                            >
                                <SelectTrigger className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[1, 2, 3, 4, 5].map((val) => (
                                        <SelectItem key={val} value={String(val)}>
                                            <div className="flex items-center gap-1">
                                                <span>{val}</span>
                                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.sow_compliance_score} />
                        </div>
                    </div>

                    {/* Recommendation (PIC / Supervisor only) */}
                    {isReviewer && (
                        <div className="space-y-1.5">
                            <Label htmlFor="recommendation" className="text-xs font-medium">
                                Rekomendasi Tindak Lanjut
                            </Label>
                            <Select
                                value={data.recommendation}
                                onValueChange={(val) => setData('recommendation', val)}
                            >
                                <SelectTrigger id="recommendation" className="h-9">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="extend">Perpanjang Masa Rotasi</SelectItem>
                                    <SelectItem value="make_permanent">Tetapkan Menjadi Permanen</SelectItem>
                                    <SelectItem value="return_origin">Kembali ke Penugasan Asal</SelectItem>
                                    <SelectItem value="needs_training">Memerlukan Pelatihan / Upskilling Tambahan</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.recommendation} />
                        </div>
                    )}

                    {/* Qualitative Notes / Feedback */}
                    <div className="space-y-1.5">
                        <Label htmlFor="notes" className="text-xs font-medium">
                            {isReviewer
                                ? 'Ulasan Evaluasi & Catatan PIC / Supervisor'
                                : 'Catatan Pengalaman, Kendala di Lapangan, atau Usulan'}
                        </Label>
                        <Textarea
                            id="notes"
                            rows={4}
                            value={data.notes}
                            onChange={(e) => setData('notes', e.target.value)}
                            placeholder={
                                isReviewer
                                    ? 'Tuliskan pencapaian kunci, ketaatan K3/SOW, dan catatan perkembangan teknis engineer...'
                                    : 'Ceritakan adaptasi dengan tim setempat, ketersediaan alat pendukung, atau kendala lapangan...'
                            }
                            className="text-sm resize-none"
                        />
                        <InputError message={errors.notes} />
                    </div>

                    <DialogFooter className="pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            disabled={processing}
                            className="text-xs"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="text-xs bg-emerald-700 hover:bg-emerald-800 text-white"
                        >
                            {processing ? (
                                <>
                                    <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                                    Menyimpan...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-2 h-3.5 w-3.5" />
                                    Simpan Evaluasi
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
