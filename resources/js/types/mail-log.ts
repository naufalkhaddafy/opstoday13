export type MailLogStatus = 'sending' | 'sent' | 'failed';

export interface MailLogItem {
    id: number;
    recipient_email: string;
    recipient_name?: string | null;
    subject: string;
    mailable?: string | null;
    mailer?: string | null;
    status: MailLogStatus;
    sent_at?: string | null;
    created_at?: string | null;
}

export interface MailLogDetail extends MailLogItem {
    uuid: string;
    message_id?: string | null;
    error_message?: string | null;
    metadata?: Record<string, unknown> | null;
    updated_at?: string | null;
}

export interface MailLogFilters {
    search?: string;
    status?: string;
    date?: string;
}
