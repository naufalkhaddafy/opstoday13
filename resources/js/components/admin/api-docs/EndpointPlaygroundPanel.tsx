import {
    AlertCircle,
    CalendarRange,
    Check,
    Copy,
    Loader2,
    Play,
    RotateCcw,
    Terminal,
} from 'lucide-react';
import { useState } from 'react';
import { ParameterFieldInput } from '@/components/admin/api-docs/ParameterFieldInput';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { ApiCompanyOption } from '@/types/api-token';
import type {
    ApiEndpointDefinition,
    OpenApiDocsPageProps,
    PeriodFilterMode,
    PlaygroundResponseState,
} from '@/types/open-api-docs';

interface EndpointPlaygroundPanelProps {
    endpoint: ApiEndpointDefinition;
    enums: OpenApiDocsPageProps['enums'];
    companies: ApiCompanyOption[];
    periodMode: PeriodFilterMode;
    onPeriodModeChange: (mode: PeriodFilterMode) => void;
    periodValues: Record<string, string>;
    onPeriodFieldChange: (field: string, value: string) => void;
    paramValues: Record<string, string>;
    onParamChange: (paramName: string, value: string) => void;
    bodyText: string;
    onBodyChange: (value: string) => void;
    onResetParams: () => void;
    requestUrl: string;
    curlCommand: string;
    loading: boolean;
    errorMessage: string | null;
    response: PlaygroundResponseState | null;
    onExecute: () => void;
    hasToken: boolean;
}

const MONTH_OPTIONS = [
    { value: '1', label: '01 — Januari' },
    { value: '2', label: '02 — Februari' },
    { value: '3', label: '03 — Maret' },
    { value: '4', label: '04 — April' },
    { value: '5', label: '05 — Mei' },
    { value: '6', label: '06 — Juni' },
    { value: '7', label: '07 — Juli' },
    { value: '8', label: '08 — Agustus' },
    { value: '9', label: '09 — September' },
    { value: '10', label: '10 — Oktober' },
    { value: '11', label: '11 — November' },
    { value: '12', label: '12 — Desember' },
];

