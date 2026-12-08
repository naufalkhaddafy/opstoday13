<?php

namespace App\Http\Requests\DailyActivity;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class BaseDailyActivityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'activity_date' => ['required', 'date_format:Y-m-d'],
            'activity' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'shift_id' => ['nullable', 'integer', Rule::exists('shifts', 'id')],
            'shift_name' => ['nullable', 'string', 'max:100'],
            'user_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'activity_date.required' => 'Tanggal aktivitas wajib diisi.',
            'activity_date.date_format' => 'Format tanggal aktivitas harus YYYY-MM-DD.',
            'activity.required' => 'Aktivitas wajib diisi.',
            'activity.max' => 'Aktivitas maksimal 255 karakter.',
            'shift_name.max' => 'Nama shift maksimal 100 karakter.',
        ];
    }
}
