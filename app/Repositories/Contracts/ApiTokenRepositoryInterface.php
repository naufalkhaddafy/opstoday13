<?php

namespace App\Repositories\Contracts;

use App\Models\ApiToken;
use Illuminate\Database\Eloquent\Collection;

interface ApiTokenRepositoryInterface
{
    /**
     * @return Collection<int, ApiToken>
     */
    public function listAllForAdmin(): Collection;

    /**
     * @param  array<string, mixed>  $attributes
     * @return array{token: ApiToken, plain_text_token: string}
     */
    public function createToken(array $attributes): array;

    public function findByPlainTextToken(string $plainTextToken): ?ApiToken;

    public function findOrFail(int $id): ApiToken;

    public function setActive(ApiToken $token, bool $active): ApiToken;

    public function touchUsage(ApiToken $token, ?string $ipAddress): void;

    public function deleteToken(ApiToken $token): void;
}
