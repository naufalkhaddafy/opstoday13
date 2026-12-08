import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ApiEndpointDefinition } from '@/types/open-api-docs';

interface EndpointSidebarListProps {
    endpoints: ApiEndpointDefinition[];
    selectedId: string;
    onSelect: (endpointId: string) => void;
}

const TAG_ORDER: ApiEndpointDefinition['tag'][] = [
    'Engineers',
    'Tickets',
    'Attendance',
    'Daily Activities',
];

export function EndpointSidebarList({
    endpoints,
    selectedId,
    onSelect,
}: EndpointSidebarListProps) {
    return (
        <nav aria-label="Daftar Endpoint Open API" className="space-y-4">
            {TAG_ORDER.map((tag) => {
                const items = endpoints.filter((item) => item.tag === tag);

                if (items.length === 0) {
                    return null;
                }

                return (
                    <div key={tag} className="space-y-1.5">
                        <div className="px-2 text-xs font-semibold text-muted-foreground">
                            {tag}
                        </div>
                        <div className="space-y-1">
                            {items.map((endpoint) => {
                                const isActive = endpoint.id === selectedId;
                                const methodBadgeClass =
                                    endpoint.method === 'POST'
                                        ? 'border-amber-600/40 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                        : 'border-emerald-600/40 bg-emerald-500/15 text-emerald-800 dark:text-emerald-300';

                                return (
                                    <button
                                        key={endpoint.id}
                                        type="button"
                                        onClick={() => onSelect(endpoint.id)}
                                        className={cn(
                                            'w-full rounded-lg border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                            isActive
                                                ? 'border-[#2E7D32] bg-emerald-500/10 text-foreground dark:border-[#4CAF50]'
                                                : 'border-transparent bg-transparent hover:border-border hover:bg-muted/50'
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <Badge
                                                variant="outline"
                                                className={cn(
                                                    'px-1.5 py-0 font-mono text-[10px] font-semibold',
                                                    methodBadgeClass
                                                )}
                                            >
                                                {endpoint.method}
                                            </Badge>
                                            <span className="truncate font-mono text-[10px] text-muted-foreground">
                                                {endpoint.requiredScopes.join(', ')}
                                            </span>
                                        </div>
                                        <div className="mt-1.5 font-mono text-xs font-medium text-foreground">
                                            {endpoint.path}
                                        </div>
                                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                                            {endpoint.title}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </nav>
    );
}
