<?php

namespace App\Http\Requests\Admin;

use App\Enums\BackupScope;
use App\Enums\RoleName;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBackupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && $this->user()->hasRole(RoleName::SuperAdmin->value);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'scope' => ['required', Rule::in([BackupScope::DatabaseOnly->value, BackupScope::MediaOnly->value])],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'scope.required' => 'Jenis backup wajib dipilih.',
            'scope.in' => 'Jenis backup hanya mendukung Database atau File & Image Storage.',
        ];
    }
}
