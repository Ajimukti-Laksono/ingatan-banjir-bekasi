<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\ExportController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SpotController;
use App\Http\Middleware\AdminAuthMiddleware;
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

Route::get('/reports', [ReportController::class, 'index']);
Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:reports');
Route::get('/reports/{report}', [ReportController::class, 'show']);
Route::post('/reports/{report}/confirm', [ReportController::class, 'confirm']);
Route::post('/reports/{report}/recede', [ReportController::class, 'recede']);
Route::post('/reports/{report}/photos', [ReportController::class, 'addPhoto'])->middleware('throttle:reports');

Route::get('/spots', [SpotController::class, 'index']);
Route::get('/spots/{spot}', [SpotController::class, 'show']);

Route::get('/export.csv', [ExportController::class, 'csv']);

Route::post('/admin/login', [AdminController::class, 'login']);
Route::middleware(AdminAuthMiddleware::class)->group(function () {
    Route::post('/admin/logout', [AdminController::class, 'logout']);
    Route::get('/admin/reports', [AdminController::class, 'reports']);
    Route::patch('/admin/reports/{report}', [AdminController::class, 'moderate']);
});
