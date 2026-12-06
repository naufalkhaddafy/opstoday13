<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreApiTokenRequest;
use App\Models\ApiToken;
use App\Repositories\Contracts\ApiTokenRepositoryInterface;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;

class ApiTokenController extends Controller
{
    use AuthorizesRequests;
    public function __construct(
        private readonly ApiTokenRepositoryInterface $apiTokens,
    ) {}

    public function store(StoreApiTokenRequest $request): RedirectResponse
    {
        $this->authorize('create', ApiToken::class);
        $validated = $request->validated();

        $expiresAt = ! empty($validated['expires_at'])
            ? CarbonImmutable::parse((string) $validated['expires_at'], config('app.timezone'))->endOfDay()
            : null;

        $created = $this->apiTokens->createToken([
            'name' => $validated['name'],
            'abilities' => $validated['abilities'],
            'company_id' => $validated['company_id'] ?? null,
            'expires_at' => $expiresAt,
            'created_by' => $request->user()->id,
        ]);

        Inertia::flash('new_api_token', [
            'id' => $created['token']->id,
            'name' => $created['token']->name,
            'token_prefix' => $created['token']->token_prefix,
            'plain_text_token' => $created['plain_text_token'],
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "API Bearer Token \"{$created['token']->name}\" berhasil dibuat.",
        ]);

        return back();
    }

    public function toggle(int $id): RedirectResponse
    {
        $token = $this->apiTokens->findOrFail($id);
        $this->authorize('update', $token);

        $updated = $this->apiTokens->setActive($token, ! $token->is_active);
        $statusLabel = $updated->is_active ? 'diaktifkan' : 'dinonaktifkan';

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Token \"{$updated->name}\" berhasil {$statusLabel}.",
        ]);

        return back();
    }

    public function destroy(int $id): RedirectResponse
    {
        $token = $this->apiTokens->findOrFail($id);
        $this->authorize('delete', $token);

        $name = $token->name;
        $this->apiTokens->deleteToken($token);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Token \"{$name}\" berhasil dicabut dan dihapus.",
        ]);

        return back();
    }
}
