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
        Schema::create('rotation_evaluations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rotation_id')->constrained('user_rotations')->cascadeOnDelete();
            $table->foreignId('evaluator_id')->constrained('users')->cascadeOnDelete();
            $table->string('evaluator_role');
            $table->unsignedTinyInteger('technical_score')->nullable();
            $table->unsignedTinyInteger('adaptability_score')->nullable();
            $table->unsignedTinyInteger('sow_compliance_score')->nullable();
            $table->text('notes')->nullable();
            $table->string('recommendation')->nullable();
            $table->timestamps();

            $table->unique(['rotation_id', 'evaluator_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rotation_evaluations');
    }
};
