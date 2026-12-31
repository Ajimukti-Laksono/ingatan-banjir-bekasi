<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReportRequest;
use App\Models\Report;
use App\Services\ImageSanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Report::query()
            ->with(['spot:id,name,latitude,longitude,total_reports,max_depth_cm', 'photos:id,report_id,url,width,height'])
            ->where('status', '!=', 'hidden');

        $status = $request->query('status');
        if ($status && in_array($status, ['active', 'receded'], true)) {
            $query->where('status', $status);
        } elseif ($status !== 'all') {
            $query->where('status', 'active');
        }

        $hours = $request->query('hours');
        if ($hours !== null && $hours !== '' && $hours !== 'all') {
            $hoursInt = filter_var($hours, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if ($hoursInt !== false) {
                $query->where('reported_at', '>=', now()->subHours($hoursInt));
            }
        }

        $minDepth = $request->query('min_depth');
        if ($minDepth !== null && $minDepth !== '') {
            $minDepthInt = filter_var($minDepth, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0]]);
            if ($minDepthInt !== false) {
                $query->where('depth_cm_estimate', '>=', $minDepthInt);
            }
        }

        $search = trim((string) $request->query('q', ''));
        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('address_label', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $reports = $query->orderByDesc('reported_at')->limit(200)->get();

        return response()->json([
            'data' => $reports,
            'meta' => [
                'total' => $reports->count(),
            ],
        ]);
    }

    public function store(StoreReportRequest $request, ImageSanitizer $sanitizer): JsonResponse
    {
        $validated = $request->validated();

        $sanitize = static fn (?string $value): ?string => $value !== null
            ? trim(strip_tags($value)) ?: null
            : null;

        $report = DB::transaction(function () use ($request, $validated, $sanitize, $sanitizer) {
            $report = Report::create([
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'address_label' => $sanitize($validated['address_label'] ?? null),
                'depth_category' => $validated['depth_category'],
                'depth_cm_estimate' => Report::estimateDepthCm($validated['depth_category']),
                'road_condition' => $validated['road_condition'],
                'description' => $sanitize($validated['description'] ?? null),
                'reporter_name' => $sanitize($validated['reporter_name'] ?? null),
                'status' => 'active',
                'verification' => 'unverified',
                'confirmations_count' => 0,
                'reported_at' => $validated['reported_at'] ?? now(),
            ]);

            foreach ($request->file('photos', []) as $photoFile) {
                $stored = $sanitizer->storeWithoutExif($photoFile);
                $report->photos()->create([
                    'url' => $stored['url'],
                    'width' => $stored['width'],
                    'height' => $stored['height'],
                    'created_at' => now(),
                ]);
            }

            return $report;
        });

        return response()->json([
            'message' => 'Laporan genangan berhasil dikirim.',
            'data' => $report->load(['spot', 'photos']),
        ], 201);
    }
}
