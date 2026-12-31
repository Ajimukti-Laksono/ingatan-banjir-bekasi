<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Spot;
use Illuminate\Http\JsonResponse;

class SpotController extends Controller
{
    public function index(): JsonResponse
    {
        $spots = Spot::query()
            ->with(['reports' => function ($query) {
                $query->where('status', '!=', 'hidden')
                    ->select(['id', 'spot_id', 'status', 'reported_at', 'receded_at']);
            }])
            ->orderByDesc('last_reported_at')
            ->get()
            ->map(function (Spot $spot) {
                $durations = $spot->reports
                    ->filter(fn ($r) => $r->receded_at !== null && $r->reported_at !== null)
                    ->map(fn ($r) => max(0, $r->reported_at->diffInMinutes($r->receded_at)));

                return [
                    'id' => $spot->id,
                    'name' => $spot->name,
                    'latitude' => $spot->latitude,
                    'longitude' => $spot->longitude,
                    'total_reports' => $spot->total_reports,
                    'max_depth_cm' => $spot->max_depth_cm,
                    'avg_duration_minutes' => $durations->isNotEmpty()
                        ? (int) round($durations->avg())
                        : null,
                    'first_reported_at' => $spot->first_reported_at?->toIso8601String(),
                    'last_reported_at' => $spot->last_reported_at?->toIso8601String(),
                ];
            });

        return response()->json([
            'data' => $spots,
            'meta' => [
                'total' => $spots->count(),
            ],
        ]);
    }

    public function show(Spot $spot): JsonResponse
    {
        $reports = $spot->reports()
            ->with('photos:id,report_id,url,width,height,authenticity_status,authenticity_note')
            ->where('status', '!=', 'hidden')
            ->orderByDesc('reported_at')
            ->get();

        $durations = $reports
            ->filter(fn ($r) => $r->receded_at !== null && $r->reported_at !== null)
            ->map(fn ($r) => max(0, $r->reported_at->diffInMinutes($r->receded_at)));

        return response()->json([
            'data' => [
                'id' => $spot->id,
                'name' => $spot->name,
                'latitude' => $spot->latitude,
                'longitude' => $spot->longitude,
                'total_reports' => $spot->total_reports,
                'max_depth_cm' => $spot->max_depth_cm,
                'avg_duration_minutes' => $durations->isNotEmpty()
                    ? (int) round($durations->avg())
                    : null,
                'active_reports_count' => $reports->where('status', 'active')->count(),
                'receded_reports_count' => $reports->where('status', 'receded')->count(),
                'first_reported_at' => $spot->first_reported_at?->toIso8601String(),
                'last_reported_at' => $spot->last_reported_at?->toIso8601String(),
                'reports' => $reports,
            ],
        ]);
    }
}
