import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { UserCheck, Phone } from 'lucide-react';
import InputError from '@/components/input-error';
import type { PicUserOption } from '@/types/rotation';

interface PicAssignmentSectionProps {
    picUsers: PicUserOption[];
    picUserId: string;
    onPicUserChange: (value: string) => void;
    error?: string;
    entityLabel?: string;
}

export function PicAssignmentSection({
    picUsers,
    picUserId,
    onPicUserChange,
    error,
    entityLabel = 'Penugasan',
}: PicAssignmentSectionProps) {
    const selectedUser = picUsers.find((u) => String(u.id) === picUserId);

    return (
        <div className="space-y-2">
            <Label htmlFor="pic_user_id" className="text-sm font-medium flex items-center gap-1.5">
                <UserCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                PIC Penanggung Jawab {entityLabel}
            </Label>
            <Select
                value={picUserId || 'none'}
                onValueChange={(val) => onPicUserChange(val === 'none' ? '' : val)}
            >
                <SelectTrigger id="pic_user_id">
                    <SelectValue placeholder="Pilih user penanggung jawab (PIC)..." />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="none">Belum Ditentukan</SelectItem>
                    {picUsers.map((user) => (
                        <SelectItem key={user.id} value={String(user.id)}>
                            {user.name} {user.employee_id ? `(${user.employee_id})` : ''}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {selectedUser && (
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-0.5">
                    <span>
                        NIK: <strong className="text-foreground">{selectedUser.employee_id || '-'}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        <strong className="text-foreground">{selectedUser.phone_number || 'No. HP belum diisi'}</strong>
                    </span>
                </div>
            )}

            <p className="text-[11px] text-muted-foreground">
                Data nama dan kontak PIC diambil otomatis dari relasi profil user terkait.
            </p>
            <InputError message={error} />
        </div>
    );
}
