<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\MailLogFilterRequest;
use App\Http\Resources\Admin\MailLogDetailResource;
use App\Http\Resources\Admin\MailLogPageResource;
use App\Repositories\Contracts\MailLogRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;
use Inertia\Response;

class MailLogController extends Controller
{
    public function __construct(
        protected MailLogRepositoryInterface $mailLogs
    ) {}

    public function index(MailLogFilterRequest $request): Response
    {
        $filters = $request->validated();
        $logs = $this->mailLogs->getPaginatedLogs($filters, 25);

        return Inertia::render('admin/mail-logs/index', [
            'logs' => MailLogPageResource::collection($logs),
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? 'all',
                'date' => $filters['date'] ?? '',
            ],
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $log = $this->mailLogs->findByIdOrFail($id);

        return response()->json(MailLogDetailResource::make($log)->resolve());
    }
}
