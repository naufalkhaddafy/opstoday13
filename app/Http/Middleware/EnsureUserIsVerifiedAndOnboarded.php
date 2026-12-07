<?php

namespace App\Http\Middleware;

use App\Enums\RoleName;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsVerifiedAndOnboarded
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        if (! $user->is_active || $user->hasRole(RoleName::PoolAccount->value)) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->with('error', 'Sesi dihentikan karena akun Anda tidak aktif.');
        }

        if (! $user->is_verified) {
            // Check if user has filled their employee_id (onboarding completed but waiting)
            if (empty($user->employee_id)) {
                return redirect()->route('onboarding.index');
            }

            return redirect()->route('onboarding.waiting');
        }

        return $next($request);
    }
}
