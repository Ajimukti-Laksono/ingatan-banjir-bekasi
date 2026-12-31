<?php

namespace Tests\Unit;

use App\Services\SpotGroupingService;
use Tests\TestCase;

class SpotGroupingServiceTest extends TestCase
{
    public function test_haversine_distance_is_accurate(): void
    {
        $service = new SpotGroupingService();

        // ~33 meters apart in Bekasi
        $nearDistance = $service->haversineMeters(-6.24841, 106.99213, -6.24870, 106.99220);
        $this->assertLessThanOrEqual(75.0, $nearDistance);
        $this->assertGreaterThan(20.0, $nearDistance);

        // ~500 meters apart
        $farDistance = $service->haversineMeters(-6.24841, 106.99213, -6.25300, 106.99213);
        $this->assertGreaterThan(400.0, $farDistance);
    }
}
