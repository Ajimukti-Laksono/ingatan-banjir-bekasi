<?php

namespace Tests\Feature;

use App\Models\Report;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SpotAndActionApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_reports_within_75m_are_grouped_into_same_spot(): void
    {
        $first = $this->postJson('/api/reports', [
            'latitude' => -6.24841,
            'longitude' => 106.99213,
            'address_label' => 'Jl. KH. Noer Ali',
            'depth_category' => 'calf',
            'road_condition' => 'passable_motorcycle',
        ]);
        $first->assertStatus(201);
        $spotId = $first->json('data.spot_id');
        $this->assertNotNull($spotId);

        // ~33m away -> same spot
        $second = $this->postJson('/api/reports', [
            'latitude' => -6.24870,
            'longitude' => 106.99220,
            'depth_category' => 'knee',
            'road_condition' => 'cars_only',
        ]);
        $second->assertStatus(201);
        $this->assertSame($spotId, $second->json('data.spot_id'));

        // ~500m away -> new spot
        $third = $this->postJson('/api/reports', [
            'latitude' => -6.25300,
            'longitude' => 106.99213,
            'depth_category' => 'ankle',
            'road_condition' => 'passable_motorcycle',
        ]);
        $third->assertStatus(201);
        $this->assertNotSame($spotId, $third->json('data.spot_id'));

        $spotRes = $this->getJson("/api/spots/{$spotId}");
        $spotRes->assertStatus(200)
            ->assertJsonPath('data.total_reports', 2)
            ->assertJsonPath('data.max_depth_cm', 50)
            ->assertJsonCount(2, 'data.reports');
    }

    public function test_confirm_report_prevents_duplicates_and_promotes_at_3(): void
    {
        $report = Report::create([
            'latitude' => -6.25,
            'longitude' => 106.99,
            'depth_category' => 'knee',
            'depth_cm_estimate' => 50,
            'road_condition' => 'cars_only',
            'status' => 'active',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now()->subHour(),
        ]);

        $this->postJson("/api/reports/{$report->id}/confirm", [], ['X-Device-Id' => 'dev-1'])
            ->assertStatus(200)
            ->assertJsonPath('data.confirmations_count', 1)
            ->assertJsonPath('data.verification', 'unverified');

        // Duplicate device rejected with 409
        $this->postJson("/api/reports/{$report->id}/confirm", [], ['X-Device-Id' => 'dev-1'])
            ->assertStatus(409);

        $this->postJson("/api/reports/{$report->id}/confirm", [], ['X-Device-Id' => 'dev-2'])
            ->assertStatus(200)
            ->assertJsonPath('data.confirmations_count', 2);

        $this->postJson("/api/reports/{$report->id}/confirm", [], ['X-Device-Id' => 'dev-3'])
            ->assertStatus(200)
            ->assertJsonPath('data.confirmations_count', 3)
            ->assertJsonPath('data.verification', 'community');
    }

    public function test_recede_report_marks_receded_and_calculates_duration(): void
    {
        $report = Report::create([
            'latitude' => -6.25,
            'longitude' => 106.99,
            'depth_category' => 'calf',
            'depth_cm_estimate' => 30,
            'road_condition' => 'passable_motorcycle',
            'status' => 'active',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now()->subMinutes(90),
        ]);

        $res = $this->postJson("/api/reports/{$report->id}/recede");
        $res->assertStatus(200)
            ->assertJsonPath('data.status', 'receded');

        $this->assertGreaterThanOrEqual(89, $res->json('data.duration_minutes'));
    }
}
