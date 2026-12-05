<?php

namespace App\Repositories\Contracts;

use App\Models\MailLog;
use Illuminate\Contracts\Pagination\Paginator;

interface MailLogRepositoryInterface
{
    /**
     * @param  array{search?: string|null, status?: string|null, date?: string|null}  $filters
     */
    public function getPaginatedLogs(array $filters, int $perPage = 25): Paginator;

    public function findByIdOrFail(int $id): MailLog;
}
