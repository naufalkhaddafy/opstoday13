<?php

namespace App\Exports;

use App\Exports\Support\DailyActivityExportRow;
use App\Models\DailyActivity;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class DailyActivitiesExport implements FromArray, WithColumnWidths, WithStyles, WithTitle
{
    private int $dataRowsCount = 0;

    /**
     * @param  array<string, mixed>  $filters
     */
    public function __construct(
        private readonly array $filters = [],
    ) {}

    /**
     * @return list<list<int|string>>
     */
    public function array(): array
    {
        /** @var DailyActivityRepositoryInterface $repo */
        $repo = app(DailyActivityRepositoryInterface::class);
        $records = $repo->listForExport($this->filters);
        $this->dataRowsCount = $records->count();

        $rows = [
            ['DAILY ACTIVITY LOG REPORT'],
            [
                'Periode: ' . ($this->filters['date_from'] ?? '-') . ' s/d ' . ($this->filters['date_to'] ?? '-'),
                'Source: ' . ($this->filters['source'] ?? 'all'),
            ],
            [''],
            DailyActivityExportRow::headings(),
        ];

        $index = 1;
        /** @var DailyActivity $item */
        foreach ($records as $item) {
            $rows[] = DailyActivityExportRow::fromModel($item, $index++);
        }

        if ($this->dataRowsCount === 0) {
            $rows[] = ['-', '-', 'Tidak ada data daily activity.', '', '', '', '', '', '', '', ''];
            $this->dataRowsCount = 1;
        }

        return $rows;
    }

    /**
     * @return array<string, int|float>
     */
    public function columnWidths(): array
    {
        return DailyActivityExportRow::columnWidths();
    }

    public function styles(Worksheet $sheet): array
    {
        DailyActivityExportRow::applyStyles($sheet, $this->dataRowsCount);

        return [];
    }

    public function title(): string
    {
        return 'Daily Activities';
    }
}
