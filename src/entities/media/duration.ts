export type DurationMismatch = 'shorter' | 'longer' | 'equal'

/** Compare the actual durations, without treating unknown values as zero. */
export function compareMediaDurations(
  videoDuration: number | undefined,
  audioDuration: number | undefined,
): DurationMismatch | null {
  if (videoDuration === undefined || audioDuration === undefined ||
      !Number.isFinite(videoDuration) || !Number.isFinite(audioDuration) ||
      videoDuration <= 0 || audioDuration <= 0) return null
  if (Math.abs(videoDuration - audioDuration) < 0.1) return 'equal'
  return audioDuration < videoDuration ? 'shorter' : 'longer'
}
