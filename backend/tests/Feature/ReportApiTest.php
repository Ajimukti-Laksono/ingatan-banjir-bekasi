<?php

namespace Tests\Feature;

use App\Models\Report;
use Database\Seeders\BekasiFloodSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class ReportApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_get_reports_returns_seeded_active_reports_and_supports_filters(): void
    {
        $this->seed(BekasiFloodSeeder::class);

        $allActive = $this->getJson('/api/reports');
        $allActive->assertStatus(200)
            ->assertJsonPath('meta.total', 7);

        $filtered = $this->getJson('/api/reports?hours=6&min_depth=50');
        $filtered->assertStatus(200);
        foreach ($filtered->json('data') as $report) {
            $this->assertGreaterThanOrEqual(50, $report['depth_cm_estimate']);
        }
    }

    public function test_get_reports_excludes_hidden_reports(): void
    {
        Report::create([
            'latitude' => -6.24,
            'longitude' => 106.99,
            'depth_category' => 'ankle',
            'depth_cm_estimate' => 10,
            'road_condition' => 'passable_motorcycle',
            'status' => 'hidden',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now(),
        ]);

        $response = $this->getJson('/api/reports?status=all');
        $response->assertStatus(200)
            ->assertJsonPath('meta.total', 0);
    }

    public function test_post_reports_creates_unverified_active_report(): void
    {
        $payload = [
            'latitude' => -6.2451234,
            'longitude' => 106.9987654,
            'address_label' => 'Jl. Ahmad Yani, Bekasi Selatan',
            'depth_category' => 'knee',
            'road_condition' => 'cars_only',
            'description' => '<script>alert(1)</script>Genangan depan kantor.',
            'reporter_name' => '<b>Warga</b>',
        ];

        $response = $this->postJson('/api/reports', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.verification', 'unverified')
            ->assertJsonPath('data.depth_cm_estimate', 50)
            ->assertJsonPath('data.description', 'alert(1)Genangan depan kantor.')
            ->assertJsonPath('data.reporter_name', 'Warga');

        $this->assertDatabaseHas('reports', [
            'address_label' => 'Jl. Ahmad Yani, Bekasi Selatan',
            'depth_category' => 'knee',
            'depth_cm_estimate' => 50,
            'status' => 'active',
        ]);
    }

    public function test_post_reports_validates_invalid_input(): void
    {
        $response = $this->postJson('/api/reports', [
            'latitude' => 999,
            'longitude' => 106.99,
            'depth_category' => 'invalid_depth',
            'road_condition' => 'invalid_road',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['latitude', 'depth_category', 'road_condition']);
    }

    public function test_post_reports_is_rate_limited(): void
    {
        RateLimiter::clear('reports');

        $payload = [
            'latitude' => -6.25,
            'longitude' => 106.99,
            'depth_category' => 'ankle',
            'road_condition' => 'passable_motorcycle',
        ];

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/reports', $payload)->assertStatus(201);
        }

        $this->postJson('/api/reports', $payload)->assertStatus(429);
    }
}
