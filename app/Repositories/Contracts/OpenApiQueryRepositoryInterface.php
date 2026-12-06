<?php

namespace App\Repositories\Contracts;

use App\Models\Ticket;
use Illuminate\Pagination\LengthAwarePaginator;

interface OpenApiQueryRepositoryInterface
{
    /**
     * Paginate engineers alongside batched ticket and attendance records/summaries.
     *
     * @param  array<string, mixed>  $filters
     */
    public function paginateEngineerRecords(
        array $filters,
        int $perPage = 10,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator;

    /**
     * Find a single engineer by user ID or employee_id with batched tickets & attendance.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>|null
     */
    public function findEngineerRecords(
        string $identifier,
        array $filters,
        ?int $scopedCompanyId = null,
    ): ?array;

    /**
     * Paginate engineer ticket records.
     *
     * @param  array<string, mixed>  $filters
     */
    public function paginateTickets(
        array $filters,
        int $perPage = 25,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator;

    public function findTicketByNo(string $ticketNo, ?int $scopedCompanyId = null): ?Ticket;

    /**
     * Paginate engineer daily attendance records.
     *
     * @param  array<string, mixed>  $filters
     */
    public function paginateAttendance(
        array $filters,
        int $perPage = 50,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator;

    /**
     * Paginate active engineers reference list.
     *
     * @param  array<string, mixed>  $filters
     */
    public function paginateEngineers(
        array $filters,
        int $perPage = 50,
        ?int $scopedCompanyId = null,
    ): LengthAwarePaginator;
}
