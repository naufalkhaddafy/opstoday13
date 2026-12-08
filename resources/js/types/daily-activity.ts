export interface DailyActivityShiftOption {
    id: number;
    name: string;
    code: string | null;
}

export interface DailyActivityCompanyOption {
    id: number;
    name: string;
}

export interface DailyActivityEngineerOption {
    id: number;
    name: string;
    employee_id: string | null;
    company_id: number | null;
}

export interface DailyActivityItem {
    id: number;
    activity_date: string;
    activity: string;
    description: string | null;
    source: string;
    shift_id: number | null;
    shift_name: string | null;
    shift: DailyActivityShiftOption | null;
    user: {
        id: number;
        name: string;
        employee_id: string | null;
        company: { id: number; name: string } | null;
        group: { id: number; name: string } | null;
    } | null;
    creator: {
        id: number;
        name: string;
    } | null;
    can_edit: boolean;
    can_delete: boolean;
    created_at: string | null;
    updated_at: string | null;
}

export interface DailyActivitySummary {
    total: number;
    web_count: number;
    api_count: number;
    contributors_count: number;
}

export interface DailyActivityFilters {
    search: string;
    date_from: string;
    date_to: string;
    shift_id: string;
    source: string;
    company_id: string;
    user_id: string;
}

export interface DailyActivityPageProps {
    activities: {
        data: DailyActivityItem[];
        meta: {
            current_page: number;
            last_page: number;
            per_page: number;
            total: number;
            from: number | null;
            to: number | null;
            links: { url: string | null; label: string; active: boolean }[];
        };
        links: {
            first: string | null;
            last: string | null;
            prev: string | null;
            next: string | null;
        };
    };
    summary: DailyActivitySummary;
    filters: DailyActivityFilters;
    shifts: DailyActivityShiftOption[];
    companies: DailyActivityCompanyOption[];
    engineers: DailyActivityEngineerOption[];
    can_select_user: boolean;
}
