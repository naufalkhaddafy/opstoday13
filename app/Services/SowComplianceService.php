<?php

namespace App\Services;

use App\Enums\RotationStatus;
use App\Enums\SowComplianceStatus;
use App\Models\Sow;
use App\Models\User;
use App\Models\UserRotation;

class SowComplianceService
{
    /**
     * Compare origin SOW (and engineer's rotation SOW history) with target SOW to evaluate compatibility and skill gaps.
     *
     * @return array{
     *     status: SowComplianceStatus,
     *     matching_skills: list<string>,
     *     missing_skills: list<string>,
     *     historical_skills_matched: list<string>,
     *     historical_sows: list<string>,
     *     compatibility_percentage: int,
     *     recommendation: string,
     *     notes: string
     * }
     */
    public function evaluateCompatibility(?Sow $originSow, ?Sow $targetSow, ?User $engineer = null): array
    {
        $historicalSowTitles = [];
        $historicalSkills = [];
        $originDepartments = [];

        if (!empty($originSow?->department)) {
            $originDepartments[] = strtolower(trim($originSow->department));
        }

        if ($engineer !== null) {
            $pastRotations = UserRotation::query()
                ->where('user_id', $engineer->id)
                ->whereIn('status', [RotationStatus::Active->value, RotationStatus::Completed->value])
                ->with([
                    'originSow:id,code,title,department,required_skills',
                    'targetSow:id,code,title,department,required_skills',
                ])
                ->get();

            foreach ($pastRotations as $rot) {
                foreach ([$rot->originSow, $rot->targetSow] as $histSow) {
                    if (!$histSow || ($originSow && $histSow->id === $originSow->id)) {
                        continue;
                    }

                    $historicalSowTitles[$histSow->id] = $histSow->title;

                    if (!empty($histSow->department)) {
                        $originDepartments[] = strtolower(trim($histSow->department));
                    }

                    foreach ($histSow->required_skills ?? [] as $sk) {
                        $historicalSkills[] = strtolower(trim($sk));
                    }
                }
            }
        }

        $historicalSkills = array_values(array_unique(array_filter($historicalSkills)));

        if (!$targetSow || (!$originSow && empty($historicalSkills))) {
            return [
                'status' => SowComplianceStatus::GapDetected,
                'matching_skills' => [],
                'missing_skills' => [],
                'historical_skills_matched' => [],
                'historical_sows' => [],
                'compatibility_percentage' => 0,
                'recommendation' => 'Data SOW asal atau target tidak lengkap. Verifikasi manual oleh supervisor diperlukan.',
                'notes' => 'SOW tidak terdefinisi lengkap.',
            ];
        }

        if ($originSow && $originSow->id === $targetSow->id) {
            return [
                'status' => SowComplianceStatus::Matched,
                'matching_skills' => $originSow->required_skills ?? [],
                'missing_skills' => [],
                'historical_skills_matched' => [],
                'historical_sows' => array_values($historicalSowTitles),
                'compatibility_percentage' => 100,
                'recommendation' => 'SOW identik. Engineer memenuhi 100% persyaratan keahlian teknis.',
                'notes' => 'Penugasan pada SOW yang sama.',
            ];
        }

        $originSkills = array_map('strtolower', array_map('trim', $originSow?->required_skills ?? []));
        $targetSkills = $targetSow->required_skills ?? [];

        $matching = [];
        $missing = [];
        $historicalMatched = [];

        foreach ($targetSkills as $skill) {
            $cleanSkill = strtolower(trim($skill));
            if ($this->hasSkillMatch($cleanSkill, $originSkills)) {
                $matching[] = $skill;
            } elseif ($this->hasSkillMatch($cleanSkill, $historicalSkills)) {
                $matching[] = $skill;
                $historicalMatched[] = $skill;
            } else {
                $missing[] = $skill;
            }
        }

        $totalTarget = count($targetSkills);
        $matchCount = count($matching);
        $percentage = $totalTarget > 0 ? (int) round(($matchCount / $totalTarget) * 100) : 100;

        $targetDept = !empty($targetSow->department) ? strtolower(trim($targetSow->department)) : null;
        $sameDepartment = $targetDept !== null && in_array($targetDept, $originDepartments, true);

        $historyNote = !empty($historicalMatched)
            ? ' (termasuk ' . count($historicalMatched) . ' skill dari riwayat rotasi SOW sebelumnya)'
            : '';

        if ($percentage >= 70) {
            $status = SowComplianceStatus::Matched;
            $recommendation = "Kesesuaian tinggi ({$percentage}%){$historyNote}. Kualifikasi mencukupi untuk rotasi tugas langsung.";
        } elseif ($percentage >= 40 || $sameDepartment) {
            $status = SowComplianceStatus::GapDetected;
            $recommendation = "Kesesuaian moderat ({$percentage}%){$historyNote}. Ditemukan gap keahlian (" . implode(', ', $missing) . "). Memerlukan briefing atau pelatihan singkat di awal rotasi.";
        } else {
            $status = SowComplianceStatus::Mismatch;
            $recommendation = "Gap keahlian signifikan ({$percentage}% kesesuaian){$historyNote}. Berbeda departemen/spesialisasi. Memerlukan override approval dari supervisor dengan rencana pendampingan khusus.";
        }

        $notes = sprintf(
            'Kompatibilitas: %d%% (%d/%d skill terpenuhi%s). %s',
            $percentage,
            $matchCount,
            $totalTarget,
            $historyNote,
            !empty($missing) ? 'Skill yang belum terpenuhi: ' . implode(', ', $missing) : 'Semua skill utama selaras.'
        );

        return [
            'status' => $status,
            'matching_skills' => $matching,
            'missing_skills' => $missing,
            'historical_skills_matched' => $historicalMatched,
            'historical_sows' => array_values($historicalSowTitles),
            'compatibility_percentage' => $percentage,
            'recommendation' => $recommendation,
            'notes' => $notes,
        ];
    }

    /**
     * Check if a skill matches any of the origin skills (supports fuzzy token matching).
     */
    private function hasSkillMatch(string $targetSkill, array $originSkills): bool
    {
        if (in_array($targetSkill, $originSkills, true)) {
            return true;
        }

        $targetTokens = array_filter(explode(' ', preg_replace('/[^a-z0-9]/', ' ', $targetSkill)));

        foreach ($originSkills as $originSkill) {
            $originTokens = array_filter(explode(' ', preg_replace('/[^a-z0-9]/', ' ', $originSkill)));
            $common = array_intersect($targetTokens, $originTokens);
            if (count($common) >= 2) {
                return true;
            }
        }

        return false;
    }
}
