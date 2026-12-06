<?php

namespace App\Services\Backup;

use PharData;
use RecursiveDirectoryIterator;
use RecursiveIteratorIterator;
use RuntimeException;
use SplFileInfo;
use Throwable;
use ZipArchive;

class ArchivePackageService
{
    public function supportsZip(): bool
    {
        return class_exists(ZipArchive::class);
    }

    public function preferredArchiveExtension(): string
    {
        return 'tar.gz';
    }

    /**
     * Pack a staging directory into either a .zip or .tar.gz archive.
     */
    public function packDirectory(string $sourceDir, string $destinationArchivePath): void
    {
        $sourceReal = realpath($sourceDir);
        if ($sourceReal === false || !is_dir($sourceReal)) {
            throw new RuntimeException('Backup staging directory does not exist.');
        }

        $parentDir = dirname($destinationArchivePath);
        if (!is_dir($parentDir) && !mkdir($parentDir, 0750, true) && !is_dir($parentDir)) {
            throw new RuntimeException('Failed to create backup destination directory.');
        }

        if (str_ends_with(strtolower($destinationArchivePath), '.zip')) {
            $this->packAsZip($sourceReal, $destinationArchivePath);

            return;
        }

        $this->packAsTarGz($sourceReal, $destinationArchivePath);
    }

    /**
     * Safely extract a .zip or .tar.gz archive into a staging directory with Zip-Slip prevention.
     */
    public function unpackArchive(string $archivePath, string $destinationDir): void
    {
        if (!is_file($archivePath)) {
            throw new RuntimeException('Archive file could not be found.');
        }

        if (!is_dir($destinationDir) && !mkdir($destinationDir, 0750, true) && !is_dir($destinationDir)) {
            throw new RuntimeException('Failed to create restore staging directory.');
        }

        $destReal = realpath($destinationDir);
        if ($destReal === false) {
            throw new RuntimeException('Failed to resolve restore staging directory.');
        }

        $lower = strtolower($archivePath);
        if (str_ends_with($lower, '.zip')) {
            $this->unpackZip($archivePath, $destReal);

            return;
        }

        if (str_ends_with($lower, '.tar.gz') || str_ends_with($lower, '.tgz')) {
            $this->unpackTarGz($archivePath, $destReal);

            return;
        }

        throw new RuntimeException('Format arsip tidak didukung. Gunakan file .zip atau .tar.gz.');
    }

    private function packAsZip(string $sourceReal, string $destinationArchivePath): void
    {
        if (!$this->supportsZip()) {
            throw new RuntimeException('Ekstensi PHP ZipArchive tidak tersedia di server ini.');
        }

        $zip = new ZipArchive();
        if ($zip->open($destinationArchivePath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            throw new RuntimeException('Gagal membuat file arsip ZIP.');
        }

        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($sourceReal, RecursiveDirectoryIterator::SKIP_DOTS),
            RecursiveIteratorIterator::SELF_FIRST
        );

        foreach ($iterator as $item) {
            /** @var SplFileInfo $item */
            $fullPath = $item->getPathname();
            $relative = ltrim(str_replace('\\', '/', substr($fullPath, strlen($sourceReal))), '/');
            if ($relative === '') {
                continue;
            }

            if ($item->isDir()) {
                $zip->addEmptyDir($relative);
            } elseif ($item->isFile()) {
                $zip->addFile($fullPath, $relative);
            }
        }

        $zip->close();
    }

    private function packAsTarGz(string $sourceReal, string $destinationArchivePath): void
    {
        $tarPath = preg_replace('/\.gz$/i', '', $destinationArchivePath);
        if (!$tarPath) {
            $tarPath = $destinationArchivePath . '.tar';
        }

        @unlink($tarPath);
        @unlink($destinationArchivePath);

        $phar = null;

        try {
            $phar = new PharData($tarPath);
            $phar->buildFromDirectory($sourceReal);
            unset($phar);

            $this->compressFileGzip($tarPath, $destinationArchivePath);
        } finally {
            unset($phar);
            @unlink($tarPath);
        }

        if (!is_file($destinationArchivePath) || filesize($destinationArchivePath) === 0) {
            throw new RuntimeException('Gagal mengemas file arsip .tar.gz ke storage.');
        }
    }

