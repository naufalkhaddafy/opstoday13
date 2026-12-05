<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $settings = [
            // SLA Group
            ['group' => 'SLA Threshold', 'key' => 'sla_response_time_green', 'value' => '60', 'type' => 'integer', 'description' => 'Response time threshold (menit) — hijau jika <= ini'],
            ['group' => 'SLA Threshold', 'key' => 'sla_resolution_time_green', 'value' => '120', 'type' => 'integer', 'description' => 'Resolution time threshold (menit) — hijau jika <= ini'],
            ['group' => 'SLA Threshold', 'key' => 'sla_work_duration_hours', 'value' => '8', 'type' => 'integer', 'description' => 'Work duration target (jam)'],
            ['group' => 'SLA Threshold', 'key' => 'sla_aging_days', 'value' => '3', 'type' => 'integer', 'description' => 'Aging ticket threshold (hari)'],
            ['group' => 'SLA Threshold', 'key' => 'sla_high_ticket_load', 'value' => '10', 'type' => 'integer', 'description' => 'High ticket load threshold dalam 24 jam'],
            ['group' => 'SLA Threshold', 'key' => 'attendance_late_grace_minutes', 'value' => '0', 'type' => 'integer', 'description' => 'Toleransi keterlambatan dalam menit'],

            // Scheduler Group
            ['group' => 'Scheduler', 'key' => 'wa_morning_schedule', 'value' => '10:00', 'type' => 'string', 'description' => 'Jadwal Ops Snapshot Morning'],
            ['group' => 'Scheduler', 'key' => 'wa_evening_schedule', 'value' => '19:00', 'type' => 'string', 'description' => 'Jadwal Ops Snapshot Evening'],
            ['group' => 'Scheduler', 'key' => 'sync_open_tickets_interval', 'value' => '1', 'type' => 'integer', 'description' => 'Interval sinkronisasi tiket open (menit)'],
            ['group' => 'Scheduler', 'key' => 'sync_attendance_interval', 'value' => '1', 'type' => 'integer', 'description' => 'Interval sinkronisasi absensi (menit)'],
            ['group' => 'Scheduler', 'key' => 'sync_completed_tickets_cron', 'value' => '0 6,18 * * *', 'type' => 'string', 'description' => 'Cron interval sinkronisasi tiket completed'],
            ['group' => 'Scheduler', 'key' => 'sync_sharepoint_initiatives_cron', 'value' => '0 * * * *', 'type' => 'string', 'description' => 'Cron interval sinkronisasi SharePoint Initiatives'],
            ['group' => 'Scheduler', 'key' => 'leave_reminders_cron', 'value' => '0 9 * * *', 'type' => 'string', 'description' => 'Jadwal reminder approval cuti pending lebih dari 24 jam'],

            // AI Configuration Group
            ['group' => 'AI Integrations', 'key' => 'ai_backfill_days', 'value' => '30', 'type' => 'integer', 'description' => 'Batas waktu (hari) untuk proses Backfill AI'],

            // Mail / SMTP Configuration Group
            ['group' => 'Mail / SMTP', 'key' => 'mail_mailer', 'value' => (string) config('mail.default', 'log'), 'type' => 'string', 'description' => 'Driver mail aktif (MAIL_MAILER: smtp, log, failover, array)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_scheme', 'value' => (string) (config('mail.mailers.smtp.scheme') ?? 'none'), 'type' => 'string', 'description' => 'Skema / enkripsi koneksi SMTP (MAIL_SCHEME: none, smtp, smtps, tls)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_host', 'value' => (string) config('mail.mailers.smtp.host', '127.0.0.1'), 'type' => 'string', 'description' => 'Alamat host server SMTP (MAIL_HOST)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_port', 'value' => (string) config('mail.mailers.smtp.port', 2525), 'type' => 'integer', 'description' => 'Port server SMTP (MAIL_PORT: 587 / 465 / 2525)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_username', 'value' => (string) (config('mail.mailers.smtp.username') ?? ''), 'type' => 'string', 'description' => 'Username autentikasi SMTP (MAIL_USERNAME)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_password', 'value' => '', 'type' => 'secret', 'description' => 'Password / App Password SMTP (MAIL_PASSWORD, disimpan terenkripsi; kosongkan jika tetap pakai nilai tersimpan/.env)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_from_address', 'value' => (string) config('mail.from.address', 'hello@example.com'), 'type' => 'string', 'description' => 'Alamat email pengirim default (MAIL_FROM_ADDRESS)'],
            ['group' => 'Mail / SMTP', 'key' => 'mail_from_name', 'value' => (string) config('mail.from.name', config('app.name', 'OpsToday')), 'type' => 'string', 'description' => 'Nama pengirim email default (MAIL_FROM_NAME)'],
        ];

        foreach ($settings as $setting) {
            Setting::firstOrCreate(
                ['key' => $setting['key']],
                $setting
            );
        }
    }
}
