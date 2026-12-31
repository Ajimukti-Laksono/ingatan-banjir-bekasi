<?php

namespace App\Services;

use App\Models\Report;
use App\Models\Spot;

class SpotGroupingService
{
    public const GROUPING_RADIUS_METERS = 75.0;

    /**
     * Calculate the great-circle distance in meters between two coordinates.
     */
    public function haversineMeters(
        float $lat1,
        float $lon1,
        float $lat2,
        float $lon2
    ): float {
        $earthRadiusMeters = 6371000.0;

        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadiusMeters * $c;
    }

    /**
     * Find an existing spot within 75 meters or create a new one, then update stats.
     */
    public function assignSpotForReport(Report $report): Spot
    {
        $lat = (float) $report->latitude;
        $lon = (float) $report->longitude;

        // ~0.001 degrees is ~111 meters, safe bounding box before exact Haversine check
        $candidates = Spot::query()
            ->whereBetween('latitude', [$lat - 0.0015, $lat + 0.0015])
            ->whereBetween('longitude', [$lon - 0.0015, $lon + 0.0015])
            ->get();

        $closestSpot = null;
        $closestDistance = self::GROUPING_RADIUS_METERS + 1;

        foreach ($candidates as $candidate) {
            $distance = $this->haversineMeters(
                $lat,
                $lon,
                (float) $candidate->latitude,
                (float) $candidate->longitude
            );

            if ($distance <= self::GROUPING_RADIUS_METERS && $distance < $closestDistance) {
                $closestDistance = $distance;
                $closestSpot = $candidate;
            }
        }

        if ($closestSpot === null) {
            $closestSpot = Spot::create([
                'name' => $report->address_label,
                'latitude' => $report->latitude,
                'longitude' => $report->longitude,
                'total_reports' => 1,
                'max_depth_cm' => $report->depth_cm_estimate,
                'first_reported_at' => $report->reported_at,
                'last_reported_at' => $report->reported_at,
            ]);
        } else {
            $closestSpot->total_reports = $closestSpot->total_reports + 1;
            $closestSpot->max_depth_cm = max($closestSpot->max_depth_cm, $report->depth_cm_estimate);

            if ($closestSpot->name === null && $report->address_label !== null) {
                $closestSpot->name = $report->address_label;
            }

            if ($closestSpot->first_reported_at === null || $report->reported_at->lt($closestSpot->first_reported_at)) {
                $closestSpot->first_reported_at = $report->reported_at;
            }

            if ($closestSpot->last_reported_at === null || $report->reported_at->gt($closestSpot->last_reported_at)) {
                $closestSpot->last_reported_at = $report->reported_at;
            }

            $closestSpot->save();
        }

        $report->spot_id = $closestSpot->id;
        $report->save();

        return $closestSpot;
    }
}
