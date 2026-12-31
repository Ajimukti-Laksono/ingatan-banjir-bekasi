<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreReportRequest;
use App\Models\Confirmation;
use App\Models\Report;
use App\Services\ImageSanitizer;
use App\Services\SpotGroupingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Report::query()
            ->with([
                'spot:id,name,latitude,longitude,total_reports,max_depth_cm',
                'photos:id,report_id,url,width,height,authenticity_status,authenticity_note',
            ])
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

    public function store(
        StoreReportRequest $request,
        ImageSanitizer $sanitizer,
        SpotGroupingService $spotGrouping,
    ): JsonResponse {
        $validated = $request->validated();

        $sanitize = static fn (?string $value): ?string => $value !== null
            ? trim(strip_tags($value)) ?: null
            : null;

        $report = DB::transaction(function () use ($request, $validated, $sanitize, $sanitizer, $spotGrouping) {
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

            $spotGrouping->assignSpotForReport($report);

            foreach ($request->file('photos', []) as $photoFile) {
                $stored = $sanitizer->storeWithoutExif($photoFile);
                $report->photos()->create([
                    'url' => $stored['url'],
                    'width' => $stored['width'],
                    'height' => $stored['height'],
                    'authenticity_status' => $stored['authenticity_status'],
                    'authenticity_note' => $stored['authenticity_note'],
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

    public function show(Report $report): JsonResponse
    {
        if ($report->status === 'hidden') {
            return response()->json(['message' => 'Laporan tidak ditemukan.'], 404);
        }

        $report->load(['spot', 'photos']);

        return response()->json([
            'data' => $this->appendDuration($report),
        ]);
    }

    public function confirm(Request $request, Report $report): JsonResponse
    {
        if ($report->status === 'hidden') {
            return response()->json(['message' => 'Laporan tidak ditemukan.'], 404);
        }

        $deviceId = trim((string) $request->header('X-Device-Id', ''));
        $rawFingerprint = $deviceId !== ''
            ? $deviceId
            : ($request->ip() ?? 'unknown') . '|' . ($request->userAgent() ?? '');
        $fingerprint = hash('sha256', $rawFingerprint);

        $alreadyConfirmed = Confirmation::query()
            ->where('report_id', $report->id)
            ->where('device_fingerprint', $fingerprint)
            ->exists();

        if ($alreadyConfirmed) {
            return response()->json([
                'message' => 'Anda sudah mengonfirmasi laporan ini sebelumnya.',
            ], 409);
        }

        DB::transaction(function () use ($report, $fingerprint) {
            Confirmation::create([
                'report_id' => $report->id,
                'device_fingerprint' => $fingerprint,
                'created_at' => now(),
            ]);

            $report->increment('confirmations_count');
            $report->refresh();

            if ($report->confirmations_count >= 3 && $report->verification === 'unverified') {
                $report->verification = 'community';
                $report->save();
            }
        });

        $report->load(['spot', 'photos']);

        return response()->json([
            'message' => 'Terima kasih, konfirmasi Anda tercatat.',
            'data' => $this->appendDuration($report),
        ]);
    }

    public function recede(Request $request, Report $report, ImageSanitizer $sanitizer): JsonResponse
    {
        if ($report->status === 'hidden') {
            return response()->json(['message' => 'Laporan tidak ditemukan.'], 404);
        }

        $request->validate([
            'photo' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'photo.image' => 'File harus berupa gambar yang valid.',
            'photo.mimes' => 'Format foto harus JPG, PNG, atau WebP.',
            'photo.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        if ($report->status === 'receded') {
            $report->load(['spot', 'photos']);
            return response()->json([
                'message' => 'Titik ini sudah ditandai surut sebelumnya.',
                'data' => $this->appendDuration($report),
            ]);
        }

        DB::transaction(function () use ($request, $report, $sanitizer) {
            $report->status = 'receded';
            $report->receded_at = now();
            $report->save();

            if ($request->hasFile('photo')) {
                $stored = $sanitizer->storeWithoutExif($request->file('photo'));
                $report->photos()->create([
                    'url' => $stored['url'],
                    'width' => $stored['width'],
                    'height' => $stored['height'],
                    'authenticity_status' => $stored['authenticity_status'],
                    'authenticity_note' => $stored['authenticity_note'],
                    'created_at' => now(),
                ]);
            }
        });

        $report->load(['spot', 'photos']);

        return response()->json([
            'message' => 'Status genangan diperbarui menjadi sudah surut.',
            'data' => $this->appendDuration($report),
        ]);
    }

    public function addPhoto(Request $request, Report $report, ImageSanitizer $sanitizer): JsonResponse
    {
        if ($report->status === 'hidden') {
            return response()->json(['message' => 'Laporan tidak ditemukan.'], 404);
        }

        if ($report->photos()->count() >= 3) {
            return response()->json([
                'message' => 'Maksimal 3 bukti foto per laporan sudah tercapai.',
            ], 422);
        }

        $request->validate([
            'photo' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'photo.required' => 'File foto wajib dipilih.',
            'photo.image' => 'File harus berupa gambar yang valid.',
            'photo.mimes' => 'Format foto harus JPG, PNG, atau WebP.',
            'photo.max' => 'Ukuran foto maksimal 5 MB.',
        ]);

        $stored = $sanitizer->storeWithoutExif($request->file('photo'));
        $photo = $report->photos()->create([
            'url' => $stored['url'],
            'width' => $stored['width'],
            'height' => $stored['height'],
            'authenticity_status' => $stored['authenticity_status'],
            'authenticity_note' => $stored['authenticity_note'],
            'created_at' => now(),
        ]);

        $report->load(['spot', 'photos']);

        return response()->json([
            'message' => $stored['authenticity_note'],
            'photo' => $photo,
            'data' => $this->appendDuration($report),
        ], 201);
    }

    private function appendDuration(Report $report): array
    {
        $payload = $report->toArray();
        $payload['duration_minutes'] = $report->receded_at && $report->reported_at
            ? (int) max(0, $report->reported_at->diffInMinutes($report->receded_at))
            : null;

        return $payload;
    }
}
