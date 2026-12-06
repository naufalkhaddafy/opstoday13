<?php

namespace App\Http\Requests\Admin;

use App\Enums\RoleName;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreRestoreRequest extends FormRequest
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
            'backup_id' => ['nullable', 'required_without:archive_file', 'integer', 'exists:backup_archives,id'],
            'archive_file' => [
                'nullable',
                'required_without:backup_id',
                'file',
                'max:131072',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (!$value instanceof \Illuminate\Http\UploadedFile) {
                        return;
                    }

                    $name = strtolower($value->getClientOriginalName());
                    $allowedExt = str_ends_with($name, '.tar.gz')
                        || str_ends_with($name, '.tgz');

                    if (!$allowedExt) {
                        $fail('File arsip restore harus berformat .tar.gz atau .tgz.');
                    }
                },
            ],
            'target_connection' => ['nullable', 'string', 'in:mysql'],
            'restore_database' => ['required', 'boolean'],
            'restore_media' => ['required', 'boolean'],
            'confirmation' => ['required', 'string', 'in:RESTORE'],
            'current_password' => ['required', 'string', 'current_password'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if (!$this->boolean('restore_database') && !$this->boolean('restore_media')) {
                    $validator->errors()->add(
                        'restore_database',
                        'Pilih minimal satu komponen yang ingin dipulihkan (Database atau Media).'
                    );
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'backup_id.required_without' => 'Pilih arsip backup dari server atau unggah file arsip.',
            'archive_file.required_without' => 'Unggah file arsip backup atau pilih dari daftar arsip.',
            'archive_file.max' => 'Ukuran file arsip maksimal 128 MB.',
            'target_connection.in' => 'Target koneksi database saat ini hanya mendukung mysql.',
            'confirmation.in' => 'Ketik kata RESTORE dengan huruf kapital untuk konfirmasi.',
            'current_password.required' => 'Password akun Super Admin wajib diisi untuk otorisasi restore.',
            'current_password.current_password' => 'Password Super Admin yang dimasukkan tidak sesuai.',
        ];
    }
}
