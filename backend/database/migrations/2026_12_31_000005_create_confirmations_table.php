<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('confirmations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('report_id')->constrained('reports')->cascadeOnDelete();
            $table->string('device_fingerprint', 128);
            $table->timestamp('created_at')->useCurrent();

            $table->unique(['report_id', 'device_fingerprint']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('confirmations');
    }
};
