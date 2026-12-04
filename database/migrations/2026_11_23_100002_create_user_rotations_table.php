<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_rotations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('rotation_type');
            $table->string('status')->default('draft');
            $table->foreignId('origin_sow_id')->nullable()->constrained('sows')->nullOnDelete();
            $table->foreignId('target_sow_id')->nullable()->constrained('sows')->nullOnDelete();
            $table->string('sow_compliance_status')->nullable();
            $table->text('sow_compliance_notes')->nullable();
            $table->foreignId('origin_workplace_id')->nullable()->constrained('workplaces')->nullOnDelete();
            $table->foreignId('target_workplace_id')->nullable()->constrained('workplaces')->nullOnDelete();
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->boolean('is_permanent')->default(false);
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_rotations');
    }
};
