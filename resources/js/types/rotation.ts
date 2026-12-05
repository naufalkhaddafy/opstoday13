export type RotationType = 'workplace' | 'job' | 'combined';

export type RotationStatus =
    | 'draft'
    | 'requested'
    | 'assigned'
    | 'active'
    | 'completed'
    | 'cancelled'
    | 'rejected';

export type SowComplianceStatus =
    | 'matched'
    | 'gap_detected'
    | 'mismatch'
    | 'override_approved';

export type RotationRecommendation =
    | 'extend'
    | 'make_permanent'
    | 'return_origin'
    | 'needs_training';

export type EvaluatorRole = 'engineer' | 'pic' | 'supervisor' | 'client';

export interface ResponsiblePic {
    id: number;
    name: string;
    phone_number?: string | null;
    scope: string;
}

export interface PicUserOption {
    id: number;
    name: string;
    employee_id?: string | null;
    phone_number?: string | null;
}

export interface Sow {
    id: number;
    code: string;
    title: string;
    department?: string | null;
    pic_user_id?: number | null;
    pic_user?: PicUserOption | null;
    required_skills: string[];
    is_active: boolean;
    origin_rotations_count?: number;
    target_rotations_count?: number;
    created_at?: string;
}

export interface Workplace {
    id: number;
    code: string;
    name: string;
    region_or_site?: string | null;
    pic_user_id?: number | null;
    pic_user?: PicUserOption | null;
    is_active: boolean;
    origin_rotations_count?: number;
    target_rotations_count?: number;
    created_at?: string;
}

export interface RotationEvaluation {
    id: number;
    rotation_id: number;
    evaluator_id: number;
    evaluator?: {
        id: number;
        name: string;
        email: string;
    };
    evaluator_role: EvaluatorRole;
    technical_score: number;
    adaptability_score: number;
    sow_compliance_score: number;
    average_score: number;
    notes: string;
    recommendation?: RotationRecommendation | null;
    created_at?: string;
}

export interface RotationHistoryItem {
    id: number;
    action: string;
    actor_name: string;
    state_changes?: Record<string, any>;
    created_at: string;
}

export interface RotationItem {
    id: number;
    user_id: number;
    user?: {
        id: number;
        name: string;
        employee_id?: string | null;
        email?: string;
        phone_number?: string | null;
        company?: {
            id: number;
            name: string;
        } | null;
    };
    rotation_type: RotationType;
    status: RotationStatus;
    origin_sow?: Sow | null;
    target_sow?: Sow | null;
    sow_compliance_status?: SowComplianceStatus | null;
    sow_compliance_notes?: string | null;
    origin_workplace?: Workplace | null;
    target_workplace?: Workplace | null;
    responsible_pics?: ResponsiblePic[];
    can_evaluate?: boolean;
    can_review?: boolean;
    can_update?: boolean;
    my_evaluator_role?: EvaluatorRole;
    rejection_reason?: string | null;
    rejected_by?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    is_permanent: boolean;
    remaining_days?: number | null;
    reason?: string | null;
    requester?: {
        id: number;
        name: string;
    } | null;
    assigner?: {
        id: number;
        name: string;
    } | null;
    evaluations?: RotationEvaluation[];
    evaluations_count?: number | null;
    histories?: RotationHistoryItem[];
    created_at?: string;
    updated_at?: string;
}

export interface BookedRotationRange {
    start_date: string;
    end_date?: string | null;
    is_permanent?: boolean;
    status: string;
}

export interface SowCompatibilityResult {
    status: SowComplianceStatus;
    matching_skills: string[];
    missing_skills: string[];
    historical_skills_matched?: string[];
    historical_sows?: string[];
    compatibility_percentage: number;
    recommendation: string;
    notes: string;
}
