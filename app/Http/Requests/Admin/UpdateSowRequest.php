<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSowRequest extends FormRequest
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
        $sow = $this->route('sow');
        $sowId = is_object($sow) ? $sow->id : $sow;

        return [
            'code' => ['required', 'string', 'max:50', Rule::unique('sows', 'code')->ignore($sowId)],
            'title' => ['required', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:100'],
            'pic_user_id' => ['nullable', 'exists:users,id'],
            'required_skills' => ['nullable', 'array'],
            'required_skills.*' => ['string', 'max:100'],
            'is_active' => ['boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'code.required' => 'Kode SOW wajib diisi.',
            'code.unique' => 'Kode SOW sudah digunakan.',
            'title.required' => 'Judul / Lingkup tugas SOW wajib diisi.',
        ];
    }
}
