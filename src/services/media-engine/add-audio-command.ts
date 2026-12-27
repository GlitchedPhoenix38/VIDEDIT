import type { AddAudioToVideoRequest } from '../../entities/media'

type AudioSettings = Pick<AddAudioToVideoRequest,
  'mode' | 'newAudioVolume' | 'originalAudioVolume' | 'audioDurationBehavior'>

export interface AddAudioCommandOptions extends AudioSettings {
  videoInput: string
  audioInput: string
  output: string
  hasOriginalAudio: boolean
}

function validatedVolume(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > 2) {
    throw new Error('Audio volume must be between 0% and 200%')
  }
  return value
}

/**
 * Preserve the complete video stream for every duration behavior.
 * - Non-looping audio is trimmed at the last video frame or padded with silence.
 * - Looping audio repeats until the last video frame.
 * - Mixed tracks may be shorter than the video, so use longest and pad the sum.
 * With apad, the video is always the limiting stream for -shortest.
 */
export function buildAddAudioCommand(options: AddAudioCommandOptions): string[] {
  const newVolume = validatedVolume(options.newAudioVolume)
  const originalVolume = validatedVolume(options.originalAudioVolume)
  const mix = options.mode === 'mix' && options.hasOriginalAudio
  const args = ['-hide_banner', '-i', options.videoInput]
  if (options.audioDurationBehavior === 'loop') args.push('-stream_loop', '-1')
  args.push('-i', options.audioInput)

  const filter = mix
    ? `[0:a:0]volume=${originalVolume}[origaudio];[1:a:0]volume=${newVolume}[newaudio];[origaudio][newaudio]amix=inputs=2:duration=longest:dropout_transition=0,apad[outputaudio]`
    : `[1:a:0]volume=${newVolume},apad[outputaudio]`

  return [
    ...args, '-filter_complex', filter,
    '-map', '0:v:0', '-map', '[outputaudio]',
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
    '-shortest', options.output,
  ]
}
