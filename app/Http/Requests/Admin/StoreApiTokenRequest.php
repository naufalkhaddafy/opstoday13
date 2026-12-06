<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleName;
use App\Models\ApiToken;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreApiTokenRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:120'],
            'abilities' => ['required', 'array', 'min:1'],
            'abilities.*' => ['required', 'string', Rule::in(ApiToken::VALID_ABILITIES)],
            'company_id' => ['nullable', 'integer', 'exists:companies,id'],
            'expires_at' => ['nullable', 'date', 'after:today'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama integrasi / token wajib diisi.',
            'abilities.required' => 'Pilih minimal satu hak akses API.',
            'abilities.min' => 'Pilih minimal satu hak akses API.',
            'expires_at.after' => 'Tanggal kedaluwarsa harus lebih besar dari hari ini.',
        ];
    }
}
