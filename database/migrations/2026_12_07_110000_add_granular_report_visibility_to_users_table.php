<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->boolean('show_in_dashboard')->default(false)->after('show_in_reports');
            $table->boolean('show_in_roster')->default(false)->after('show_in_dashboard');
            $table->boolean('show_in_whatsapp')->default(false)->after('show_in_roster');
            $table->boolean('show_in_api')->default(false)->after('show_in_whatsapp');
            $table->boolean('show_in_rotation')->default(false)->after('show_in_api');
        });

        // Backfill from existing show_in_reports flag so current active visibility stays intact.
        DB::table('users')
            ->where('show_in_reports', true)
            ->update([
                'show_in_dashboard' => true,
                'show_in_roster' => true,
                'show_in_whatsapp' => true,
                'show_in_api' => true,
                'show_in_rotation' => true,
            ]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn([
                'show_in_dashboard',
                'show_in_roster',
                'show_in_whatsapp',
                'show_in_api',
                'show_in_rotation',
            ]);
        });
    }
};
