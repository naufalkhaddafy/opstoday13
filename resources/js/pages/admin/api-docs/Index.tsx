import { Head, Link } from '@inertiajs/react';
import { BookOpen, Download, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { EndpointPlaygroundPanel } from '@/components/admin/api-docs/EndpointPlaygroundPanel';
import { EndpointSidebarList } from '@/components/admin/api-docs/EndpointSidebarList';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { OPEN_API_ENDPOINTS } from '@/constants/open-api-endpoints';
import { useOpenApiPlayground } from '@/hooks/use-open-api-playground';
import AppLayout from '@/layouts/app-layout';
import { BRAND_ICON_BOX, BRAND_PAGE_HEADER } from '@/lib/brand';
import type { BreadcrumbItem } from '@/types';
import type { OpenApiDocsPageProps } from '@/types/open-api-docs';

export default function ApiDocsIndex({
    base_url,
    timezone,
    rate_limit,
    enums,
    companies,
}: OpenApiDocsPageProps) {
    const [selectedEndpointId, setSelectedEndpointId] = useState(OPEN_API_ENDPOINTS[0].id);
    const [showToken, setShowToken] = useState(false);

    const activeEndpoint =
        OPEN_API_ENDPOINTS.find((item) => item.id === selectedEndpointId) ?? OPEN_API_ENDPOINTS[0];

    const playground = useOpenApiPlayground({
        baseUrl: base_url,
        endpoint: activeEndpoint,
    });

    return (
        <>
            <Head title="Open API Documentation & Playground" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className={`${BRAND_PAGE_HEADER} p-5`}>
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                        <div className="flex items-start gap-4">
                            <div className={BRAND_ICON_BOX}>
                                <BookOpen className="h-6 w-6" />
                            </div>
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                                        Open API v1 Documentation &amp; Playground
                                    </h1>
                                    <Badge
                                        variant="outline"
                                        className="border-emerald-600/40 bg-emerald-500/10 font-mono text-xs text-emerald-800 dark:text-emerald-300"
                                    >
                                        OpenAPI 3.0.3
                                    </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                    Dokumentasi interaktif endpoint JSON untuk integrasi data engineer, tiket, absensi, dan log aktivitas harian.
                                </p>
                                <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
                                    <span>
                                        Base URL: <code className="font-mono text-foreground">{base_url}</code>
                                    </span>
                                    <span>
                                        Timezone: <code className="font-mono text-foreground">{timezone}</code>
                                    </span>
                                    <span>
                                        Rate Limit: <code className="font-mono text-foreground">{rate_limit}</code>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" variant="outline" asChild>
                                <Link href="/admin/settings?tab=Open+API">
                                    <KeyRound className="mr-1.5 h-4 w-4" />
                                    Kelola Bearer Token
                                </Link>
                            </Button>
                            <Button type="button" variant="outline" asChild>
                                <a href="/admin/api-docs/spec?download=1">
                                    <Download className="mr-1.5 h-4 w-4" />
                                    Unduh OpenAPI JSON
                                </a>
                            </Button>
                        </div>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                            <ShieldCheck className="h-4 w-4 text-[#2E7D32] dark:text-[#4CAF50]" />
                            Otentikasi Uji Coba (Disimpan Sementara di Memori Browser)
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-12">
                        <div className="space-y-1.5 md:col-span-3">
                            <Label htmlFor="auth-header-mode" className="text-xs">
                                Metode Header
                            </Label>
                            <Select
                                value={playground.authHeaderMode}
                                onValueChange={(v) => playground.setAuthHeaderMode(v as 'bearer' | 'api_key')}
                            >
                                <SelectTrigger id="auth-header-mode" className="h-9 font-mono text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="bearer">Authorization: Bearer</SelectItem>
                                    <SelectItem value="api_key">X-Api-Key</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5 md:col-span-9">
                            <Label htmlFor="playground-bearer-token" className="text-xs">
                                API Token (Buat dari System Configuration &rarr; tab Open API)
                            </Label>
                            <div className="relative flex gap-2">
                                <div className="relative flex-1">
                                    <Input
                                        id="playground-bearer-token"
                                        type={showToken ? 'text' : 'password'}
                                        value={playground.bearerToken}
                                        onChange={(e) => playground.setBearerToken(e.target.value)}
                                        placeholder="Tempel token ops_... di sini untuk mencoba endpoint"
                                        autoComplete="off"
                                        className="h-9 pr-10 font-mono text-xs"
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setShowToken((prev) => !prev)}
                                        aria-label={showToken ? 'Sembunyikan token' : 'Tampilkan token'}
                                        className="absolute top-0 right-0 h-9 w-9 text-muted-foreground"
                                    >
                                        {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </Button>
                                </div>
                                {playground.bearerToken && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => playground.setBearerToken('')}
                                        className="h-9 shrink-0 text-xs"
                                    >
                                        Bersihkan
                                    </Button>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="lg:col-span-4 xl:col-span-3">
                        <Card>
                            <CardHeader className="pb-3">
                                <CardTitle className="text-sm font-semibold">
                                    Endpoint ({OPEN_API_ENDPOINTS.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <EndpointSidebarList
                                    endpoints={OPEN_API_ENDPOINTS}
                                    selectedId={activeEndpoint.id}
                                    onSelect={setSelectedEndpointId}
                                />
                            </CardContent>
                        </Card>
                    </div>

                    <div className="lg:col-span-8 xl:col-span-9">
                        <EndpointPlaygroundPanel
                            endpoint={activeEndpoint}
                            enums={enums}
                            companies={companies}
                            periodMode={playground.periodMode}
                            onPeriodModeChange={playground.setPeriodMode}
                            periodValues={playground.periodValues}
                            onPeriodFieldChange={playground.setPeriodField}
                            paramValues={playground.currentParams}
                            onParamChange={playground.setParamValue}
                            bodyText={playground.currentBodyText}
                            onBodyChange={playground.setBodyText}
                            onResetParams={playground.resetCurrentParams}
                            requestUrl={playground.requestUrl}
                            curlCommand={playground.curlCommand}
                            loading={playground.loading}
                            errorMessage={playground.errorMessage}
                            response={playground.response}
                            onExecute={playground.executeRequest}
                            hasToken={playground.bearerToken.trim().length > 0}
                        />
                    </div>
                </div>
            </div>
        </>
    );
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'System Configuration',
        href: '/admin/settings?tab=Open+API',
    },
    {
        title: 'Open API Docs',
        href: '/admin/api-docs',
    },
];

ApiDocsIndex.layout = (page: React.ReactNode) => (
    <AppLayout breadcrumbs={breadcrumbs}>{page}</AppLayout>
);
