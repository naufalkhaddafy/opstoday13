<?php

namespace Database\Seeders;

use App\Models\Sow;
use App\Models\User;
use App\Models\Workplace;
use Illuminate\Database\Seeder;

class RotationMasterSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $supervisor = User::query()->role('supv')->first() ?? User::query()->first();

        $workplaces = [
            [
                'code' => 'WP-M5',
                'name' => 'M5 Minesite',
                'region_or_site' => 'Minesite Area',
                'pic_user_id' => $supervisor?->id,
                'is_active' => true,
            ],
            [
                'code' => 'WP-M2',
                'name' => 'M2 Minesite',
                'region_or_site' => 'Minesite Area',
                'pic_user_id' => $supervisor?->id,
                'is_active' => true,
            ],
        ];

        $workplaceCodes = array_column($workplaces, 'code');

        // Bersihkan master lama yang tidak lagi ada di seeder (nonaktifkan jika masih terikat riwayat rotasi)
        Workplace::query()
            ->whereNotIn('code', $workplaceCodes)
            ->get()
            ->each(function (Workplace $wp) {
                $inUse = $wp->originRotations()->exists() || $wp->targetRotations()->exists();
                if ($inUse) {
                    $wp->update(['is_active' => false]);
                } else {
                    $wp->delete();
                }
            });

        foreach ($workplaces as $wp) {
            Workplace::updateOrCreate(['code' => $wp['code']], $wp);
        }

        $sows = [
            [
                'code' => 'SOW-DSK-01',
                'title' => 'Desktop Support',
                'department' => 'End User Support',
                'pic_user_id' => $supervisor?->id,
                'required_skills' => [
                    'PC & Laptop Hardware Troubleshooting',
                    'Windows & Office Administration',
                    'Printer & Peripherals Maintenance',
                    'Active Directory Basic Support',
                    'IT Service Desk Ticketing',
                ],
                'is_active' => true,
            ],
            [
                'code' => 'SOW-SYS-01',
                'title' => 'Sys & Infra Administrator',
                'department' => 'IT Infrastructure',
                'pic_user_id' => $supervisor?->id,
                'required_skills' => [
                    'Linux & Windows Server Administration',
                    'Active Directory & LDAP Management',
                    'VMware ESXi & Hyper-V Virtualization',
                    'Network Routing & Switching',
                    'Backup & Disaster Recovery Procedures',
                ],
                'is_active' => true,
            ],
        ];

        $sowCodes = array_column($sows, 'code');

        Sow::query()
            ->whereNotIn('code', $sowCodes)
            ->get()
            ->each(function (Sow $sow) {
                $inUse = $sow->originRotations()->exists() || $sow->targetRotations()->exists();
                if ($inUse) {
                    $sow->update(['is_active' => false]);
                } else {
                    $sow->delete();
                }
            });

        foreach ($sows as $sow) {
            Sow::updateOrCreate(['code' => $sow['code']], $sow);
        }
    }
}
