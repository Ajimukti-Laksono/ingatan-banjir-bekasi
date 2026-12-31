<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Report extends Model
{
    use HasUuids;

    public const DEPTH_CM_MAP = [
        'ankle' => 10,
        'calf' => 30,
        'knee' => 50,
        'thigh' => 70,
        'waist' => 100,
        'above_waist' => 120,
    ];

    public const ROAD_CONDITIONS = [
        'passable_motorcycle',
        'cars_only',
        'impassable',
        'strong_current',
    ];

    protected $fillable = [
        'spot_id',
        'latitude',
        'longitude',
        'address_label',
        'depth_category',
        'depth_cm_estimate',
        'road_condition',
        'description',
        'reporter_name',
        'status',
        'verification',
        'confirmations_count',
        'reported_at',
        'receded_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'depth_cm_estimate' => 'integer',
            'confirmations_count' => 'integer',
            'reported_at' => 'datetime',
            'receded_at' => 'datetime',
        ];
    }

    public static function estimateDepthCm(string $category): int
    {
        return self::DEPTH_CM_MAP[$category] ?? 10;
    }

    public function spot(): BelongsTo
    {
        return $this->belongsTo(Spot::class);
    }

    public function photos(): HasMany
    {
        return $this->hasMany(ReportPhoto::class);
    }

    public function confirmations(): HasMany
    {
        return $this->hasMany(Confirmation::class);
    }
}
