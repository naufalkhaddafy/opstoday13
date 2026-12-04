<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateWorkplaceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null && $this->user()->hasRole(['super_admin', 'supv']);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $workplace = $this->route('workplace');
        $workplaceId = is_object($workplace) ? $workplace->id : $workplace;

        return [
            'code' => ['required', 'string', 'max:50', Rule::unique('workplaces', 'code')->ignore($workplaceId)],
            'name' => ['required', 'string', 'max:255'],
            'region_or_site' => ['nullable', 'string', 'max:150'],
            'pic_user_id' => ['nullable', 'exists:users,id'],
            'is_active' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.required' => 'Kode lokasi / site wajib diisi.',
            'code.unique' => 'Kode lokasi / site sudah digunakan.',
            'name.required' => 'Nama lokasi / site wajib diisi.',
        ];
    }
}
