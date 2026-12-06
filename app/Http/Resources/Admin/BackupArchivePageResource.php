<?php

namespace App\Http\Resources\Admin;

use App\Enums\BackupFormat;
use App\Enums\BackupStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class BackupArchivePageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $format = $this->format instanceof BackupFormat ? $this->format->value : (string) $this->format;
        $status = $this->status instanceof BackupStatus ? $this->status->value : (string) $this->status;

        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'filename' => $this->filename,
            'scope' => $this->scope?->value ?? $this->scope,
            'source_connection' => $this->source_connection,
            'source_driver' => $this->source_driver,
            'format' => $format,
            'includes_media' => (bool) $this->includes_media,
            'file_size_bytes' => (int) $this->file_size_bytes,
            'file_size_human' => $this->formatBytes((int) $this->file_size_bytes),
            'checksum_sha256' => $this->checksum_sha256,
            'status' => $status,
            'error_message' => $this->error_message,
            'notes' => $this->notes,
            'metadata' => $this->metadata,
            'is_restorable' => $status === BackupStatus::Completed->value
                && ($format === BackupFormat::Portable->value || (bool) $this->includes_media),
            'creator' => $this->whenLoaded('creator', fn () => $this->creator ? [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ] : null),
            'completed_at' => $this->completed_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }

    private function formatBytes(int $bytes): string
    {
        if ($bytes <= 0) {
            return '0 B';
        }

        $units = ['B', 'KB', 'MB', 'GB'];
        $power = min((int) floor(log($bytes, 1024)), count($units) - 1);

        return round($bytes / (1024 ** $power), 2) . ' ' . $units[$power];
    }
}