export function EndpointPlaygroundPanel({
    endpoint,
    enums,
    companies,
    periodMode,
    onPeriodModeChange,
    periodValues,
    onPeriodFieldChange,
    paramValues,
    onParamChange,
    bodyText,
    onBodyChange,
    onResetParams,
    requestUrl,
    curlCommand,
    loading,
    errorMessage,
    response,
    onExecute,
    hasToken,
}: EndpointPlaygroundPanelProps) {
    const [copiedKey, setCopiedKey] = useState<'url' | 'curl' | 'response' | null>(null);

    const copyText = async (text: string, key: 'url' | 'curl' | 'response') => {
        try {
            await navigator.clipboard.writeText(text);
            setCopiedKey(key);
            setTimeout(() => setCopiedKey(null), 1800);
        } catch {
            // Ignore clipboard errors in non-HTTPS contexts
        }
    };

    const statusBadgeClass = (status: number) => {
        if (status >= 200 && status < 300) {
            return 'border-emerald-600/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';
        }

        if (status === 401 || status === 403) {
            return 'border-amber-500/40 bg-amber-500/15 text-amber-800 dark:text-amber-300';
        }

        return 'border-rose-500/40 bg-rose-500/15 text-rose-700 dark:text-rose-400';
    };

    const methodBadgeClass =
        endpoint.method === 'POST'
            ? 'border-amber-600/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
            : 'border-emerald-600/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';

    const formatRequestBody = () => {
        try {
            const parsed = JSON.parse(bodyText || '{}');
            onBodyChange(JSON.stringify(parsed, null, 2));
        } catch {
            // Leave text intact if not valid JSON yet
        }
    };

    return (
        <div className="space-y-5">
            <Card>
                <CardHeader className="space-y-3 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant="outline"
                                className={cn('font-mono text-xs font-semibold', methodBadgeClass)}
                            >
                                {endpoint.method}
                            </Badge>
                            <code className="font-mono text-sm font-semibold text-foreground sm:text-base">
                                /api/v1{endpoint.path}
                            </code>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {endpoint.requiredScopes.map((scope) => (
                                <Badge key={scope} variant="secondary" className="font-mono text-[11px]">
                                    scope: {scope}
                                </Badge>
                            ))}
                        </div>
                    </div>
                    <div>
                        <CardTitle className="text-lg">{endpoint.title}</CardTitle>
                        <CardDescription className="mt-1 text-sm">{endpoint.description}</CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="space-y-5 border-t pt-5">
                    <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1 overflow-x-auto">
                            <div className="text-[11px] font-medium text-muted-foreground">Request URL</div>
                            <code className="block whitespace-nowrap font-mono text-xs text-foreground">
                                {requestUrl}
                            </code>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => copyText(requestUrl, 'url')}
                            >
                                {copiedKey === 'url' ? (
                                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                                )}
                                Salin URL
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                disabled={loading}
                                onClick={onExecute}
                                className="bg-[#2E7D32] text-white hover:bg-[#1B5E20]"
                            >
                                {loading ? (
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                ) : (
                                    <Play className="mr-1.5 h-3.5 w-3.5" />
                                )}
                                Kirim Request
                            </Button>
                        </div>
                    </div>

                    {!hasToken && (
                        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                            <span>
                                Bearer Token di bar atas masih kosong. Anda tetap dapat menguji respons{' '}
                                <code className="font-mono">401 Unauthorized</code> atau tempel token terlebih dahulu untuk mengambil data asli.
                            </span>
                        </div>
                    )}

                    {endpoint.supportsPeriodFilter && (
                        <div className="space-y-3 rounded-lg border bg-muted/20 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-sm font-semibold">
                                    <CalendarRange className="h-4 w-4 text-[#2E7D32] dark:text-[#4CAF50]" />
                                    Filter Periode Waktu
                                </div>
                                <span className="text-[11px] text-muted-foreground">
                                    Pilih salah satu mode (tidak boleh digabung)
                                </span>
                            </div>

                            <Tabs
                                value={periodMode}
                                onValueChange={(v) => onPeriodModeChange(v as PeriodFilterMode)}
                            >
                                <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
                                    <TabsTrigger value="month_year" className="text-xs">
                                        Bulan &amp; Tahun
                                    </TabsTrigger>
                                    <TabsTrigger value="date_range" className="text-xs">
                                        Rentang Tanggal
                                    </TabsTrigger>
                                    <TabsTrigger value="date" className="text-xs">
                                        Tanggal Tunggal
                                    </TabsTrigger>
                                    <TabsTrigger value="default" className="text-xs">
                                        Default Bulan Ini
                                    </TabsTrigger>
                                </TabsList>

                                <TabsContent value="month_year" className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="period-year" className="font-mono text-xs">
                                            year
                                        </Label>
                                        <Input
                                            id="period-year"
                                            type="number"
                                            min={2020}
                                            max={2100}
                                            value={periodValues.year}
                                            onChange={(e) => onPeriodFieldChange('year', e.target.value)}
                                            className="h-9 font-mono text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="period-month" className="font-mono text-xs">
                                            month (opsional)
                                        </Label>
                                        <Select
                                            value={periodValues.month || 'all'}
                                            onValueChange={(v) => onPeriodFieldChange('month', v === 'all' ? '' : v)}
                                        >
                                            <SelectTrigger id="period-month" className="h-9 text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">Satu tahun penuh</SelectItem>
                                                {MONTH_OPTIONS.map((m) => (
                                                    <SelectItem key={m.value} value={m.value}>
                                                        {m.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </TabsContent>

                                <TabsContent value="date_range" className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="period-from" className="font-mono text-xs">
                                            date_from
                                        </Label>
                                        <Input
                                            id="period-from"
                                            type="date"
                                            value={periodValues.date_from}
                                            onChange={(e) => onPeriodFieldChange('date_from', e.target.value)}
                                            className="h-9 font-mono text-xs"
                                        />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="period-to" className="font-mono text-xs">
                                            date_to (maks. 366 hari)
                                        </Label>
                                        <Input
                                            id="period-to"
                                            type="date"
                                            value={periodValues.date_to}
                                            onChange={(e) => onPeriodFieldChange('date_to', e.target.value)}
                                            className="h-9 font-mono text-xs"
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="date" className="mt-3">
                                    <div className="max-w-xs space-y-1.5">
                                        <Label htmlFor="period-exact-date" className="font-mono text-xs">
                                            date (YYYY-MM-DD)
                                        </Label>
                                        <Input
                                            id="period-exact-date"
                                            type="date"
                                            value={periodValues.date}
                                            onChange={(e) => onPeriodFieldChange('date', e.target.value)}
                                            className="h-9 font-mono text-xs"
                                        />
                                    </div>
                                </TabsContent>

                                <TabsContent value="default" className="mt-3">
                                    <p className="text-xs text-muted-foreground">
                                        Tanpa query parameter tanggal/bulan: server otomatis menggunakan tanggal awal hingga akhir bulan berjalan.
                                    </p>
                                </TabsContent>
                            </Tabs>
                        </div>
                    )}

                    {endpoint.method === 'POST' && (
                        <div className="space-y-2.5 rounded-lg border bg-muted/20 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <Label htmlFor="playground-request-body" className="text-sm font-semibold">
                                    Request Body (JSON)
                                </Label>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={formatRequestBody}
                                        className="h-7 text-xs"
                                    >
                                        Rapikan JSON
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={onResetParams}
                                        className="h-7 text-xs"
                                    >
                                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                        Reset Default
                                    </Button>
                                </div>
                            </div>
                            <Textarea
                                id="playground-request-body"
                                value={bodyText}
                                onChange={(e) => onBodyChange(e.target.value)}
                                rows={11}
                                spellCheck={false}
                                className="font-mono text-xs leading-relaxed bg-background"
                                placeholder="{ ... }"
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Mendukung payload single object maupun batch <code className="font-mono">{`{ "activities": [...] }`}</code> (maks. 100 item).
                            </p>
                        </div>
                    )}

                    {endpoint.parameters.length > 0 && (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-semibold">Parameter Endpoint</h3>
                                <Button type="button" variant="ghost" size="sm" onClick={onResetParams} className="h-7 text-xs">
                                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                    Reset Parameter
                                </Button>
                            </div>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {endpoint.parameters.map((param) => (
                                    <ParameterFieldInput
                                        key={`${endpoint.id}-${param.name}`}
                                        param={param}
                                        value={paramValues[param.name] ?? ''}
                                        enums={enums}
                                        companies={companies}
                                        onChange={(val) => onParamChange(param.name, val)}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader className="pb-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Terminal className="h-4 w-4 text-[#2E7D32] dark:text-[#4CAF50]" />
                            Output Uji Coba &amp; Dokumentasi Response
                        </CardTitle>
                        {response && (
                            <div className="flex items-center gap-2">
                                <Badge variant="outline" className={`font-mono text-xs ${statusBadgeClass(response.status)}`}>
                                    {response.status} {response.statusText}
                                </Badge>
                                <span className="font-mono text-xs text-muted-foreground">
                                    {response.durationMs} ms
                                </span>
                            </div>
                        )}
                    </div>
                </CardHeader>

                <CardContent className="space-y-4">
                    {errorMessage && (
                        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                            {errorMessage}
                        </div>
                    )}

                    <Tabs defaultValue={response ? 'live' : 'sample'} key={response ? `live-${response.durationMs}` : endpoint.id}>
                        <TabsList>
                            <TabsTrigger value="live" className="text-xs">
                                Live Response {response ? `(${response.status})` : ''}
                            </TabsTrigger>
                            <TabsTrigger value="sample" className="text-xs">
                                Contoh Payload JSON
                            </TabsTrigger>
                            <TabsTrigger value="curl" className="text-xs">
                                Snippet cURL
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="live" className="mt-3 space-y-3">
                            {response ? (
                                <>
                                    {Object.keys(response.headers).length > 0 && (
                                        <div className="flex flex-wrap gap-2 text-[11px]">
                                            {Object.entries(response.headers).map(([key, val]) => (
                                                <span key={key} className="rounded border bg-muted/40 px-2 py-0.5 font-mono text-muted-foreground">
                                                    {key}: <strong className="text-foreground">{val}</strong>
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <div className="relative">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() => copyText(response.bodyText, 'response')}
                                            className="absolute top-2 right-2 z-10 h-7 px-2 text-xs"
                                        >
                                            {copiedKey === 'response' ? (
                                                <Check className="mr-1 h-3 w-3 text-emerald-600" />
                                            ) : (
                                                <Copy className="mr-1 h-3 w-3" />
                                            )}
                                            Salin JSON
                                        </Button>
                                        <pre className="max-h-[480px] overflow-auto rounded-lg border bg-zinc-950 p-4 pr-24 font-mono text-xs leading-relaxed text-zinc-100">
                                            {response.bodyText}
                                        </pre>
                                    </div>
                                </>
                            ) : (
                                <div className="rounded-lg border border-dashed bg-muted/20 p-6 text-center text-xs text-muted-foreground">
                                    Klik tombol <strong>Kirim Request</strong> di atas untuk memanggil endpoint{' '}
                                    <code className="font-mono">/api/v1{endpoint.path}</code> secara langsung dan melihat JSON hasilnya di sini.
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="sample" className="mt-3">
                            <pre className="max-h-[420px] overflow-auto rounded-lg border bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
                                {JSON.stringify(endpoint.sampleResponse, null, 2)}
                            </pre>
                        </TabsContent>

                        <TabsContent value="curl" className="mt-3">
                            <div className="relative">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyText(curlCommand, 'curl')}
                                    className="absolute top-2 right-2 z-10 h-7 px-2 text-xs"
                                >
                                    {copiedKey === 'curl' ? (
                                        <Check className="mr-1 h-3 w-3 text-emerald-600" />
                                    ) : (
                                        <Copy className="mr-1 h-3 w-3" />
                                    )}
                                    Salin cURL
                                </Button>
                                <pre className="overflow-x-auto rounded-lg border bg-zinc-950 p-4 pr-24 font-mono text-xs leading-relaxed text-zinc-100">
                                    {curlCommand}
                                </pre>
                            </div>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}
