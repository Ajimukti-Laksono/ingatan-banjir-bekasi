<?php

namespace App\Http\Middleware;

use App\Models\ApiToken;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminAuthMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $header = (string) $request->header('Authorization', '');
        if (!str_starts_with($header, 'Bearer ')) {
            return response()->json(['message' => 'Autentikasi admin diperlukan.'], 401);
        }

        $plainToken = trim(substr($header, 7));
        if ($plainToken === '') {
            return response()->json(['message' => 'Token tidak valid.'], 401);
        }

        $token = ApiToken::query()
            ->with('user')
            ->where('token_hash', hash('sha256', $plainToken))
            ->where('expires_at', '>', now())
            ->first();

        if (!$token || !$token->user || !in_array($token->user->role, ['admin', 'moderator'], true)) {
            return response()->json(['message' => 'Sesi admin tidak valid atau sudah kedaluwarsa.'], 401);
        }

        $request->setUserResolver(fn () => $token->user);
        $request->attributes->set('api_token', $token);

        return $next($request);
    }
}
