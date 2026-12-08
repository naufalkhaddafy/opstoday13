<?php

namespace App\Exports\Support;

use App\Models\DailyActivity;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class DailyActivityExportRow
{
    /**
     * @return list<string>
     */
    public static function headings(): array
    {
        return [
            'No',
            'Tanggal',
            'Engineer',
            'Employee ID',
            'Perusahaan',
            'Grup',
            'Shift',
            'Activity',
            'Description',
            'Source',
            'Dicatat Pada',
        ];
    }

    /**
     * @return list<int|string>
     */
    public static function fromModel(DailyActivity $item, int $index): array
    {
        $timezone = (string) config('app.timezone', 'Asia/Makassar');

        return [
            $index,
            $item->activity_date?->toDateString() ?? '-',
            self::safeText($item->user?->name ?? '-'),
            self::safeText($item->user?->employee_id ?? '-'),
            self::safeText($item->user?->company?->name ?? '-'),
            self::safeText($item->user?->group?->name ?? '-'),
            self::safeText($item->resolvedShiftLabel() ?? '-'),
            self::safeText($item->activity),
            self::safeText($item->description ?? '-'),
            strtoupper((string) ($item->source ?? 'web')),
            $item->created_at?->timezone($timezone)->format('Y-m-d H:i') ?? '-',
        ];
    }

    /**
     * @return array<string, int|float>
     */
    public static function columnWidths(): array
    {
        return [
            'A' => 6,
            'B' => 14,
            'C' => 24,
            'D' => 15,
            'E' => 20,
            'F' => 18,
            'G' => 18,
            'H' => 36,
            'I' => 48,
            'J' => 10,
            'K' => 18,
        ];
    }

    public static function applyStyles(Worksheet $sheet, int $dataRowsCount): void
    {
        $headerRow = 4;
        for ($row = 1; $row <= 10; $row++) {
            if (trim((string) $sheet->getCell("A{$row}")->getValue()) === 'No') {
                $headerRow = $row;
                break;
            }
        }

        $firstDataRow = $headerRow + 1;
        $lastRow = $headerRow + max(1, $dataRowsCount);

        $sheet->mergeCells('A1:K1');
        $sheet->getStyle('A1')->getFont()->setBold(true)->setSize(13)->getColor()->setRGB('1B5E20');
        $sheet->getStyle('A2:K2')->getFont()->setSize(10)->getColor()->setRGB('475569');

        $sheet->getStyle("A{$headerRow}:K{$headerRow}")->applyFromArray([
            'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
            'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '1B5E20']],
            'alignment' => ['vertical' => Alignment::VERTICAL_CENTER, 'wrapText' => true],
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => '1B5E20']],
            ],
        ]);

        $sheet->getStyle("A{$firstDataRow}:K{$lastRow}")->applyFromArray([
            'borders' => [
                'allBorders' => ['borderStyle' => Border::BORDER_THIN, 'color' => ['rgb' => 'D1D5DB']],
            ],
            'alignment' => ['vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true],
        ]);
    }

    private static function safeText(?string $value): string
    {
        $text = (string) ($value ?? '');
        if ($text !== '' && preg_match('/^[=+\-@\t\r]/', $text) === 1) {
            return "'" . $text;
        }

        return $text;
    }
}
