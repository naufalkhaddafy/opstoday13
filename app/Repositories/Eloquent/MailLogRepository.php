<?php

namespace App\Repositories\Eloquent;

use App\Models\MailLog;
use App\Repositories\Contracts\MailLogRepositoryInterface;
use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Builder;

class MailLogRepository implements MailLogRepositoryInterface
{
    public function getPaginatedLogs(array $filters, int $perPage = 25): Paginator
    {
        $query = MailLog::query()
            ->select([
                'id',
                'recipient_email',
                'recipient_name',
                'subject',
                'mailable',
                'mailer',
                'status',
                'sent_at',
                'created_at',
            ])
            ->latest('id');

        if (!empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function (Builder $q) use ($search): void {
                $q->where('recipient_email', 'like', "%{$search}%")
                    ->orWhere('recipient_name', 'like', "%{$search}%")
                    ->orWhere('subject', 'like', "%{$search}%")
                    ->orWhere('mailable', 'like', "%{$search}%");
            });
        }

        if (!empty($filters['status']) && $filters['status'] !== 'all') {
            $query->where('status', $filters['status']);
        }

        if (!empty($filters['date'])) {
            $query->whereDate('created_at', $filters['date']);
        }

        return $query->simplePaginate($perPage)->withQueryString();
    }

    public function findByIdOrFail(int $id): MailLog
    {
        return MailLog::query()->findOrFail($id);
    }
}
