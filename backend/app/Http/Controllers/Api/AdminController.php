<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ApiToken;
use App\Models\Report;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [
            'email.required' => 'Email wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'password.required' => 'Password wajib diisi.',
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (
            !$user
            || !Hash::check($credentials['password'], $user->password)
            || !in_array($user->role, ['admin', 'moderator'], true)
        ) {
            return response()->json([
                'message' => 'Email atau password salah, atau akun tidak memiliki akses moderator.',
            ], 401);
        }

        $plainToken = Str::random(64);
        ApiToken::create([
            'user_id' => $user->id,
            'token_hash' => hash('sha256', $plainToken),
            'expires_at' => now()->addHours(24),
            'created_at' => now(),
        ]);

        return response()->json([
            'token' => $plainToken,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $token = $request->attributes->get('api_token');
        if ($token instanceof ApiToken) {
            $token->delete();
        }

        return response()->json(['message' => 'Berhasil keluar dari sesi admin.']);
    }

    public function reports(): JsonResponse
    {
        $reports = Report::query()
            ->with(['spot:id,name,total_reports,max_depth_cm', 'photos:id,report_id,url'])
            ->orderByDesc('reported_at')
            ->limit(200)
            ->get();

        $stats = [
            'total_reports' => Report::query()->count(),
            'active_count' => Report::query()->where('status', 'active')->count(),
            'receded_count' => Report::query()->where('status', 'receded')->count(),
            'hidden_count' => Report::query()->where('status', 'hidden')->count(),
            'verified_count' => Report::query()
                ->whereIn('verification', ['community', 'moderator'])
                ->count(),
        ];

        return response()->json([
            'data' => $reports,
            'stats' => $stats,
        ]);
    }

    public function moderate(Request $request, Report $report): JsonResponse
    {
        $validated = $request->validate([
            'action' => ['required', 'string', Rule::in(['verify', 'hide', 'restore', 'delete'])],
        ]);

        $action = $validated['action'];

        if ($action === 'delete') {
            foreach ($report->photos as $photo) {
                $prefix = '/storage/';
                $pos = strpos($photo->url, $prefix);
                if ($pos !== false) {
                    $relative = substr($photo->url, $pos + strlen($prefix));
                    Storage::disk('public')->delete($relative);
                }
            }
            $report->delete();

            return response()->json([
                'message' => 'Laporan berhasil dihapus permanen.',
                'deleted_id' => $report->id,
            ]);
        }

        if ($action === 'verify') {
            $report->verification = 'moderator';
        } elseif ($action === 'hide') {
            $report->status = 'hidden';
        } elseif ($action === 'restore') {
            $report->status = 'active';
        }

        $report->save();

        return response()->json([
            'message' => 'Status laporan berhasil diperbarui.',
            'data' => $report->load(['spot', 'photos']),
        ]);
    }
}
