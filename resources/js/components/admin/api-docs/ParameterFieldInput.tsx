import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ApiCompanyOption } from '@/types/api-token';
import type { ApiEndpointParamDoc, OpenApiDocsPageProps } from '@/types/open-api-docs';

interface ParameterFieldInputProps {
    param: ApiEndpointParamDoc;
    value: string;
    enums: OpenApiDocsPageProps['enums'];
    companies: ApiCompanyOption[];
    onChange: (value: string) => void;
}

const EMPTY_OPTION = '__none__';

export function ParameterFieldInput({
    param,
    value,
    enums,
    companies,
    onChange,
}: ParameterFieldInputProps) {
    const fieldId = `param-${param.in}-${param.name}`;

    const renderControl = () => {
        if (param.control === 'include') {
            return (
                <Select value={value || 'tickets,attendance'} onValueChange={onChange}>
                    <SelectTrigger id={fieldId} className="h-9 text-xs">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="tickets,attendance">tickets,attendance (Keduanya)</SelectItem>
                        <SelectItem value="tickets">tickets (Hanya Tiket)</SelectItem>
                        <SelectItem value="attendance">attendance (Hanya Absensi)</SelectItem>
                    </SelectContent>
                </Select>
            );
        }

        if (param.control === 'boolean') {
            return (
                <Select value={value || EMPTY_OPTION} onValueChange={(v) => onChange(v === EMPTY_OPTION ? '' : v)}>
                    <SelectTrigger id={fieldId} className="h-9 text-xs">
                        <SelectValue placeholder="Default" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={EMPTY_OPTION}>Default</SelectItem>
                        <SelectItem value="true">true</SelectItem>
                        <SelectItem value="false">false</SelectItem>
                    </SelectContent>
                </Select>
            );
        }

        if (param.control === 'company') {
            return (
                <Select value={value || EMPTY_OPTION} onValueChange={(v) => onChange(v === EMPTY_OPTION ? '' : v)}>
                    <SelectTrigger id={fieldId} className="h-9 text-xs">
                        <SelectValue placeholder="Semua perusahaan" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={EMPTY_OPTION}>Semua perusahaan (Sesuai scope token)</SelectItem>
                        {companies.map((company) => (
                            <SelectItem key={company.id} value={String(company.id)}>
                                {company.id} — {company.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        if (
            param.control === 'ticket_status' ||
            param.control === 'presence_status' ||
            param.control === 'timing_status'
        ) {
            const options =
                param.control === 'ticket_status'
                    ? enums.ticket_statuses
                    : param.control === 'presence_status'
                      ? enums.presence_statuses
                      : enums.timing_statuses;

            return (
                <Select value={value || EMPTY_OPTION} onValueChange={(v) => onChange(v === EMPTY_OPTION ? '' : v)}>
                    <SelectTrigger id={fieldId} className="h-9 text-xs">
                        <SelectValue placeholder="Semua status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={EMPTY_OPTION}>Semua status</SelectItem>
                        {options.map((item) => (
                            <SelectItem key={item} value={item}>
                                {item}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            );
        }

        const inputType =
            param.control === 'number'
                ? 'number'
                : param.control === 'datetime-local'
                  ? 'datetime-local'
                  : 'text';

        return (
            <Input
                id={fieldId}
                type={inputType}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={param.placeholder ?? ''}
                className="h-9 font-mono text-xs"
            />
        );
    };

    return (
        <div className="space-y-1.5 rounded-lg border bg-background p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor={fieldId} className="font-mono text-xs font-semibold">
                    {param.name}
                    {param.required && <span className="ml-1 text-rose-600">*</span>}
                </Label>
                <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                        {param.in}
                    </Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">{param.type}</span>
                </div>
            </div>
            {renderControl()}
            <p className="text-[11px] leading-snug text-muted-foreground">{param.description}</p>
        </div>
    );
}
