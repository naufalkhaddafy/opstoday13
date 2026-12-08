<?php

namespace App\Services\Api;

use App\Enums\AttendancePresenceStatus;
use App\Enums\AttendanceTimingStatus;
use App\Enums\TicketStatus;

class OpenApiSpecBuilder
{
    /**
     * Build an OpenAPI 3.0.3 JSON-serializable specification matching the active /api/v1 endpoints.
     *
     * @return array<string, mixed>
     */
    public function build(string $baseUrl): array
    {
        $ticketStatuses = array_map(static fn (TicketStatus $s) => $s->value, TicketStatus::cases());
        $presenceStatuses = array_map(static fn (AttendancePresenceStatus $s) => $s->value, AttendancePresenceStatus::cases());
        $timingStatuses = array_map(static fn (AttendanceTimingStatus $s) => $s->value, AttendanceTimingStatus::cases());

        return [
            'openapi' => '3.0.3',
            'info' => [
                'title' => config('app.name', 'OpsToday') . ' Open API v1',
                'version' => '1.0.0',
                'description' => 'Read-only JSON API untuk integrasi automation mengambil data engineer, record tiket, dan absensi harian.',
            ],
            'servers' => [
                [
                    'url' => rtrim($baseUrl, '/'),
                    'description' => 'Server Aktif',
                ],
            ],
            'security' => [
                ['bearerAuth' => []],
                ['apiKeyAuth' => []],
            ],
            'tags' => [
                ['name' => 'Engineers', 'description' => 'Daftar engineer dan record gabungan tiket + absensi berbasis engineer'],
                ['name' => 'Tickets', 'description' => 'Record tiket engineer dan detail tiket'],
                ['name' => 'Attendance', 'description' => 'Record absensi harian engineer'],
            ],
            'paths' => [
                '/engineers/records' => [
                    'get' => [
                        'tags' => ['Engineers'],
                        'summary' => 'Daftar Engineer beserta Record Tiket & Absensi (JSON Gabungan)',
                        'description' => 'Endpoint utama untuk otomasi: mengambil daftar engineer paginasi beserta ringkasan & record tiket dan/atau absensi harian pada periode tertentu. Memerlukan scope tickets:read dan/atau attendance:read sesuai parameter include.',
                        'parameters' => [
                            ...$this->periodFilterParameters(),
                            ['name' => 'include', 'in' => 'query', 'schema' => ['type' => 'string', 'default' => 'tickets,attendance'], 'description' => 'Kombinasi koma: tickets, attendance, atau tickets,attendance'],
                            ['name' => 'include_records', 'in' => 'query', 'schema' => ['type' => 'boolean', 'default' => true], 'description' => 'Sertakan array records atau hanya summary (true/false)'],
                            ['name' => 'include_inactive', 'in' => 'query', 'schema' => ['type' => 'boolean', 'default' => false]],
                            ['name' => 'search', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 100], 'description' => 'Cari nama atau employee_id engineer'],
                            ['name' => 'engineer_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'employee_id', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 64]],
                            ['name' => 'company_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'group_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $ticketStatuses]],
                            ['name' => 'presence_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $presenceStatuses]],
                            ['name' => 'timing_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $timingStatuses]],
                            ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 25, 'default' => 10]],
                        ],
                        'responses' => $this->standardResponses('EngineerCombinedCollectionResponse'),
                    ],
                ],
                '/engineers/{identifier}/records' => [
                    'get' => [
                        'tags' => ['Engineers'],
                        'summary' => 'Record Tiket & Absensi untuk 1 Engineer',
                        'description' => 'Mengambil data gabungan tiket dan absensi untuk 1 engineer berdasarkan numeric id atau employee_id.',
                        'parameters' => [
                            ['name' => 'identifier', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string'], 'description' => 'User ID numerik atau Employee ID engineer'],
                            ...$this->periodFilterParameters(),
                            ['name' => 'include', 'in' => 'query', 'schema' => ['type' => 'string', 'default' => 'tickets,attendance']],
                            ['name' => 'include_records', 'in' => 'query', 'schema' => ['type' => 'boolean', 'default' => true]],
                            ['name' => 'status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $ticketStatuses]],
                            ['name' => 'presence_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $presenceStatuses]],
                            ['name' => 'timing_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $timingStatuses]],
                        ],
                        'responses' => $this->standardResponses('EngineerCombinedSingleResponse', true),
                    ],
                ],
                '/engineers' => [
                    'get' => [
                        'tags' => ['Engineers'],
                        'summary' => 'Daftar Profil Kerja Engineer',
                        'description' => 'Memerlukan scope engineers:read.',
                        'parameters' => [
                            ['name' => 'search', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 100]],
                            ['name' => 'employee_id', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 64]],
                            ['name' => 'company_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'group_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'include_inactive', 'in' => 'query', 'schema' => ['type' => 'boolean', 'default' => false]],
                            ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'default' => 50]],
                        ],
                        'responses' => $this->standardResponses('EngineerCollectionResponse'),
                    ],
                ],
                '/tickets' => [
                    'get' => [
                        'tags' => ['Tickets'],
                        'summary' => 'Daftar Record Tiket Engineer',
                        'description' => 'Memerlukan scope tickets:read.',
                        'parameters' => [
                            ...$this->periodFilterParameters(),
                            ['name' => 'status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $ticketStatuses]],
                            ['name' => 'search', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 100]],
                            ['name' => 'only_assigned', 'in' => 'query', 'schema' => ['type' => 'boolean']],
                            ['name' => 'updated_since', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date-time']],
                            ['name' => 'engineer_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'employee_id', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 64]],
                            ['name' => 'company_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'group_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'default' => 25]],
                        ],
                        'responses' => $this->standardResponses('TicketCollectionResponse'),
                    ],
                ],
                '/tickets/{ticketNo}' => [
                    'get' => [
                        'tags' => ['Tickets'],
                        'summary' => 'Detail 1 Tiket berdasarkan Nomor Tiket',
                        'description' => 'Memerlukan scope tickets:read.',
                        'parameters' => [
                            ['name' => 'ticketNo', 'in' => 'path', 'required' => true, 'schema' => ['type' => 'string']],
                        ],
                        'responses' => $this->standardResponses('TicketSingleResponse', true),
                    ],
                ],
                '/attendance' => [
                    'get' => [
                        'tags' => ['Attendance'],
                        'summary' => 'Daftar Record Absensi Harian Engineer',
                        'description' => 'Memerlukan scope attendance:read.',
                        'parameters' => [
                            ...$this->periodFilterParameters(),
                            ['name' => 'presence_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $presenceStatuses]],
                            ['name' => 'timing_status', 'in' => 'query', 'schema' => ['type' => 'string', 'enum' => $timingStatuses]],
                            ['name' => 'updated_since', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date-time']],
                            ['name' => 'engineer_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'employee_id', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 64]],
                            ['name' => 'company_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'group_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'default' => 50]],
                        ],
                        'responses' => $this->standardResponses('AttendanceCollectionResponse'),
                    ],
                ],
                '/daily-activities' => [
                    'get' => [
                        'tags' => ['Daily Activities'],
                        'summary' => 'Daftar Daily Activity Log Engineer',
                        'description' => 'Memerlukan scope daily-activities:read.',
                        'parameters' => [
                            ...$this->periodFilterParameters(),
                            ['name' => 'engineer_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'employee_id', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 64]],
                            ['name' => 'company_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'group_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'shift_id', 'in' => 'query', 'schema' => ['type' => 'integer']],
                            ['name' => 'source', 'in' => 'query', 'schema' => ['type' => 'string']],
                            ['name' => 'search', 'in' => 'query', 'schema' => ['type' => 'string', 'maxLength' => 100]],
                            ['name' => 'per_page', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'default' => 25]],
                        ],
                        'responses' => $this->standardResponses('DailyActivityCollectionResponse'),
                    ],
                    'post' => [
                        'tags' => ['Daily Activities'],
                        'summary' => 'Catat Daily Activity Log (Single atau Batch)',
                        'description' => 'Memerlukan scope daily-activities:write. Mendukung object tunggal atau array activities (maks. 100 item). Shift mendukung shift_id, shift_code, teks bebas (shift / shift_name), atau auto-detect dari roster bila dikosongkan.',
                        'requestBody' => [
                            'required' => true,
                            'content' => [
                                'application/json' => [
                                    'schema' => ['$ref' => '#/components/schemas/DailyActivityWritePayload'],
                                ],
                            ],
                        ],
                        'responses' => [
                            '201' => [
                                'description' => 'Daily activity berhasil dicatat',
                                'content' => [
                                    'application/json' => [
                                        'schema' => ['type' => 'object'],
                                    ],
                                ],
                            ],
                            '401' => ['description' => 'Unauthorized'],
                            '403' => ['description' => 'Forbidden (scope atau company scope tidak sesuai)'],
                            '422' => ['description' => 'Validation Error'],
                            '429' => ['description' => 'Too Many Requests'],
                        ],
                    ],
                ],
            ],
            'components' => [
                'securitySchemes' => [
                    'bearerAuth' => [
                        'type' => 'http',
                        'scheme' => 'bearer',
                        'description' => 'Bearer token dibuat dari System Configuration -> Open API',
                    ],
                    'apiKeyAuth' => [
                        'type' => 'apiKey',
                        'in' => 'header',
                        'name' => 'X-Api-Key',
                    ],
                ],
                'schemas' => [
                    'EngineerSummary' => [
                        'type' => 'object',
                        'properties' => [
                            'id' => ['type' => 'integer'],
                            'employee_id' => ['type' => 'string', 'nullable' => true],
                            'name' => ['type' => 'string'],
                            'is_active' => ['type' => 'boolean'],
                            'company' => ['type' => 'object', 'nullable' => true],
                            'group' => ['type' => 'object', 'nullable' => true],
                        ],
                    ],
                    'EngineerCombinedCollectionResponse' => [
                        'type' => 'object',
                        'properties' => [
                            'data' => ['type' => 'array', 'items' => ['type' => 'object']],
                            'meta' => ['type' => 'object'],
                            'meta_period' => ['type' => 'object'],
                        ],
                    ],
                    'EngineerCombinedSingleResponse' => ['type' => 'object'],
                    'EngineerCollectionResponse' => ['type' => 'object'],
                    'TicketCollectionResponse' => ['type' => 'object'],
                    'TicketSingleResponse' => ['type' => 'object'],
                    'AttendanceCollectionResponse' => ['type' => 'object'],
                    'DailyActivityCollectionResponse' => ['type' => 'object'],
                    'DailyActivityWritePayload' => [
                        'type' => 'object',
                        'properties' => [
                            'employee_id' => ['type' => 'string', 'example' => 'EMP-001'],
                            'engineer_id' => ['type' => 'integer'],
                            'activity_date' => ['type' => 'string', 'format' => 'date', 'example' => '2026-12-08'],
                            'activity' => ['type' => 'string', 'example' => 'Preventive Maintenance Switch Core'],
                            'description' => ['type' => 'string', 'nullable' => true],
                            'shift_id' => ['type' => 'integer', 'nullable' => true],
                            'shift_code' => ['type' => 'string', 'nullable' => true],
                            'shift_name' => ['type' => 'string', 'nullable' => true, 'example' => 'Shift Pagi'],
                            'source' => ['type' => 'string', 'nullable' => true, 'example' => 'api'],
                            'activities' => ['type' => 'array', 'items' => ['type' => 'object']],
                        ],
                    ],
                ],
            ],
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function periodFilterParameters(): array
    {
        return [
            ['name' => 'date', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date'], 'description' => 'Filter 1 tanggal spesifik (YYYY-MM-DD). Jangan digabung dengan date_from/date_to atau year/month.'],
            ['name' => 'date_from', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date'], 'description' => 'Tanggal mulai (YYYY-MM-DD), maksimal rentang 366 hari.'],
            ['name' => 'date_to', 'in' => 'query', 'schema' => ['type' => 'string', 'format' => 'date'], 'description' => 'Tanggal selesai (YYYY-MM-DD), harus >= date_from.'],
            ['name' => 'year', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 2020, 'maximum' => 2100], 'description' => 'Tahun (contoh: 2026).'],
            ['name' => 'month', 'in' => 'query', 'schema' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 12], 'description' => 'Bulan 1-12 (jika tanpa year, menggunakan tahun berjalan).'],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function standardResponses(string $schemaRef, bool $includeNotFound = false): array
    {
        $responses = [
            '200' => [
                'description' => 'Sukses',
                'content' => [
                    'application/json' => [
                        'schema' => ['$ref' => "#/components/schemas/{$schemaRef}"],
                    ],
                ],
            ],
            '401' => ['description' => 'Unauthorized (token tidak valid, nonaktif, atau kedaluwarsa)'],
            '403' => ['description' => 'Forbidden (scope ability token tidak mencukupi)'],
            '422' => ['description' => 'Validation Error (parameter filter atau kombinasi periode tidak valid)'],
            '429' => ['description' => 'Too Many Requests (melebihi batas 60 request/menit)'],
        ];

        if ($includeNotFound) {
            $responses['404'] = ['description' => 'Resource tidak ditemukan atau di luar cakupan perusahaan token'];
        }

        return $responses;
    }
}
