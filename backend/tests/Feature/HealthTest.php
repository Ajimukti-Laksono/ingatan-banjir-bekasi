<?php

namespace Tests\Feature;

use Tests\TestCase;

class HealthTest extends TestCase
{
    public function test_api_health_returns_ok_and_database_status(): void
    {
        $response = $this->getJson('/api/health');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'status',
                'app',
                'database',
                'driver',
                'timestamp',
            ])
            ->assertJson([
                'status' => 'ok',
                'database' => 'connected',
            ]);
    }
}
