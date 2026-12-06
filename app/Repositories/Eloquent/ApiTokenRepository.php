<?php

namespace App\Repositories\Eloquent;

use App\Models\ApiToken;
use App\Repositories\Contracts\ApiTokenRepositoryInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Str;

class ApiTokenRepository implements ApiTokenRepositoryInterface
{
    public function listAllForAdmin(): Collection
    {
        return ApiToken::query()
            ->with(['company:id,name', 'creator:id,name'])
            ->orderByDesc('created_at')
            ->get();
    }

    public function createToken(array $attributes): array
    {
        $plainText = 'ops_' . Str::random(48);

        $token = ApiToken::create([
            'name' => $attributes['name'],
            'token_prefix' => substr($plainText, 0, 12),
            'token_hash' => hash('sha256', $plainText),
            'abilities' => $attributes['abilities'],
            'company_id' => $attributes['company_id'] ?? null,
            'is_active' => true,
            'expires_at' => $attributes['expires_at'] ?? null,
            'created_by' => $attributes['created_by'],
        ]);

        $token->load(['company:id,name', 'creator:id,name']);

        return [
            'token' => $token,
            'plain_text_token' => $plainText,
        ];
    }

    public function findByPlainTextToken(string $plainTextToken): ?ApiToken
    {
        $trimmed = trim($plainTextToken);
        if ($trimmed === '') {
            return null;
        }

        $hash = hash('sha256', $trimmed);
        $token = ApiToken::query()
            ->with('company:id,name')
            ->where('token_hash', $hash)
            ->first();

        if (! $token || ! hash_equals($token->token_hash, $hash)) {
            return null;
        }

        return $token;
    }

    public function findOrFail(int $id): ApiToken
    {
        return ApiToken::query()->findOrFail($id);
    }

    public function setActive(ApiToken $token, bool $active): ApiToken
    {
        $token->update(['is_active' => $active]);

        return $token->fresh(['company:id,name', 'creator:id,name']);
    }

    public function touchUsage(ApiToken $token, ?string $ipAddress): void
    {
        if ($token->last_used_at !== null && $token->last_used_at->gt(now()->subMinute())) {
            return;
        }

        $token->forceFill([
            'last_used_at' => now(),
            'last_used_ip' => $ipAddress,
        ])->saveQuietly();
    }

    public function deleteToken(ApiToken $token): void
    {
        $token->delete();
    }
}
