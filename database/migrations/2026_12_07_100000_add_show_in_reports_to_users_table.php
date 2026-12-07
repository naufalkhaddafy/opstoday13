<?php

use App\Enums\RoleName;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->boolean('show_in_reports')->default(false)->after('is_active');
            $table->index(['is_active', 'show_in_reports'], 'users_active_reports_idx');
        });

        // Backfill: preserve existing behavior by marking active engineer & supv accounts as visible in reports.
        $eligibleUserIds = DB::table('model_has_roles')
            ->join('roles', 'roles.id', '=', 'model_has_roles.role_id')
            ->where('model_has_roles.model_type', User::class)
            ->whereIn('roles.name', [RoleName::Engineer->value, RoleName::Supv->value])
            ->pluck('model_has_roles.model_id')
            ->unique()
            ->all();

        if ($eligibleUserIds !== []) {
            DB::table('users')
                ->where('is_active', true)
                ->whereIn('id', $eligibleUserIds)
                ->update(['show_in_reports' => true]);
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropIndex('users_active_reports_idx');
            $table->dropColumn('show_in_reports');
        });
    }
};