    private function compressFileGzip(string $sourcePath, string $destGzPath): void
    {
        $in = fopen($sourcePath, 'rb');
        if ($in === false) {
            throw new RuntimeException('Gagal membaca arsip .tar sementara untuk kompresi.');
        }

        $gz = gzopen($destGzPath, 'wb6');
        if ($gz === false) {
            fclose($in);
            throw new RuntimeException('Gagal membuat stream kompresi .tar.gz.');
        }

        try {
            while (!feof($in)) {
                $chunk = fread($in, 65536);
                if ($chunk === false) {
                    throw new RuntimeException('Gagal membaca chunk data .tar saat kompresi.');
                }
                if ($chunk !== '') {
                    gzwrite($gz, $chunk);
                }
            }
        } finally {
            fclose($in);
            gzclose($gz);
        }
    }

    private function unpackZip(string $archivePath, string $destReal): void
    {
        if (!$this->supportsZip()) {
            throw new RuntimeException('Ekstensi PHP ZipArchive tidak tersedia untuk membaca arsip .zip.');
        }

        $zip = new ZipArchive();
        if ($zip->open($archivePath) !== true) {
            throw new RuntimeException('File arsip .zip tidak valid atau rusak.');
        }

        try {
            for ($i = 0; $i < $zip->numFiles; $i++) {
                $entryName = $zip->getNameIndex($i);
                if (!is_string($entryName)) {
                    continue;
                }

                $safeRelative = $this->sanitizeArchiveEntryPath($entryName);
                if ($safeRelative === null) {
                    continue;
                }

                $targetPath = $destReal . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $safeRelative);

                if (str_ends_with($entryName, '/')) {
                    if (!is_dir($targetPath)) {
                        mkdir($targetPath, 0750, true);
                    }

                    continue;
                }

                $parent = dirname($targetPath);
                if (!is_dir($parent)) {
                    mkdir($parent, 0750, true);
                }

                $stream = $zip->getStream($entryName);
                if ($stream === false) {
                    throw new RuntimeException("Gagal membaca entry arsip: {$safeRelative}");
                }

                $out = fopen($targetPath, 'wb');
                if ($out === false) {
                    fclose($stream);
                    throw new RuntimeException("Gagal menulis file restore: {$safeRelative}");
                }

                stream_copy_to_stream($stream, $out);
                fclose($stream);
                fclose($out);
            }
        } finally {
            $zip->close();
        }
    }

    private function unpackTarGz(string $archivePath, string $destReal): void
    {
        $archiveReal = realpath($archivePath);
        if ($archiveReal === false) {
            throw new RuntimeException('Gagal mengakses arsip .tar.gz.');
        }

        $tempTar = $this->prepareTarFileForExtraction($archiveReal, $destReal);
        $tarReal = realpath($tempTar);
        if ($tarReal === false) {
            @unlink($tempTar);
            throw new RuntimeException('Gagal menyiapkan arsip .tar untuk ekstraksi.');
        }

        $phar = null;

        try {
            try {
                $phar = new PharData($tarReal);
            } catch (Throwable) {
                throw new RuntimeException('File arsip tidak valid atau rusak. Pastikan Anda mengunggah file .tar.gz hasil backup aplikasi.');
            }

            $pharPrefix = 'phar://' . str_replace('\\', '/', $tarReal) . '/';
            $iterator = new RecursiveIteratorIterator($phar, RecursiveIteratorIterator::SELF_FIRST);

            foreach ($iterator as $file) {
                /** @var \PharFileInfo $file */
                $fullArchiveUri = str_replace('\\', '/', $file->getPathname());
                if (!str_starts_with($fullArchiveUri, $pharPrefix)) {
                    continue;
                }

                $entryName = substr($fullArchiveUri, strlen($pharPrefix));
                $safeRelative = $this->sanitizeArchiveEntryPath($entryName);
                if ($safeRelative === null) {
                    continue;
                }

                $targetPath = $destReal . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $safeRelative);

                if ($file->isDir()) {
                    if (!is_dir($targetPath)) {
                        mkdir($targetPath, 0750, true);
                    }
                } else {
                    $parent = dirname($targetPath);
                    if (!is_dir($parent)) {
                        mkdir($parent, 0750, true);
                    }
                    copy($file->getPathname(), $targetPath);
                }
            }
        } finally {
            unset($phar);
            @unlink($tempTar);
        }
    }

    private function prepareTarFileForExtraction(string $archiveReal, string $destReal): string
    {
        $head = $this->readFileHead($archiveReal, 512);
        if ($head === '') {
            throw new RuntimeException('File arsip backup kosong (0 byte).');
        }

        if (str_starts_with(ltrim($head), '<')) {
            throw new RuntimeException('File yang diunggah berisi HTML/error, bukan arsip .tar.gz. Unduh ulang file langsung dari tombol Unduh.');
        }

        $tempTar = dirname($destReal) . DIRECTORY_SEPARATOR . 'unpack-' . bin2hex(random_bytes(8)) . '.tar';

        $trimmedLeading = ltrim($head, " \t\r\n");
        $leadingOffset = strlen($head) - strlen($trimmedLeading);

        if (str_starts_with($trimmedLeading, "\x1f\x8b")) {
            $gzSource = $archiveReal;
            $cleanGzTemp = null;

            if ($leadingOffset > 0) {
                $cleanGzTemp = dirname($destReal) . DIRECTORY_SEPARATOR . 'clean-' . bin2hex(random_bytes(8)) . '.tar.gz';
                $this->copyWithoutLeadingBytes($archiveReal, $cleanGzTemp, $leadingOffset);
                $gzSource = $cleanGzTemp;
            }

            try {
                $this->decompressGzipFile($gzSource, $tempTar);
            } finally {
                if ($cleanGzTemp !== null) {
                    @unlink($cleanGzTemp);
                }
            }

            $decompressedHead = $this->readFileHead($tempTar, 512);
            if (str_starts_with($decompressedHead, "\x1f\x8b")) {
                $secondTar = dirname($destReal) . DIRECTORY_SEPARATOR . 'unpack2-' . bin2hex(random_bytes(8)) . '.tar';
                $this->decompressGzipFile($tempTar, $secondTar);
                @unlink($tempTar);
                $tempTar = $secondTar;
                $decompressedHead = $this->readFileHead($tempTar, 512);
            }

            if ($decompressedHead === '' || substr($decompressedHead, 257, 5) !== 'ustar') {
                @unlink($tempTar);
                throw new RuntimeException('Isi file arsip .tar.gz tidak valid atau korup.');
            }

            return $tempTar;
        }

        if (substr($head, 257, 5) === 'ustar') {
            if (!copy($archiveReal, $tempTar)) {
                throw new RuntimeException('Gagal menyalin arsip .tar sementara.');
            }

            return $tempTar;
        }

        throw new RuntimeException('Format file tidak valid atau rusak. Pastikan mengunggah file .tar.gz hasil backup aplikasi.');
    }

    private function readFileHead(string $path, int $length): string
    {
        $handle = fopen($path, 'rb');
        if ($handle === false) {
            return '';
        }

        try {
            return (string) fread($handle, $length);
        } finally {
            fclose($handle);
        }
    }

    private function decompressGzipFile(string $sourceGz, string $destPath): void
    {
        $gz = @gzopen($sourceGz, 'rb');
        if ($gz === false) {
            throw new RuntimeException('File arsip .tar.gz rusak dan gagal didekompresi.');
        }

        $out = fopen($destPath, 'wb');
        if ($out === false) {
            gzclose($gz);
            throw new RuntimeException('Gagal menyiapkan file sementara untuk ekstraksi arsip.');
        }

        try {
            while (!gzeof($gz)) {
                $chunk = gzread($gz, 65536);
                if ($chunk === false) {
                    throw new RuntimeException('Stream arsip .tar.gz terpotong atau korup.');
                }
                if ($chunk !== '') {
                    fwrite($out, $chunk);
                }
            }
        } finally {
            gzclose($gz);
            fclose($out);
        }
    }

    private function copyWithoutLeadingBytes(string $sourcePath, string $destPath, int $offsetBytes): void
    {
        $in = fopen($sourcePath, 'rb');
        if ($in === false) {
            throw new RuntimeException('Gagal membaca file arsip.');
        }

        $out = fopen($destPath, 'wb');
        if ($out === false) {
            fclose($in);
            throw new RuntimeException('Gagal menyiapkan salinan arsip bersih.');
        }

        try {
            fseek($in, $offsetBytes);
            stream_copy_to_stream($in, $out);
        } finally {
            fclose($in);
            fclose($out);
        }
    }

    /**
     * Reject Zip-Slip / Path Traversal paths and restrict extracted entries to backup namespaces.
     */
    private function sanitizeArchiveEntryPath(string $entryName): ?string
    {
        if (str_contains($entryName, "\0")) {
            throw new RuntimeException('Archive contains invalid null-byte path.');
        }

        $normalized = trim(str_replace('\\', '/', $entryName), '/');
        if ($normalized === '') {
            return null;
        }

        $segments = explode('/', $normalized);
        foreach ($segments as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                throw new RuntimeException("Blocked unsafe path traversal entry: {$entryName}");
            }
        }

        $allowedTop = in_array($segments[0], ['manifest.json', 'database', 'storage'], true);
        if (!$allowedTop) {
            throw new RuntimeException("Blocked unexpected archive entry outside backup scope: {$entryName}");
        }

        return $normalized;
    }
}
