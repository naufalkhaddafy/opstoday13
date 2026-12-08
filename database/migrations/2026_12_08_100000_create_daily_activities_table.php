<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('daily_activities', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('shift_id')->nullable()->constrained('shifts')->nullOnDelete();
            $table->string('shift_name', 100)->nullable();
            $table->date('activity_date')->index();
            $table->string('activity', 255);
            $table->text('description')->nullable();
            $table->string('source', 20)->default('web')->index();
            $table->foreignId('api_token_id')->nullable()->constrained('api_tokens')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['user_id', 'activity_date'], 'daily_activities_user_date_idx');
            $table->index(['activity_date', 'shift_id'], 'daily_activities_date_shift_idx');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('daily_activities');
    }
};
