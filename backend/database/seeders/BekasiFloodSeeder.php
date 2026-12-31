<?php

namespace Database\Seeders;

use App\Models\Report;
use App\Models\Spot;
use Illuminate\Database\Seeder;

class BekasiFloodSeeder extends Seeder
{
    public function run(): void
    {
        if (Spot::query()->exists()) {
            return;
        }

        $now = now();

        $samples = [
            [
                'name' => 'Perumahan Pondok Gede Permai, Jatiasih',
                'latitude' => -6.2918200,
                'longitude' => 106.9634500,
                'depth_category' => 'waist',
                'road_condition' => 'impassable',
                'description' => 'Air meluap dari Kali Bekasi, jalan utama perumahan tidak bisa dilalui kendaraan.',
                'reporter_name' => 'Warga RW 08',
                'status' => 'active',
                'verification' => 'moderator',
                'confirmations_count' => 6,
                'hours_ago' => 2,
            ],
            [
                'name' => 'Perumahan Villa Nusa Indah 2, Bojongkulur / Jatiasih',
                'latitude' => -6.3081500,
                'longitude' => 106.9708200,
                'depth_category' => 'thigh',
                'road_condition' => 'impassable',
                'description' => 'Genangan tinggi di blok depan dekat tanggul, arus mulai terasa.',
                'reporter_name' => 'Relawan Bojongkulur',
                'status' => 'active',
                'verification' => 'community',
                'confirmations_count' => 4,
                'hours_ago' => 4,
            ],
            [
                'name' => 'Jl. KH. Noer Ali (Depan Bekasi Cyber Park)',
                'latitude' => -6.2484100,
                'longitude' => 106.9921300,
                'depth_category' => 'calf',
                'road_condition' => 'passable_motorcycle',
                'description' => 'Genangan di lajur kiri arah Tol Bekasi Barat, motor masih bisa lewat pelan.',
                'reporter_name' => null,
                'status' => 'active',
                'verification' => 'community',
                'confirmations_count' => 3,
                'hours_ago' => 5,
            ],
            [
                'name' => 'Jl. Kartini, Margahayu, Bekasi Timur',
                'latitude' => -6.2439500,
                'longitude' => 107.0074800,
                'depth_category' => 'knee',
                'road_condition' => 'cars_only',
                'description' => 'Genangan cukup dalam setelah hujan deras 2 jam, motor disarankan memutar.',
                'reporter_name' => 'Rudi',
                'status' => 'active',
                'verification' => 'unverified',
                'confirmations_count' => 1,
                'hours_ago' => 8,
            ],
            [
                'name' => 'Perumahan Taman Narogong Indah, Rawalumbu',
                'latitude' => -6.2712400,
                'longitude' => 106.9968100,
                'depth_category' => 'knee',
                'road_condition' => 'cars_only',
                'description' => 'Air menggenang di pertigaan jembatan Narogong, mobil masih aman melintas.',
                'reporter_name' => 'Siti',
                'status' => 'active',
                'verification' => 'unverified',
                'confirmations_count' => 2,
                'hours_ago' => 12,
            ],
            [
                'name' => 'Jl. Sultan Agung, Medan Satria',
                'latitude' => -6.2087400,
                'longitude' => 106.9762500,
                'depth_category' => 'ankle',
                'road_condition' => 'passable_motorcycle',
                'description' => 'Genangan tipis di depan kawasan industri, lalu lintas tersendat.',
                'reporter_name' => 'Andi',
                'status' => 'active',
                'verification' => 'unverified',
                'confirmations_count' => 0,
                'hours_ago' => 18,
            ],
            [
                'name' => 'Jl. Diponegoro, Tambun Selatan',
                'latitude' => -6.2591800,
                'longitude' => 107.0564200,
                'depth_category' => 'calf',
                'road_condition' => 'passable_motorcycle',
                'description' => 'Drainase meluap di sekitar Pasar Tambun, sudah mulai berangsur turun.',
                'reporter_name' => 'Budi',
                'status' => 'receded',
                'verification' => 'community',
                'confirmations_count' => 3,
                'hours_ago' => 30,
                'receded_hours_ago' => 24,
            ],
            [
                'name' => 'Jl. Imam Bonjol, Cikarang Barat',
                'latitude' => -6.2756300,
                'longitude' => 107.1149000,
                'depth_category' => 'above_waist',
                'road_condition' => 'strong_current',
                'description' => 'Banjir cukup deras di underpass/area rendah dekat kali, hindari melintas.',
                'reporter_name' => 'Relawan Cikarang',
                'status' => 'active',
                'verification' => 'moderator',
                'confirmations_count' => 5,
                'hours_ago' => 3,
            ],
        ];

        foreach ($samples as $item) {
            $reportedAt = $now->copy()->subHours($item['hours_ago']);
            $recededAt = isset($item['receded_hours_ago'])
                ? $now->copy()->subHours($item['receded_hours_ago'])
                : null;
            $depthCm = Report::estimateDepthCm($item['depth_category']);

            $spot = Spot::create([
                'name' => $item['name'],
                'latitude' => $item['latitude'],
                'longitude' => $item['longitude'],
                'total_reports' => 1,
                'max_depth_cm' => $depthCm,
                'first_reported_at' => $reportedAt,
                'last_reported_at' => $reportedAt,
            ]);

            Report::create([
                'spot_id' => $spot->id,
                'latitude' => $item['latitude'],
                'longitude' => $item['longitude'],
                'address_label' => $item['name'],
                'depth_category' => $item['depth_category'],
                'depth_cm_estimate' => $depthCm,
                'road_condition' => $item['road_condition'],
                'description' => $item['description'],
                'reporter_name' => $item['reporter_name'],
                'status' => $item['status'],
                'verification' => $item['verification'],
                'confirmations_count' => $item['confirmations_count'],
                'reported_at' => $reportedAt,
                'receded_at' => $recededAt,
            ]);
        }
    }
}
