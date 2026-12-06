<?php

namespace App\Http\Middleware;

use App\Repositories\Contracts\ApiTokenRepositoryInterface;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AuthenticateApiToken
{
    public function __construct(
        private readonly ApiTokenRepositoryInterface $tokens,
    ) {}

    public function handle(Request $request, Closure $next, string ...$requiredAbilities): Response
    {
        $plainToken = $request->bearerToken() ?: (string) $request->header('X-Api-Key', '');

        if ($plainToken === '') {
            return response()->json([
                'message' => 'Unauthenticated. Provide a Bearer token in the Authorization header.',
            ], 401);
        }

        $token = $this->tokens->findByPlainTextToken($plainToken);

        if (! $token || ! $token->isUsable()) {
            return response()->json([
                'message' => 'Unauthenticated. Invalid, revoked, or expired API token.',
            ], 401);
        }

        foreach ($requiredAbilities as $ability) {
            if (! $token->hasAbility($ability)) {
                return response()->json([
                    'message' => "Forbidden. Token lacks required scope: {$ability}.",
                ], 403);
            }
        }

        $request->attributes->set('api_token', $token);
        $this->tokens->touchUsage($token, $request->ip());

        return $next($request);
    }
}
