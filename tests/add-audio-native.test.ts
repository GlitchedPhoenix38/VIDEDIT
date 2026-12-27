import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { buildAddAudioCommand } from '../src/services/media-engine/add-audio-command.ts'
import { compareMediaDurations } from '../src/entities/media/duration.ts'

const ffmpegAvailable = ['ffmpeg', 'ffprobe'].every(bin => spawnSync(bin, ['-version']).status === 0)
let fixture: string

function run(binary: string, args: string[]): Buffer {
  const result = spawnSync(binary, args, { timeout: 30_000, maxBuffer: 2 * 1024 * 1024 })
  assert.equal(result.status, 0, `${binary} failed: ${result.stderr?.toString() || result.error}`)
  return result.stdout
}

before(() => {
  if (!ffmpegAvailable) return
  fixture = mkdtempSync(join(tmpdir(), 'videdit-duration-'))
  run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=160x96:r=30:d=2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an', join(fixture, 'video.mp4')])
  run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=160x96:r=30:d=2',
    '-f', 'lavfi', '-i', 'sine=frequency=330:duration=0.4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', join(fixture, 'video-short-original.mp4')])
  for (const [name, duration] of [['short', '0.65'], ['long', '3.5']]) {
    run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', `sine=frequency=440:duration=${duration}`, join(fixture, `${name}.wav`)])
  }
})

after(() => { if (fixture) rmSync(fixture, { force: true, recursive: true }) })

test('duration mismatch is derived from current, valid metadata', () => {
  assert.equal(compareMediaDurations(2, 0.65), 'shorter')
  assert.equal(compareMediaDurations(2, 3.5), 'longer')
  assert.equal(compareMediaDurations(2, 2.03), 'equal')
  assert.equal(compareMediaDurations(2, undefined), null)
  assert.equal(compareMediaDurations(0, 1), null)
  assert.equal(compareMediaDurations(2, NaN), null)
})

test('invalid gains are rejected before invoking FFmpeg', () => {
  const options = { videoInput: 'v.mp4', audioInput: 'a.wav', output: 'o.mp4',
    mode: 'replace' as const, hasOriginalAudio: false, audioDurationBehavior: 'trim' as const,
    newAudioVolume: 1, originalAudioVolume: 1 }
  for (const gain of [NaN, Infinity, -1, 2.1]) {
    assert.throws(() => buildAddAudioCommand({ ...options, newAudioVolume: gain }), /volume/)
  }
})

test('probe writes JSON to an explicit output option', { skip: !ffmpegAvailable }, () => {
  const path = join(fixture, 'probe.json')
  run('ffprobe', ['-v', 'error', '-i', join(fixture, 'video.mp4'), '-show_streams',
    '-show_format', '-print_format', 'json', '-o', path])
  const probe = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(probe.streams[0].codec_type, 'video')
  assert.equal(probe.streams[0].nb_frames, '60')
})

function lateAudioRms(path: string): number {
  const buffer = run('ffmpeg', ['-v', 'error', '-ss', '1.6', '-i', path,
    '-t', '0.2', '-map', '0:a:0', '-ac', '1', '-f', 'f32le', 'pipe:1'])
  assert.ok(buffer.length > 0, 'audio should exist near video end')
  let sum = 0
  for (let i = 0; i + 4 <= buffer.length; i += 4) sum += buffer.readFloatLE(i) ** 2
  return Math.sqrt(sum / (buffer.length / 4))
}

const cases = [
  { name: 'replace-short-trim', audio: 'short', mode: 'replace', behavior: 'trim', hasOriginalAudio: false, lateSignal: false },
  { name: 'replace-short-keep', audio: 'short', mode: 'replace', behavior: 'keep-video', hasOriginalAudio: false, lateSignal: false },
  { name: 'replace-long-trim', audio: 'long', mode: 'replace', behavior: 'trim', hasOriginalAudio: false, lateSignal: true },
  { name: 'replace-long-keep', audio: 'long', mode: 'replace', behavior: 'keep-video', hasOriginalAudio: false, lateSignal: true },
  { name: 'replace-short-loop', audio: 'short', mode: 'replace', behavior: 'loop', hasOriginalAudio: false, lateSignal: true },
  { name: 'mix-short-loop', audio: 'short', mode: 'mix', behavior: 'loop', hasOriginalAudio: true, lateSignal: true },
  { name: 'mix-short-keep', audio: 'short', mode: 'mix', behavior: 'keep-video', hasOriginalAudio: true, lateSignal: false },
  { name: 'mix-long-trim', audio: 'long', mode: 'mix', behavior: 'trim', hasOriginalAudio: true, lateSignal: true },
  { name: 'mix-no-original', audio: 'short', mode: 'mix', behavior: 'trim', hasOriginalAudio: false, lateSignal: false },
] as const

for (const c of cases) {
  test(`command preserves 60 frames and 2-second video: ${c.name}`, { skip: !ffmpegAvailable }, () => {
    const videoInput = join(fixture, c.hasOriginalAudio ? 'video-short-original.mp4' : 'video.mp4')
    const output = join(fixture, `${c.name}.mp4`)
    const args = buildAddAudioCommand({
      videoInput, audioInput: join(fixture, `${c.audio}.wav`), output,
      mode: c.mode, newAudioVolume: 1, originalAudioVolume: 1,
      audioDurationBehavior: c.behavior, hasOriginalAudio: c.hasOriginalAudio,
    })
    run('ffmpeg', ['-v', 'error', ...args])
    const data = JSON.parse(run('ffprobe', ['-v', 'error',
      '-show_entries', 'stream=codec_type,duration,nb_frames:format=duration',
      '-of', 'json', output]).toString())
    const video = data.streams.find((stream: { codec_type: string }) => stream.codec_type === 'video')
    const audio = data.streams.find((stream: { codec_type: string }) => stream.codec_type === 'audio')
    assert.equal(video.nb_frames, '60')
    assert.equal(Number(video.duration), 2)
    assert.ok(Math.abs(Number(data.format.duration) - 2) < 0.04, 'container must not outlast video')
    assert.ok(Math.abs(Number(audio.duration) - 2) < 0.04, 'audio must cover video duration, with silence if needed')
    const rms = lateAudioRms(output)
    assert.ok(c.lateSignal ? rms > 0.01 : rms < 0.001, `unexpected final audio RMS ${rms}`)
  })
}
