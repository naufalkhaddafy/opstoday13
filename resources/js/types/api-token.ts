export interface ApiCompanyOption {
    id: number;
    name: string;
}

export interface ApiTokenItem {
    id: number;
    name: string;
    token_prefix: string;
    abilities: string[];
    company: ApiCompanyOption | null;
    is_active: boolean;
    is_expired: boolean;
    last_used_at: string | null;
    last_used_ip: string | null;
    expires_at: string | null;
    creator: {
        id: number;
        name: string;
    } | null;
    created_at: string | null;
}

export interface NewApiTokenFlash {
    id: number;
    name: string;
    token_prefix: string;
    plain_text_token: string;
}
