<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Spot extends Model
{
    use HasUuids;

    protected $fillable = [
        'name',
        'latitude',
        'longitude',
        'total_reports',
        'max_depth_cm',
        'first_reported_at',
        'last_reported_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'float',
            'longitude' => 'float',
            'total_reports' => 'integer',
            'max_depth_cm' => 'integer',
            'first_reported_at' => 'datetime',
            'last_reported_at' => 'datetime',
        ];
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }
}
