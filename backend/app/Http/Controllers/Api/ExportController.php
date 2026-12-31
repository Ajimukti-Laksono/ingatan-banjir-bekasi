<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Report;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ExportController extends Controller
{
    public function csv(Request $request): StreamedResponse
    {
        $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date'],
        ]);

        $query = Report::query()
            ->where('status', '!=', 'hidden')
            ->orderByDesc('reported_at');

        if ($from = $request->query('from')) {
            $query->whereDate('reported_at', '>=', $from);
        }

        if ($to = $request->query('to')) {
            $query->whereDate('reported_at', '<=', $to);
        }

        $filename = 'ingatan-banjir-bekasi-' . now()->format('Ymd-His') . '.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');
            // UTF-8 BOM for clean Excel opening
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'id',
                'spot_id',
                'reported_at',
                'receded_at',
                'status',
                'verification',
                'depth_category',
                'depth_cm_estimate',
                'road_condition',
                'latitude',
                'longitude',
                'address_label',
                'confirmations_count',
                'description',
            ]);

            $query->chunk(200, function ($reports) use ($handle) {
                foreach ($reports as $report) {
                    fputcsv($handle, [
                        $report->id,
                        $report->spot_id,
                        $report->reported_at?->toIso8601String(),
                        $report->receded_at?->toIso8601String(),
                        $report->status,
                        $report->verification,
                        $report->depth_category,
                        $report->depth_cm_estimate,
                        $report->road_condition,
                        $report->latitude,
                        $report->longitude,
                        $report->address_label,
                        $report->confirmations_count,
                        $report->description,
                    ]);
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
