<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ListTicketsRequest;
use App\Http\Resources\Api\V1\EngineerTicketResource;
use App\Models\ApiToken;
use App\Repositories\Contracts\OpenApiQueryRepositoryInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TicketApiController extends Controller
{
    public function __construct(
        private readonly OpenApiQueryRepositoryInterface $queries,
    ) {}

    public function index(ListTicketsRequest $request): AnonymousResourceCollection
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $filters = $request->resolvedFilters();
        $perPage = (int) ($filters['per_page'] ?? 25);

        $tickets = $this->queries->paginateTickets($filters, $perPage, $token->company_id);

        return EngineerTicketResource::collection($tickets)->additional([
            'meta_period' => [
                'date_from' => $filters['date_from'],
                'date_to' => $filters['date_to'],
                'mode' => $filters['period_mode'],
            ],
        ]);
    }

    public function show(Request $request, string $ticketNo): EngineerTicketResource|JsonResponse
    {
        /** @var ApiToken $token */
        $token = $request->attributes->get('api_token');
        $ticket = $this->queries->findTicketByNo($ticketNo, $token->company_id);

        if (! $ticket) {
            return response()->json([
                'message' => 'Ticket not found or outside token company scope.',
            ], 404);
        }

        return EngineerTicketResource::make($ticket);
    }
}
