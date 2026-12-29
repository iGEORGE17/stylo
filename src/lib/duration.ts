/** 30 → "30 mins", 120 → "2 hrs", 90 → "90 mins" (matches the Stitch copy). */
export function formatDuration(minutes: number): string {
  if (minutes >= 120 && minutes % 60 === 0) return `${minutes / 60} hrs`;
  return `${minutes} mins`;
}

export const SERVICE_DURATION_OPTIONS = [15, 20, 30, 45, 60, 90, 120, 150, 180, 240];
