<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleName;
use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() && $this->user()->hasRole(RoleName::SuperAdmin->value);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'settings' => ['required', 'array'],
            'settings.*' => ['nullable'],
            'settings.mail_mailer' => ['sometimes', 'nullable', 'string', 'in:smtp,log,failover,array'],
            'settings.mail_scheme' => ['sometimes', 'nullable', 'string', 'in:none,smtp,smtps,tls'],
            'settings.mail_host' => ['sometimes', 'nullable', 'string', 'max:255'],
            'settings.mail_port' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:65535'],
            'settings.mail_username' => ['sometimes', 'nullable', 'string', 'max:255'],
            'settings.mail_password' => ['sometimes', 'nullable', 'string', 'max:500'],
            'settings.mail_from_address' => ['sometimes', 'nullable', 'email', 'max:255'],
            'settings.mail_from_name' => ['sometimes', 'nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'settings.mail_mailer.in' => 'Driver mail harus salah satu dari: smtp, log, failover, atau array.',
            'settings.mail_scheme.in' => 'Enkripsi / Scheme mail harus salah satu dari: none, smtp, smtps, atau tls.',
            'settings.mail_port.integer' => 'Port SMTP harus berupa angka.',
            'settings.mail_port.min' => 'Port SMTP minimal 1.',
            'settings.mail_port.max' => 'Port SMTP maksimal 65535.',
            'settings.mail_from_address.email' => 'Format alamat email pengirim (Mail From Address) tidak valid.',
        ];
    }
}
