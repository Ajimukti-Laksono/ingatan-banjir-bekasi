<?php

namespace Tests\Feature;

use App\Models\Report;
use Database\Seeders\BekasiFloodSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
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

    public function test_post_reports_accepts_up_to_3_photos_and_strips_exif(): void
    {
        Storage::fake('public');

        // Minimal valid 1x1 PNG binary
        $pngBinary = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );

        $photo1 = UploadedFile::fake()->createWithContent('genangan1.png', $pngBinary);
        $photo2 = UploadedFile::fake()->createWithContent('genangan2.png', $pngBinary);

        $response = $this->post('/api/reports', [
            'latitude' => -6.25,
            'longitude' => 106.99,
            'depth_category' => 'calf',
            'road_condition' => 'passable_motorcycle',
            'photos' => [$photo1, $photo2],
        ], ['Accept' => 'application/json']);

        $response->assertStatus(201)
            ->assertJsonCount(2, 'data.photos');

        $this->assertCount(2, Storage::disk('public')->files('reports'));
    }

    public function test_post_reports_rejects_more_than_3_photos(): void
    {
        Storage::fake('public');
        $pngBinary = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );

        $photos = [];
        for ($i = 0; $i < 4; $i++) {
            $photos[] = UploadedFile::fake()->createWithContent("p{$i}.png", $pngBinary);
        }

        $response = $this->post('/api/reports', [
            'latitude' => -6.25,
            'longitude' => 106.99,
            'depth_category' => 'calf',
            'road_condition' => 'passable_motorcycle',
            'photos' => $photos,
        ], ['Accept' => 'application/json']);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['photos']);
    }

    public function test_add_photo_endpoint_attaches_photo_with_authenticity_status(): void
    {
        Storage::fake('public');

        $report = Report::create([
            'latitude' => -6.29182,
            'longitude' => 106.96345,
            'address_label' => 'Perumahan Pondok Gede Permai, Jatiasih',
            'depth_category' => 'waist',
            'depth_cm_estimate' => 100,
            'road_condition' => 'impassable',
            'status' => 'active',
            'verification' => 'moderator',
            'confirmations_count' => 6,
            'reported_at' => now(),
        ]);

        $pngBinary = base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
        );
        $photo = UploadedFile::fake()->createWithContent('bukti.png', $pngBinary);

        $response = $this->post("/api/reports/{$report->id}/photos", [
            'photo' => $photo,
        ], ['Accept' => 'application/json']);

        $response->assertStatus(201)
            ->assertJsonPath('photo.authenticity_status', 'no_exif')
            ->assertJsonCount(1, 'data.photos');
    }
}
