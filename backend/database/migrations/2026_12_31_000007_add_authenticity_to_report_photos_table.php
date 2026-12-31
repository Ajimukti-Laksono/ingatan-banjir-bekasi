<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('report_photos', function (Blueprint $table) {
            $table->string('authenticity_status', 32)->default('no_exif')->after('height');
            $table->string('authenticity_note')->nullable()->after('authenticity_status');
        });
    }

    public function down(): void
    {
        Schema::table('report_photos', function (Blueprint $table) {
            $table->dropColumn(['authenticity_status', 'authenticity_note']);
        });
    }
};
