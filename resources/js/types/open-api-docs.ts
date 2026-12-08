import type { ApiCompanyOption } from '@/types/api-token';

export type PeriodFilterMode = 'month_year' | 'date_range' | 'date' | 'default';

export type ApiParameterControl =
    | 'text'
    | 'number'
    | 'boolean'
    | 'date'
    | 'datetime-local'
    | 'company'
    | 'include'
    | 'ticket_status'
    | 'presence_status'
    | 'timing_status';

export interface ApiEndpointParamDoc {
    name: string;
    in: 'path' | 'query';
    type: string;
    required?: boolean;
    defaultValue?: string;
    placeholder?: string;
    description: string;
    control: ApiParameterControl;
}

export interface ApiEndpointDefinition {
    id: string;
    method: 'GET' | 'POST';
    path: string;
    title: string;
    tag: 'Engineers' | 'Tickets' | 'Attendance' | 'Daily Activities';
    requiredScopes: string[];
    description: string;
    supportsPeriodFilter: boolean;
    parameters: ApiEndpointParamDoc[];
    defaultBody?: string;
    sampleResponse: Record<string, unknown>;
}

export interface OpenApiDocsPageProps {
    base_url: string;
    timezone: string;
    rate_limit: string;
    enums: {
        ticket_statuses: string[];
        presence_statuses: string[];
        timing_statuses: string[];
    };
    companies: ApiCompanyOption[];
}

export interface PlaygroundResponseState {
    status: number;
    statusText: string;
    durationMs: number;
    url: string;
    headers: Record<string, string>;
    bodyText: string;
    ok: boolean;
}
