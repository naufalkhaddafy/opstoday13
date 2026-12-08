import { router } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type {
    DailyActivityEngineerOption,
    DailyActivityItem,
    DailyActivityShiftOption,
} from '@/types/daily-activity';

type ShiftMode = 'auto' | 'master' | 'custom';

interface DailyActivityFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    editingItem: DailyActivityItem | null;
    shifts: DailyActivityShiftOption[];
    engineers: DailyActivityEngineerOption[];
    canSelectUser: boolean;
    defaultDate: string;
}

function getInitialShiftMode(item: DailyActivityItem | null): ShiftMode {
    if (!item) {
        return 'auto';
    }

    if (item.shift_id !== null && (!item.shift_name || item.shift_name === item.shift?.name)) {
        return 'master';
    }

    if (item.shift_name) {
        return 'custom';
    }

    return 'auto';
}

interface DailyActivityFormBodyProps {
    onClose: () => void;
    editingItem: DailyActivityItem | null;
    shifts: DailyActivityShiftOption[];
    engineers: DailyActivityEngineerOption[];
    canSelectUser: boolean;
    defaultDate: string;
}

function DailyActivityFormBody({
    onClose,
    editingItem,
    shifts,
    engineers,
    canSelectUser,
    defaultDate,
}: DailyActivityFormBodyProps) {
    const [activityDate, setActivityDate] = useState(editingItem?.activity_date ?? defaultDate);
    const [userId, setUserId] = useState<string>(
        editingItem?.user ? String(editingItem.user.id) : (engineers[0] ? String(engineers[0].id) : '')
    );
    const [shiftMode, setShiftMode] = useState<ShiftMode>(() => getInitialShiftMode(editingItem));
    const [shiftId, setShiftId] = useState<string>(
        editingItem?.shift_id ? String(editingItem.shift_id) : (shifts[0] ? String(shifts[0].id) : '')
    );
    const [customShiftName, setCustomShiftName] = useState(editingItem?.shift_name ?? '');
    const [activity, setActivity] = useState(editingItem?.activity ?? '');
    const [description, setDescription] = useState(editingItem?.description ?? '');
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        setSubmitting(true);
        setErrors({});

        const payload: Record<string, string | number | null> = {
            activity_date: activityDate,
            activity,
            description: description.trim() !== '' ? description : null,
            shift_id: shiftMode === 'master' && shiftId ? Number(shiftId) : null,
            shift_name:
                shiftMode === 'custom' && customShiftName.trim() !== ''
                    ? customShiftName.trim()
                    : null,
        };

        if (canSelectUser && userId) {
            payload.user_id = Number(userId);
        }

        const options = {
            preserveScroll: true,
            onError: (err: Record<string, string>) => {
                setErrors(err);
                setSubmitting(false);
            },
            onSuccess: () => {
                setSubmitting(false);
                onClose();
            },
        };

        if (editingItem) {
            router.put(`/daily-activities/${editingItem.id}`, payload, options);
        } else {
            router.post('/daily-activities', payload, options);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label htmlFor="activity_date">Tanggal Aktivitas</Label>
                    <Input
                        id="activity_date"
                        type="date"
                        value={activityDate}
                        onChange={(e) => setActivityDate(e.target.value)}
                        required
                    />
                    {errors.activity_date && (
                        <p className="text-xs text-destructive">{errors.activity_date}</p>
                    )}
                </div>

                {canSelectUser ? (
                    <div className="space-y-1.5">
                        <Label htmlFor="activity_user">Engineer / User</Label>
                        <Select value={userId} onValueChange={setUserId}>
                            <SelectTrigger id="activity_user">
                                <SelectValue placeholder="Pilih engineer" />
                            </SelectTrigger>
                            <SelectContent>
                                {engineers.map((eng) => (
                                    <SelectItem key={eng.id} value={String(eng.id)}>
                                        {eng.name}
                                        {eng.employee_id ? ` (${eng.employee_id})` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.user_id && <p className="text-xs text-destructive">{errors.user_id}</p>}
                    </div>
                ) : (
                    <div className="space-y-1.5">
                        <Label>Engineer</Label>
                        <div className="flex h-9 items-center rounded-md border bg-muted/40 px-3 text-sm text-foreground">
                            {editingItem?.user?.name ?? engineers[0]?.name ?? 'Akun Saat Ini'}
                        </div>
                    </div>
                )}
            </div>

            <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
                <Label className="text-xs font-semibold text-foreground">Pengaturan Shift</Label>
                <div className="grid grid-cols-3 gap-1.5">
                    {(
                        [
                            { key: 'auto', label: 'Auto Roster' },
                            { key: 'master', label: 'Master Shift' },
                            { key: 'custom', label: 'Teks Bebas' },
                        ] as const
                    ).map((mode) => (
                        <button
                            key={mode.key}
                            type="button"
                            onClick={() => setShiftMode(mode.key)}
                            className={cn(
                                'rounded-md border px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                shiftMode === mode.key
                                    ? 'border-[#2E7D32] bg-[#2E7D32] text-white'
                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                            )}
                        >
                            {mode.label}
                        </button>
                    ))}
                </div>

                {shiftMode === 'auto' && (
                    <p className="text-xs text-muted-foreground">
                        Sistem otomatis mengambil shift dari Work Roster engineer pada tanggal yang dipilih.
                    </p>
                )}

                {shiftMode === 'master' && (
                    <div className="space-y-1.5 pt-1">
                        <Select value={shiftId} onValueChange={setShiftId}>
                            <SelectTrigger id="shift_id">
                                <SelectValue placeholder="Pilih master shift" />
                            </SelectTrigger>
                            <SelectContent>
                                {shifts.map((shift) => (
                                    <SelectItem key={shift.id} value={String(shift.id)}>
                                        {shift.name}
                                        {shift.code ? ` (${shift.code})` : ''}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.shift_id && <p className="text-xs text-destructive">{errors.shift_id}</p>}
                    </div>
                )}

                {shiftMode === 'custom' && (
                    <div className="space-y-1.5 pt-1">
                        <Input
                            id="shift_name"
                            type="text"
                            value={customShiftName}
                            onChange={(e) => setCustomShiftName(e.target.value)}
                            maxLength={100}
                            placeholder="Contoh: Shift Pagi / On-Call Standby / Maintenance Window"
                        />
                        {errors.shift_name && (
                            <p className="text-xs text-destructive">{errors.shift_name}</p>
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="activity_title">Aktivitas</Label>
                <Input
                    id="activity_title"
                    type="text"
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    maxLength={255}
                    placeholder="Ringkasan aktivitas utama hari ini..."
                    required
                />
                {errors.activity && <p className="text-xs text-destructive">{errors.activity}</p>}
            </div>

            <div className="space-y-1.5">
                <Label htmlFor="activity_description">Deskripsi (Opsional)</Label>
                <Textarea
                    id="activity_description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    maxLength={5000}
                    placeholder="Detail pekerjaan, temuan, atau hasil tindak lanjut..."
                />
                {errors.description && (
                    <p className="text-xs text-destructive">{errors.description}</p>
                )}
            </div>

            <DialogFooter className="border-t pt-4">
                <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                    Batal
                </Button>
                <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-[#2E7D32] text-white hover:bg-[#1B5E20]"
                >
                    {submitting && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                    {editingItem ? 'Simpan Perubahan' : 'Simpan Aktivitas'}
                </Button>
            </DialogFooter>
        </form>
    );
}

export function DailyActivityFormDialog({
    open,
    onOpenChange,
    editingItem,
    shifts,
    engineers,
    canSelectUser,
    defaultDate,
}: DailyActivityFormDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {editingItem ? 'Edit Daily Activity Log' : 'Catat Daily Activity Log'}
                    </DialogTitle>
                    <DialogDescription>
                        Isi aktivitas harian engineer. Shift dapat mengikuti roster otomatis, memilih master shift, atau ditulis bebas.
                    </DialogDescription>
                </DialogHeader>

                {open && (
                    <DailyActivityFormBody
                        key={`${editingItem?.id ?? 'new'}-${defaultDate}`}
                        onClose={() => onOpenChange(false)}
                        editingItem={editingItem}
                        shifts={shifts}
                        engineers={engineers}
                        canSelectUser={canSelectUser}
                        defaultDate={defaultDate}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
}
