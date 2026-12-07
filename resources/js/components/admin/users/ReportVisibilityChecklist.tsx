import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { ReportVisibilityFlags } from '@/types';

export type ReportVisibilityKey = keyof ReportVisibilityFlags;

export const REPORT_VISIBILITY_OPTIONS: {
    key: ReportVisibilityKey;
    label: string;
    shortLabel: string;
    description: string;
    requiresEmployeeId?: boolean;
}[] = [
    {
        key: 'show_in_dashboard',
        label: 'Public Dashboard & Export',
        shortLabel: 'Dashboard',
        description: 'Kartu tiket, absensi, top leaderboard, dan ekspor Excel dashboard.',
    },
    {
        key: 'show_in_roster',
        label: 'Work Roster & Jadwal Shift',
        shortLabel: 'Roster',
        description: 'Grid jadwal kerja bulanan dan ekspor Excel roster.',
        requiresEmployeeId: true,
    },
    {
        key: 'show_in_whatsapp',
        label: 'Laporan WhatsApp Harian',
        shortLabel: 'WA Snapshot',
        description: 'Rekap ops snapshot pagi (10:00) dan sore (19:00).',
    },
    {
        key: 'show_in_api',
        label: 'Open API v1 (JSON)',
        shortLabel: 'Open API',
        description: 'Endpoint integrasi automation engineer, tiket, dan absensi.',
        requiresEmployeeId: true,
    },
    {
        key: 'show_in_rotation',
        label: 'Kandidat Rotasi Engineer',
        shortLabel: 'Rotasi',
        description: 'Daftar personel yang dapat diajukan atau ditugaskan rotasi.',
    },
];

export function buildDefaultVisibilityForRole(role: string): ReportVisibilityFlags {
    const enabled = role === 'engineer' || role === 'supv';

    return {
        show_in_dashboard: enabled,
        show_in_roster: enabled,
        show_in_whatsapp: enabled,
        show_in_api: enabled,
        show_in_rotation: enabled,
    };
}

interface ReportVisibilityChecklistProps {
    values: ReportVisibilityFlags;
    employeeId?: string;
    compact?: boolean;
    defaultOpen?: boolean;
    idPrefix?: string;
    onToggle: (key: ReportVisibilityKey, checked: boolean) => void;
    onToggleAll: (checked: boolean) => void;
}

export function ReportVisibilityChecklist({
    values,
    employeeId = '',
    compact = false,
    defaultOpen = false,
    idPrefix = 'visibility',
    onToggle,
    onToggleAll,
}: ReportVisibilityChecklistProps) {
    const [open, setOpen] = useState(defaultOpen);
    const activeOptions = REPORT_VISIBILITY_OPTIONS.filter((opt) => values[opt.key]);
    const selectedCount = activeOptions.length;
    const allSelected = selectedCount === REPORT_VISIBILITY_OPTIONS.length;
    const needsEmployeeId =
        (values.show_in_roster || values.show_in_api) && employeeId.trim().length === 0;

    return (
        <Collapsible
            open={open}
            onOpenChange={setOpen}
            className="rounded-lg border bg-muted/20"
        >
            <CollapsibleTrigger asChild>
                <button
                    type="button"
                    className="flex w-full items-center justify-between gap-3 rounded-lg p-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                                Visibility
                            </span>
                            <Badge
                                variant="outline"
                                className={
                                    selectedCount > 0
                                        ? 'border-emerald-600/40 bg-emerald-500/10 text-[11px] text-emerald-700 dark:text-emerald-300'
                                        : 'text-[11px] text-muted-foreground'
                                }
                            >
                                {selectedCount}/{REPORT_VISIBILITY_OPTIONS.length} aktif
                            </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                            {selectedCount === 0
                                ? 'Tidak ditampilkan di halaman maupun laporan mana pun'
                                : activeOptions.map((opt) => opt.shortLabel).join(', ')}
                        </p>
                    </div>

                    <ChevronDown
                        className={cn(
                            'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200',
                            open && 'rotate-180'
                        )}
                    />
                </button>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-3 border-t px-3.5 pt-3 pb-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {!compact && (
                        <p className="text-xs text-muted-foreground">
                            Tentukan halaman dan laporan yang menampilkan data user ini.
                        </p>
                    )}

                    <div className="ml-auto flex items-center gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={allSelected}
                            onClick={() => onToggleAll(true)}
                            className="h-7 px-2 text-xs"
                        >
                            Pilih Semua
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={selectedCount === 0}
                            onClick={() => onToggleAll(false)}
                            className="h-7 px-2 text-xs"
                        >
                            Kosongkan
                        </Button>
                    </div>
                </div>

                <div className={compact ? 'space-y-2' : 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'}>
                    {REPORT_VISIBILITY_OPTIONS.map((option) => {
                        const inputId = `${idPrefix}-${option.key}`;

                        return (
                            <div
                                key={option.key}
                                className="flex items-start space-x-2.5 rounded-md border bg-background p-2.5"
                            >
                                <Checkbox
                                    id={inputId}
                                    checked={values[option.key]}
                                    onCheckedChange={(checked) => onToggle(option.key, Boolean(checked))}
                                    className="mt-0.5"
                                />
                                <div className="space-y-0.5 leading-tight">
                                    <Label htmlFor={inputId} className="cursor-pointer text-xs font-medium">
                                        {option.label}
                                    </Label>
                                    <p className="text-[11px] text-muted-foreground">{option.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {needsEmployeeId && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                        Isi Employee ID agar user ini dapat tampil di Work Roster &amp; Open API / sinkronisasi data.
                    </p>
                )}
            </CollapsibleContent>
        </Collapsible>
    );
}
