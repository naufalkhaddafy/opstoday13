import { format } from 'date-fns';
import { useCallback, useMemo, useRef, useState } from 'react';
import type {
    ApiEndpointDefinition,
    PeriodFilterMode,
    PlaygroundResponseState,
} from '@/types/open-api-docs';

interface UseOpenApiPlaygroundOptions {
    baseUrl: string;
    endpoint: ApiEndpointDefinition;
}

function getDefaultPeriodValues(): Record<string, string> {
    const now = new Date();

    return {
        year: String(now.getFullYear()),
        month: String(now.getMonth() + 1),
        date: format(now, 'yyyy-MM-dd'),
        date_from: format(new Date(now.getFullYear(), now.getMonth(), 1), 'yyyy-MM-dd'),
        date_to: format(now, 'yyyy-MM-dd'),
    };
}

export function useOpenApiPlayground({ baseUrl, endpoint }: UseOpenApiPlaygroundOptions) {
    const [bearerToken, setBearerToken] = useState('');
    const [authHeaderMode, setAuthHeaderMode] = useState<'bearer' | 'api_key'>('bearer');
    const [periodMode, setPeriodMode] = useState<PeriodFilterMode>('month_year');
    const [periodValues, setPeriodValues] = useState<Record<string, string>>(getDefaultPeriodValues);
    const [paramValues, setParamValues] = useState<Record<string, Record<string, string>>>({});
    const [bodyTexts, setBodyTexts] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [response, setResponse] = useState<PlaygroundResponseState | null>(null);
    const abortRef = useRef<AbortController | null>(null);

    const currentBodyText = useMemo(() => {
        if (bodyTexts[endpoint.id] !== undefined) {
            return bodyTexts[endpoint.id];
        }

        return endpoint.defaultBody ?? '';
    }, [bodyTexts, endpoint.defaultBody, endpoint.id]);

    const setBodyText = useCallback(
        (value: string) => {
            setBodyTexts((prev) => ({
                ...prev,
                [endpoint.id]: value,
            }));
        },
        [endpoint.id]
    );

    const currentParams = useMemo(() => {
        const stored = paramValues[endpoint.id] ?? {};
        const merged: Record<string, string> = {};

        endpoint.parameters.forEach((param) => {
            if (stored[param.name] !== undefined) {
                merged[param.name] = stored[param.name];
            } else if (param.defaultValue !== undefined) {
                merged[param.name] = param.defaultValue;
            } else {
                merged[param.name] = '';
            }
        });

        return merged;
    }, [endpoint, paramValues]);

    const setParamValue = useCallback(
        (paramName: string, value: string) => {
            setParamValues((prev) => ({
                ...prev,
                [endpoint.id]: {
                    ...(prev[endpoint.id] ?? {}),
                    [paramName]: value,
                },
            }));
        },
        [endpoint.id]
    );

    const setPeriodField = useCallback((field: string, value: string) => {
        setPeriodValues((prev) => ({ ...prev, [field]: value }));
    }, []);

    const resetCurrentParams = useCallback(() => {
        setParamValues((prev) => {
            const next = { ...prev };
            delete next[endpoint.id];

            return next;
        });
        setBodyTexts((prev) => {
            const next = { ...prev };
            delete next[endpoint.id];

            return next;
        });
        setPeriodValues(getDefaultPeriodValues());
        setErrorMessage(null);
    }, [endpoint.id]);

    const requestUrl = useMemo(() => {
        let resolvedPath = endpoint.path;

        endpoint.parameters
            .filter((p) => p.in === 'path')
            .forEach((param) => {
                const rawVal = currentParams[param.name]?.trim() || `{${param.name}}`;
                const encodedVal = rawVal.startsWith('{') ? rawVal : encodeURIComponent(rawVal);
                resolvedPath = resolvedPath.replace(`{${param.name}}`, encodedVal);
            });

        const searchParams = new URLSearchParams();

        if (endpoint.supportsPeriodFilter) {
            if (periodMode === 'date' && periodValues.date) {
                searchParams.set('date', periodValues.date);
            } else if (periodMode === 'date_range') {
                if (periodValues.date_from) {
                    searchParams.set('date_from', periodValues.date_from);
                }

                if (periodValues.date_to) {
                    searchParams.set('date_to', periodValues.date_to);
                }
            } else if (periodMode === 'month_year') {
                if (periodValues.year) {
                    searchParams.set('year', periodValues.year);
                }

                if (periodValues.month) {
                    searchParams.set('month', periodValues.month);
                }
            }
        }

        endpoint.parameters
            .filter((p) => p.in === 'query')
            .forEach((param) => {
                const value = currentParams[param.name]?.trim();

                if (!value) {
                    return;
                }

                if (param.control === 'datetime-local' && value.length === 16) {
                    searchParams.set(param.name, `${value}:00`);
                } else {
                    searchParams.set(param.name, value);
                }
            });

        const cleanBase = baseUrl.replace(/\/+$/, '');
        const queryString = searchParams.toString();

        return `${cleanBase}${resolvedPath}${queryString ? `?${queryString}` : ''}`;
    }, [baseUrl, currentParams, endpoint, periodMode, periodValues]);

    const hasUnfilledPathParam = useMemo(() => {
        return endpoint.parameters
            .filter((p) => p.in === 'path' && p.required)
            .some((p) => !currentParams[p.name]?.trim());
    }, [currentParams, endpoint.parameters]);

    const curlCommand = useMemo(() => {
        const displayToken = bearerToken.trim() || '<TOKEN_BEARER_ANDA>';
        const authHeader =
            authHeaderMode === 'bearer'
                ? `Authorization: Bearer ${displayToken}`
                : `X-Api-Key: ${displayToken}`;

        if (endpoint.method === 'POST') {
            const safeBody = (currentBodyText || '{}').replace(/'/g, `'\\''`);

            return `curl -s -X POST \\\n  -H "Accept: application/json" \\\n  -H "Content-Type: application/json" \\\n  -H "${authHeader}" \\\n  -d '${safeBody}' \\\n  "${requestUrl}"`;
        }

        return `curl -s -X GET \\\n  -H "Accept: application/json" \\\n  -H "${authHeader}" \\\n  "${requestUrl}"`;
    }, [authHeaderMode, bearerToken, currentBodyText, endpoint.method, requestUrl]);

    const executeRequest = useCallback(async () => {
        if (hasUnfilledPathParam) {
            setErrorMessage('Mohon isi seluruh Path Parameter yang wajib terlebih dahulu.');

            return;
        }

        if (endpoint.method === 'POST') {
            try {
                JSON.parse(currentBodyText || '{}');
            } catch {
                setErrorMessage('Request Body bukan format JSON yang valid. Mohon periksa kembali.');

                return;
            }
        }

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        setErrorMessage(null);

        const headers: Record<string, string> = {
            Accept: 'application/json',
        };

        if (endpoint.method === 'POST') {
            headers['Content-Type'] = 'application/json';
        }

        const trimmedToken = bearerToken.trim();

        if (trimmedToken) {
            if (authHeaderMode === 'bearer') {
                headers.Authorization = `Bearer ${trimmedToken}`;
            } else {
                headers['X-Api-Key'] = trimmedToken;
            }
        }

        const startedAt = performance.now();

        try {
            const res = await fetch(requestUrl, {
                method: endpoint.method,
                headers,
                body: endpoint.method === 'POST' ? currentBodyText || '{}' : undefined,
                signal: controller.signal,
            });

            const durationMs = Math.round(performance.now() - startedAt);
            const rawText = await res.text();
            let formattedBody = rawText;

            try {
                formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
            } catch {
                // Keep raw text when response is not JSON
            }

            const pickedHeaders: Record<string, string> = {};
            ['content-type', 'cache-control', 'x-ratelimit-limit', 'x-ratelimit-remaining', 'retry-after'].forEach(
                (name) => {
                    const value = res.headers.get(name);

                    if (value !== null) {
                        pickedHeaders[name] = value;
                    }
                }
            );

            setResponse({
                status: res.status,
                statusText: res.statusText,
                durationMs,
                url: requestUrl,
                headers: pickedHeaders,
                bodyText: formattedBody,
                ok: res.ok,
            });
        } catch (err) {
            if ((err as Error).name === 'AbortError') {
                return;
            }

            setErrorMessage((err as Error).message || 'Gagal menghubungi endpoint API.');
        } finally {
            setLoading(false);
        }
    }, [authHeaderMode, bearerToken, currentBodyText, endpoint.method, hasUnfilledPathParam, requestUrl]);

    return {
        bearerToken,
        setBearerToken,
        authHeaderMode,
        setAuthHeaderMode,
        periodMode,
        setPeriodMode,
        periodValues,
        setPeriodField,
        currentParams,
        setParamValue,
        currentBodyText,
        setBodyText,
        resetCurrentParams,
        requestUrl,
        curlCommand,
        hasUnfilledPathParam,
        loading,
        errorMessage,
        response,
        executeRequest,
    };
}
