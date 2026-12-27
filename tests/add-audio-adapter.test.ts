import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMediaEngine } from '../src/services/media-engine/ffmpeg-wasm-adapter'
import { buildAddAudioCommand } from '../src/services/media-engine/add-audio-command'

const mock = vi.hoisted(() => ({
  files: new Map<string, string | Uint8Array>(),
  probeArgs: [] as string[][],
  execArgs: [] as string[][],
  listeners: new Set<unknown>(),
  readNames: [] as string[],
  probeExit: 0,
  probeDocument: undefined as string | undefined,
  execExit: 0,
  whenExec: undefined as (() => void) | undefined,
}))

vi.mock('@ffmpeg/util', () => ({
  toBlobURL: async () => 'blob:fixture', // Never contact the CDN.
  fetchFile: async (file: File) => new Uint8Array(await file.arrayBuffer()),
}))
vi.mock('@ffmpeg/ffmpeg', () => ({
  FFmpeg: class {
    async load() { return true }
    async writeFile(name: string, data: Uint8Array) { mock.files.set(name, data); return true }
    async ffprobe(args: string[]) {
      mock.probeArgs.push(args)
      const output = args[args.indexOf('-o') + 1]
      mock.files.set(output, mock.probeDocument ?? JSON.stringify({
        format: { duration: '2', format_name: 'mp4', size: '100' },
        streams: [
          { index: 0, codec_name: 'h264', duration: '2', width: 160, height: 96 },
          { index: 1, codec_name: 'aac', duration: '0.4' },
        ],
      }))
      return mock.probeExit
    }
    async exec(args: string[]) {
      mock.execArgs.push(args)
      mock.files.set(args[args.length - 1], new Uint8Array([1, 2, 3]))
      mock.whenExec?.()
      return mock.execExit
    }
    async readFile(name: string) {
      mock.readNames.push(name)
      if (!mock.files.has(name)) throw new Error('missing mock file')
      return mock.files.get(name)
    }
    async deleteFile(name: string) { mock.files.delete(name); return true }
    on(_event: string, handler: unknown) { mock.listeners.add(handler) }
    off(_event: string, handler: unknown) { mock.listeners.delete(handler) }
    terminate() { mock.files.clear(); mock.listeners.clear() }
  }
}))

const engine = createMediaEngine()
function request() {
  return {
    videoFile: new File(['synthetic fixture'], 'video.mp4'),
    audioFile: new File(['synthetic fixture'], 'audio.wav'),
    outputFilename: 'out.mp4',
    mode: 'mix' as const, newAudioVolume: 1, originalAudioVolume: 1,
    audioDurationBehavior: 'loop' as const,
  }
}

describe('existing Add Audio adapter contract (fake WASM worker)', () => {
  beforeEach(() => {
    mock.probeArgs.length = mock.execArgs.length = mock.readNames.length = 0
    mock.files.clear(); mock.listeners.clear()
    mock.probeExit = mock.execExit = 0; mock.whenExec = undefined; mock.probeDocument = undefined
  })
  afterEach(async () => { await engine.terminate() })

  it('uses explicit FFprobe output and the verified duration-preserving command', async () => {
    const res = await engine.addAudioToVideo(request(), () => {}, new AbortController().signal)
    expect(res.outputFile.name).toBe('out.mp4')
    expect(res.duration).toBe(2)
    expect(mock.probeArgs[0]).toContain('-o')
    const command = mock.execArgs[0]
    const argsWithoutVideoLoop = command.filter(arg => arg !== '-stream_loop' && arg !== '-1')
    const inputs = argsWithoutVideoLoop.flatMap((arg, i) => arg === '-i' ? [argsWithoutVideoLoop[i + 1]] : [])
    expect(command).toEqual(buildAddAudioCommand({
      ...request(), videoInput: inputs[0], audioInput: inputs[1], output: command[command.length - 1],
      hasOriginalAudio: true,
    }))
    expect(mock.files.size).toBe(0)
    expect(mock.listeners.size).toBe(0)
  })

  it('accepts the WASM -1 sentinel only for a complete valid probe document', async () => {
    mock.probeExit = -1
    const result = await engine.probe(request().videoFile)
    expect(result.metadata.hasVideo).toBe(true)
    expect(result.metadata.duration).toBe(2)
    expect(mock.files.size).toBe(0)
  })

  it('rejects the WASM -1 sentinel with malformed or empty metadata', async () => {
    mock.probeExit = -1
    for (const document of ['not-json', '{"streams":[],"format":{}}', '{"error":{"code":-1},"streams":[{}],"format":{"format_name":"mp4"}}']) {
      mock.probeDocument = document
      await expect(engine.probe(request().videoFile)).rejects.toMatchObject({ code: 'CORRUPTED_MEDIA' })
      expect(mock.files.size).toBe(0)
    }
  })

  it('rejects a failed probe and removes its temporary files', async () => {
    mock.probeExit = 1
    await expect(engine.probe(request().videoFile)).rejects.toMatchObject({ code: 'CORRUPTED_MEDIA' })
    expect(mock.files.size).toBe(0)
  })

  it('does not serve partial output when FFmpeg reports failure; removes files/listener', async () => {
    mock.execExit = 2
    const progress = vi.fn()
    await expect(engine.addAudioToVideo(request(), progress, new AbortController().signal))
      .rejects.toMatchObject({ code: 'PROCESSING_FAILED' })
    expect(mock.readNames.some(name => name.endsWith('.mp4'))).toBe(false)
    expect(progress.mock.calls.some(([p]) => p.phase === 'completed')).toBe(false)
    expect(mock.files.size).toBe(0)
    expect(mock.listeners.size).toBe(0)
  })

  it('does not report success when cancelled while processing', async () => {
    const controller = new AbortController()
    const progress = vi.fn()
    mock.whenExec = () => controller.abort()
    await expect(engine.addAudioToVideo(request(), progress, controller.signal))
      .rejects.toMatchObject({ code: 'CANCELLED' })
    expect(progress.mock.calls.some(([p]) => p.phase === 'completed')).toBe(false)
    expect(mock.files.size).toBe(0)
    expect(mock.listeners.size).toBe(0)
  })
})
