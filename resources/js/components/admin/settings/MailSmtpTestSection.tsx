import { router, usePage } from '@inertiajs/react';
import { Loader2, Mail, Send } from 'lucide-react';
import { useState } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface MailSmtpTestSectionProps {
    defaultEmail?: string | null;
    hasUnsavedChanges: boolean;
}

export function MailSmtpTestSection({
    defaultEmail,
    hasUnsavedChanges,
}: MailSmtpTestSectionProps) {
    const page = usePage();
    const pageErrors = (page.props.errors ?? {}) as Record<string, string>;
    const [recipientEmail, setRecipientEmail] = useState(defaultEmail || '');
    const [sending, setSending] = useState(false);
    const [successNotice, setSuccessNotice] = useState<string | null>(null);

    const errorMessage =
        pageErrors.test_mail_recipient || pageErrors.recipient_email;

    const handleSendTestMail = () => {
        setSuccessNotice(null);

        router.post(
            '/admin/settings/test-mail',
            { recipient_email: recipientEmail },
            {
                preserveScroll: true,
                onStart: () => setSending(true),
                onFinish: () => setSending(false),
                onSuccess: () => {
                    setSuccessNotice(
                        `Email uji coba dikirim ke ${recipientEmail}. Periksa kotak masuk atau halaman Mail Logs.`
                    );
                },
            }
        );
    };

    return (
        <div className="mt-8 rounded-lg border border-border bg-muted/50 p-4 space-y-4">
            <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold">
                    <Mail className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                    Uji Coba Pengiriman Email (Test SMTP)
                </h4>
                <p className="mt-1 text-xs text-muted-foreground">
                    Kirim email uji coba menggunakan konfigurasi SMTP tersimpan. Hasil pengiriman juga otomatis tercatat di Mail Logs.
                </p>
            </div>

            {hasUnsavedChanges && (
                <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                    Anda memiliki perubahan konfigurasi yang belum disimpan. Klik <strong>Simpan Perubahan</strong> terlebih dahulu sebelum melakukan uji coba.
                </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                    <Label htmlFor="test-mail-recipient" className="text-xs font-medium">
                        Email Penerima Uji Coba
                    </Label>
                    <Input
                        id="test-mail-recipient"
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="nama@perusahaan.com"
                        disabled={sending}
                    />
                </div>
                <Button
                    type="button"
                    variant="secondary"
                    disabled={sending || !recipientEmail.trim()}
                    onClick={handleSendTestMail}
                >
                    {sending ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Mengirim...
                        </>
                    ) : (
                        <>
                            <Send className="mr-2 h-4 w-4" />
                            Kirim Email Uji Coba
                        </>
                    )}
                </Button>
            </div>

            <InputError message={errorMessage} />

            {successNotice && !errorMessage && (
                <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {successNotice}
                </p>
            )}
        </div>
    );
}
