<?php

namespace App\Exports\Sheets;

use App\Exports\Support\DailyActivityExportRow;
use App\Models\DailyActivity;
use App\Repositories\Contracts\DailyActivityRepositoryInterface;
use Carbon\CarbonImmutable;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class DailyActivitiesSheet implements FromArray, WithColumnWidths, WithStyles, WithTitle
{
    private int $dataRowsCount = 0;

    private readonly CarbonImmutable $resolvedDateFrom;

    private readonly CarbonImmutable $resolvedDateTo;

    private readonly ?int $resolvedCompanyId;

    /**
     * @param  list<string>  $workGroups
     */
    public function __construct(
        CarbonImmutable|string $dateFrom,
        CarbonImmutable|string $dateTo,
        int|string|null $companyId,
        private readonly ?string $companyName = null,
        private readonly array $workGroups = [],
        private readonly ?string $search = null,
    ) {
        $timezone = (string) config('app.timezone', 'Asia/Makassar');
        $this->resolvedDateFrom = $dateFrom instanceof CarbonImmutable
            ? $dateFrom
            : CarbonImmutable::parse((string) $dateFrom, $timezone);
        $this->resolvedDateTo = $dateTo instanceof CarbonImmutable
            ? $dateTo
            : CarbonImmutable::parse((string) $dateTo, $timezone);
        $this->resolvedCompanyId = $companyId !== null && $companyId !== '' && is_numeric($companyId)
            ? (int) $companyId
            : null;
    }

    /**
     * @return list<list<int|string>>
     */
    public function array(): array
    {
        /** @var DailyActivityRepositoryInterface $repo */
        $repo = app(DailyActivityRepositoryInterface::class);
        $records = $repo->getForPublicDashboard(
            $this->resolvedDateFrom,
            $this->resolvedDateTo,
            $this->resolvedCompanyId,
            $this->workGroups,
            $this->search,
            5000
        );

        $this->dataRowsCount = $records->count();

        $rows = [
            ['DAILY ACTIVITY LOG REPORT'],
            [
                'Periode: ' . $this->resolvedDateFrom->toDateString() . ' s/d ' . $this->resolvedDateTo->toDateString(),
                'Perusahaan: ' . ($this->companyName ?: 'All Companies'),
                'Work Group: ' . (! empty($this->workGroups) ? implode(', ', $this->workGroups) : 'All Work Groups'),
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
            $rows[] = ['-', '-', 'Belum ada daily activity pada periode ini.', '', '', '', '', '', '', '', ''];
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
