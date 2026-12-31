<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('reports', function (Request $request) {
            return Limit::perMinute(10)
                ->by($request->ip() ?? 'unknown')
                ->response(function () {
                    return response()->json([
                        'message' => 'Terlalu banyak laporan dikirim dalam waktu singkat. Silakan coba lagi sebentar.',
                    ], 429);
                });
        });
    }
}
