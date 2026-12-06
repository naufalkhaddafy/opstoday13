export type BackupStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type BackupScope = 'full' | 'database_only' | 'media_only';
export type BackupFormat = 'portable';

export interface BackupConnectionOption {
    key: string;
    label: string;
    driver: string;
    database: string;
    available: boolean;
    driver_installed: boolean;
    is_default: boolean;
    error: string | null;
}

export interface BackupArchiveItem {
    id: number;
    uuid: string;
    filename: string;
    scope: BackupScope;
    source_connection: string | null;
    source_driver: string | null;
    format: BackupFormat;
    includes_media: boolean;
    file_size_bytes: number;
    file_size_human: string;
    checksum_sha256: string | null;
    status: BackupStatus;
    error_message: string | null;
    notes: string | null;
    metadata?: {
        tables?: Record<string, number>;
        total_rows?: number;
        media_files?: number;
        media_bytes?: number;
    } | null;
    is_restorable: boolean;
    creator?: {
        id: number;
        name: string;
    } | null;
    completed_at: string | null;
    created_at: string | null;
}

export interface BackupIndexProps {
    archives: {
        data: BackupArchiveItem[];
        links: {
            first?: string | null;
            last?: string | null;
            prev?: string | null;
            next?: string | null;
        };
        meta: {
            current_page: number;
            from: number | null;
            last_page: number;
            links?: Array<{ url: string | null; label: string; active: boolean }>;
            path?: string;
            per_page: number;
            to: number | null;
            total: number;
        };
    };
    connections: BackupConnectionOption[];
    archiveSupport: {
        zip: boolean;
        preferred_extension: string;
    };
}
