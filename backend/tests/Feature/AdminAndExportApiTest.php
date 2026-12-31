<?php

namespace Tests\Feature;

use App\Models\Report;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminAndExportApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_login_and_moderation_flow(): void
    {
        User::create([
            'name' => 'Admin Bekasi',
            'email' => 'admin@example.test',
            'password' => Hash::make('secret-test-pass'),
            'role' => 'admin',
        ]);

        $report = Report::create([
            'latitude' => -6.25,
            'longitude' => 106.99,
            'address_label' => 'Jl. Test Moderasi',
            'depth_category' => 'knee',
            'depth_cm_estimate' => 50,
            'road_condition' => 'cars_only',
            'status' => 'active',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now(),
        ]);

        // Unauthenticated request rejected
        $this->getJson('/api/admin/reports')->assertStatus(401);

        // Login succeeds
        $login = $this->postJson('/api/admin/login', [
            'email' => 'admin@example.test',
            'password' => 'secret-test-pass',
        ]);
        $login->assertStatus(200)->assertJsonStructure(['token', 'user']);
        $token = $login->json('token');

        $headers = ['Authorization' => "Bearer {$token}"];

        // List reports + stats
        $this->getJson('/api/admin/reports', $headers)
            ->assertStatus(200)
            ->assertJsonPath('stats.total_reports', 1);

        // Verify report
        $this->patchJson("/api/admin/reports/{$report->id}", ['action' => 'verify'], $headers)
            ->assertStatus(200)
            ->assertJsonPath('data.verification', 'moderator');

        // Hide report
        $this->patchJson("/api/admin/reports/{$report->id}", ['action' => 'hide'], $headers)
            ->assertStatus(200)
            ->assertJsonPath('data.status', 'hidden');

        // Delete report
        $this->patchJson("/api/admin/reports/{$report->id}", ['action' => 'delete'], $headers)
            ->assertStatus(200)
            ->assertJsonPath('deleted_id', $report->id);

        $this->assertDatabaseMissing('reports', ['id' => $report->id]);
    }

    public function test_export_csv_returns_valid_csv_excluding_hidden(): void
    {
        Report::create([
            'latitude' => -6.25,
            'longitude' => 106.99,
            'address_label' => 'Jl. Publik',
            'depth_category' => 'calf',
            'depth_cm_estimate' => 30,
            'road_condition' => 'passable_motorcycle',
            'status' => 'active',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now(),
        ]);

        Report::create([
            'latitude' => -6.26,
            'longitude' => 106.99,
            'address_label' => 'Jl. Rahasia',
            'depth_category' => 'ankle',
            'depth_cm_estimate' => 10,
            'road_condition' => 'passable_motorcycle',
            'status' => 'hidden',
            'verification' => 'unverified',
            'confirmations_count' => 0,
            'reported_at' => now(),
        ]);

        $response = $this->get('/api/export.csv');
        $response->assertStatus(200);

        $content = $response->streamedContent();
        $this->assertStringContainsString('Jl. Publik', $content);
        $this->assertStringNotContainsString('Jl. Rahasia', $content);
    }
}
