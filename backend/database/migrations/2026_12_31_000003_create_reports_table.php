<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('spot_id')->nullable()->constrained('spots')->nullOnDelete();
            $table->decimal('latitude', 10, 7);
            $table->decimal('longitude', 10, 7);
            $table->string('address_label')->nullable();
            $table->enum('depth_category', [
                'ankle',
                'calf',
                'knee',
                'thigh',
                'waist',
                'above_waist',
            ]);
            $table->unsignedInteger('depth_cm_estimate');
            $table->enum('road_condition', [
                'passable_motorcycle',
                'cars_only',
                'impassable',
                'strong_current',
            ]);
            $table->text('description')->nullable();
            $table->string('reporter_name', 100)->nullable();
            $table->enum('status', ['active', 'receded', 'hidden'])->default('active');
            $table->enum('verification', ['unverified', 'community', 'moderator'])->default('unverified');
            $table->unsignedInteger('confirmations_count')->default(0);
            $table->timestamp('reported_at');
            $table->timestamp('receded_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'reported_at']);
            $table->index('depth_cm_estimate');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
