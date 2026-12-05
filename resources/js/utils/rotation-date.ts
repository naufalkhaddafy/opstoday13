import type { BookedRotationRange } from '@/types/rotation';

export function getLocalTodayIso(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function findOverlappingRotationRange(
    ranges: BookedRotationRange[],
    startDate: string,
    endDate?: string,
    isPermanent = false
): BookedRotationRange | undefined {
    if (!startDate || ranges.length === 0) {
        return undefined;
    }

    const reqEnd = isPermanent ? null : endDate || startDate;

    return ranges.find((item) => {
        const existingStart = item.start_date;
        const existingEnd = item.end_date || item.start_date;

        const startsBeforeReqEnds = reqEnd === null || existingStart <= reqEnd;
        const endsAfterReqStarts = existingEnd >= startDate;

        return startsBeforeReqEnds && endsAfterReqStarts;
    });
}

export function formatRotationRangeLabel(range: BookedRotationRange): string {
    if (range.end_date) {
        return `${range.start_date} s/d ${range.end_date}`;
    }

    return range.start_date;
}
