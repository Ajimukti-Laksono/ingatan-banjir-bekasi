<?php

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    $databaseStatus = 'disconnected';
    $driver = config('database.default');

    try {
        DB::connection()->getPdo();
        $databaseStatus = 'connected';
        $driver = DB::getDriverName();
    } catch (\Throwable $e) {
        $databaseStatus = 'error';
    }

    return response()->json([
        'status' => 'ok',
        'app' => config('app.name'),
        'database' => $databaseStatus,
        'driver' => $driver,
        'timestamp' => now()->toIso8601String(),
    ]);
});
