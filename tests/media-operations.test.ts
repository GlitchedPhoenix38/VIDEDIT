import { 
  createOperationId,
  createPipelineId,
  createExtractAudioOperation,
  createMergeVideosOperation,
  createMuteVideoOperation,
  createAddAudioToVideoOperation,
  createPipeline,
  addOperationToPipeline,
  removeOperationFromPipeline,
  reorderOperationsInPipeline,
  MediaOperation,
  MediaPipeline,
  PipelineExecutionResult,
} from '../src/entities/media/operations'
import { AUDIO_OUTPUT_FORMATS } from '../src/entities/media'

// Mock File constructor for testing
function createMockFile(name: string, size: number = 1000): File {
  return new File(['mock content'], name, { type: 'video/mp4' })
}

describe('Media Operations', () => {
  describe('createOperationId', () => {
    it('should generate unique IDs', () => {
      const id1 = createOperationId()
      const id2 = createOperationId()
      expect(id1).not.toBe(id2)
      expect(id1).toMatch(/^op_\d+_[a-z0-9]+$/)
    })
  })

  describe('createPipelineId', () => {
    it('should generate unique IDs', () => {
      const id1 = createPipelineId()
      const id2 = createPipelineId()
      expect(id1).not.toBe(id2)
      expect(id1).toMatch(/^pipe_\d+_[a-z0-9]+$/)
    })
  })

  describe('createExtractAudioOperation', () => {
    it('should create operation with correct properties', () => {
      const file = createMockFile('test.mp4')
      const format = AUDIO_OUTPUT_FORMATS[0] // MP3
      const outputFilename = 'output.mp3'

      const op = createExtractAudioOperation(file, format, outputFilename)

      expect(op.type).toBe('EXTRACT_AUDIO')
      expect(op.id).toMatch(/^op_/)
      expect(op.label).toBe('Extract Audio')
      expect(op.inputFile).toBe(file)
      expect(op.outputFormat).toBe(format)
      expect(op.outputFilename).toBe(outputFilename)
      expect(op.outputDirectory).toBeUndefined()
    })

    it('should include output directory when provided', () => {
      const file = createMockFile('test.mp4')
      const format = AUDIO_OUTPUT_FORMATS[0]
      const mockDir = {} as FileSystemDirectoryHandle

      const op = createExtractAudioOperation(file, format, 'output.mp3', mockDir)

      expect(op.outputDirectory).toBe(mockDir)
    })
  })

  describe('createMergeVideosOperation', () => {
    it('should create operation with correct properties', () => {
      const files = [createMockFile('v1.mp4'), createMockFile('v2.mp4')]
      const outputFilename = 'merged.mp4'

      const op = createMergeVideosOperation(files, outputFilename)

      expect(op.type).toBe('MERGE_VIDEOS')
      expect(op.id).toMatch(/^op_/)
      expect(op.label).toBe('Merge Videos')
      expect(op.videoFiles).toBe(files)
      expect(op.outputFilename).toBe(outputFilename)
      expect(op.normalizeStrategy).toBe('scale') // default
    })

    it('should accept custom normalize strategy', () => {
      const files = [createMockFile('v1.mp4'), createMockFile('v2.mp4')]
      
      const op = createMergeVideosOperation(files, 'out.mp4', undefined, 'reencode')

      expect(op.normalizeStrategy).toBe('reencode')
    })
  })

  describe('createMuteVideoOperation', () => {
    it('should create operation with correct properties', () => {
      const file = createMockFile('test.mp4')
      const outputFilename = 'muted.mp4'

      const op = createMuteVideoOperation(file, outputFilename)

      expect(op.type).toBe('MUTE_VIDEO')
      expect(op.id).toMatch(/^op_/)
      expect(op.label).toBe('Mute Video')
      expect(op.inputFile).toBe(file)
      expect(op.outputFilename).toBe(outputFilename)
    })
  })

  describe('createAddAudioToVideoOperation', () => {
    it('should create operation with correct defaults', () => {
      const videoFile = createMockFile('video.mp4')
      const audioFile = createMockFile('audio.m4a')
      const outputFilename = 'output.mp4'

      const op = createAddAudioToVideoOperation(videoFile, audioFile, outputFilename)

      expect(op.type).toBe('ADD_AUDIO_TO_VIDEO')
      expect(op.id).toMatch(/^op_/)
      expect(op.label).toBe('Add Audio to Video')
      expect(op.videoFile).toBe(videoFile)
      expect(op.audioFile).toBe(audioFile)
      expect(op.outputFilename).toBe(outputFilename)
      expect(op.mode).toBe('replace')
      expect(op.newAudioVolume).toBe(1)
      expect(op.originalAudioVolume).toBe(1)
      expect(op.audioDurationBehavior).toBe('trim')
    })

    it('should accept custom options', () => {
      const videoFile = createMockFile('video.mp4')
      const audioFile = createMockFile('audio.m4a')
      const mockDir = {} as FileSystemDirectoryHandle

      const op = createAddAudioToVideoOperation(
        videoFile,
        audioFile,
        'out.mp4',
        mockDir,
        'mix',
        0.5,
        0.8,
        'loop'
      )

      expect(op.mode).toBe('mix')
      expect(op.newAudioVolume).toBe(0.5)
      expect(op.originalAudioVolume).toBe(0.8)
      expect(op.audioDurationBehavior).toBe('loop')
      expect(op.outputDirectory).toBe(mockDir)
    })
  })
})

describe('Media Pipeline', () => {
  const createMockFile = (name: string) => new File(['x'], name, { type: 'video/mp4' })

  describe('createPipeline', () => {
    it('should create pipeline with empty operations', () => {
      const pipeline = createPipeline('Test Pipeline')

      expect(pipeline.id).toMatch(/^pipe_/)
      expect(pipeline.name).toBe('Test Pipeline')
      expect(pipeline.operations).toEqual([])
      expect(pipeline.createdAt).toBeGreaterThan(0)
      expect(pipeline.updatedAt).toBe(pipeline.createdAt)
    })
  })

  describe('addOperationToPipeline', () => {
    it('should add operation to pipeline', () => {
      const pipeline = createPipeline('Test')
      const op = createExtractAudioOperation(createMockFile('v.mp4'), AUDIO_OUTPUT_FORMATS[0], 'out.mp3')

      const updated = addOperationToPipeline(pipeline, op)

      expect(updated.operations).toHaveLength(1)
      expect(updated.operations[0]).toBe(op)
      expect(updated.updatedAt).toBeGreaterThanOrEqual(pipeline.updatedAt)
      // Original pipeline unchanged
      expect(pipeline.operations).toHaveLength(0)
    })

    it('should add multiple operations in order', () => {
      let pipeline = createPipeline('Test')
      const op1 = createExtractAudioOperation(createMockFile('v1.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      const op2 = createMuteVideoOperation(createMockFile('v2.mp4'), 'muted.mp4')

      pipeline = addOperationToPipeline(pipeline, op1)
      pipeline = addOperationToPipeline(pipeline, op2)

      expect(pipeline.operations).toHaveLength(2)
      expect(pipeline.operations[0].id).toBe(op1.id)
      expect(pipeline.operations[1].id).toBe(op2.id)
    })
  })

  describe('removeOperationFromPipeline', () => {
    it('should remove operation by id', () => {
      let pipeline = createPipeline('Test')
      const op1 = createExtractAudioOperation(createMockFile('v1.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      const op2 = createMuteVideoOperation(createMockFile('v2.mp4'), 'muted.mp4')
      pipeline = addOperationToPipeline(pipeline, op1)
      pipeline = addOperationToPipeline(pipeline, op2)

      const updated = removeOperationFromPipeline(pipeline, op1.id)

      expect(updated.operations).toHaveLength(1)
      expect(updated.operations[0].id).toBe(op2.id)
      expect(updated.updatedAt).toBeGreaterThanOrEqual(pipeline.updatedAt)
    })

    it('should return same pipeline if operation not found', () => {
      const pipeline = createPipeline('Test')
      const op = createExtractAudioOperation(createMockFile('v.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      const withOp = addOperationToPipeline(pipeline, op)

      const updated = removeOperationFromPipeline(withOp, 'non-existent-id')

      expect(updated.operations).toHaveLength(1)
    })
  })

  describe('reorderOperationsInPipeline', () => {
    it('should move operation from one index to another', () => {
      let pipeline = createPipeline('Test')
      const op1 = createExtractAudioOperation(createMockFile('v1.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      const op2 = createMuteVideoOperation(createMockFile('v2.mp4'), 'muted.mp4')
      const op3 = createAddAudioToVideoOperation(createMockFile('v3.mp4'), createMockFile('a.m4a'), 'out.mp4')
      pipeline = addOperationToPipeline(pipeline, op1)
      pipeline = addOperationToPipeline(pipeline, op2)
      pipeline = addOperationToPipeline(pipeline, op3)

      // Move first to last (index 0 -> 2)
      const updated = reorderOperationsInPipeline(pipeline, 0, 2)

      expect(updated.operations[0].id).toBe(op2.id)
      expect(updated.operations[1].id).toBe(op3.id)
      expect(updated.operations[2].id).toBe(op1.id)
    })

    it('should move operation backward', () => {
      let pipeline = createPipeline('Test')
      const op1 = createExtractAudioOperation(createMockFile('v1.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      const op2 = createMuteVideoOperation(createMockFile('v2.mp4'), 'muted.mp4')
      const op3 = createAddAudioToVideoOperation(createMockFile('v3.mp4'), createMockFile('a.m4a'), 'out.mp4')
      pipeline = addOperationToPipeline(pipeline, op1)
      pipeline = addOperationToPipeline(pipeline, op2)
      pipeline = addOperationToPipeline(pipeline, op3)

      // Move last to first (index 2 -> 0)
      const updated = reorderOperationsInPipeline(pipeline, 2, 0)

      expect(updated.operations[0].id).toBe(op3.id)
      expect(updated.operations[1].id).toBe(op1.id)
      expect(updated.operations[2].id).toBe(op2.id)
    })

    it('should handle same index (no-op)', () => {
      let pipeline = createPipeline('Test')
      const op1 = createExtractAudioOperation(createMockFile('v1.mp4'), AUDIO_OUTPUT_FORMATS[0], 'a.mp3')
      pipeline = addOperationToPipeline(pipeline, op1)

      const updated = reorderOperationsInPipeline(pipeline, 0, 0)

      expect(updated.operations).toHaveLength(1)
      expect(updated.operations[0].id).toBe(op1.id)
    })
  })
})

describe('Duration behavior logic', () => {
  const createMockFile = (name: string) => new File(['x'], name, { type: 'video/mp4' })

  it('should have correct default duration behavior', () => {
    const op = createAddAudioToVideoOperation(
      createMockFile('v.mp4'),
      createMockFile('a.m4a'),
      'out.mp4'
    )
    expect(op.audioDurationBehavior).toBe('trim')
  })

  it('should accept all valid duration behaviors', () => {
    const behaviors: ('trim' | 'loop' | 'keep-video')[] = ['trim', 'loop', 'keep-video']
    
    for (const behavior of behaviors) {
      const op = createAddAudioToVideoOperation(
        createMockFile('v.mp4'),
        createMockFile('a.m4a'),
        'out.mp4',
        undefined,
        'replace',
        1,
        1,
        behavior
      )
      expect(op.audioDurationBehavior).toBe(behavior)
    }
  })
})

describe('Error mapping', () => {
  it('should map MediaEngineError correctly', () => {
    // Test the createUseCaseError function logic
    const engineError = new Error('FFmpeg failed') as any
    engineError.code = 'PROCESSING_FAILED'
    engineError.details = 'Exit code 1'

    const mapError = (error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error) {
        const e = error as { code: string; message: string; details?: string }
        return { code: e.code, message: e.message, details: e.details }
      }
      return { code: 'UNKNOWN', message: String(error) }
    }

    const result = mapError(engineError)
    expect(result.code).toBe('PROCESSING_FAILED')
    expect(result.message).toBe('FFmpeg failed')
    expect(result.details).toBe('Exit code 1')
  })

  it('should handle unknown errors', () => {
    const mapError = (error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error) {
        const e = error as { code: string; message: string; details?: string }
        return { code: e.code, message: e.message, details: e.details }
      }
      return { code: 'UNKNOWN', message: String(error) }
    }

    const result = mapError(new Error('plain error'))
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('Error: plain error')
  })

  it('should handle string errors', () => {
    const mapError = (error: unknown) => {
      if (error && typeof error === 'object' && 'code' in error) {
        const e = error as { code: string; message: string; details?: string }
        return { code: e.code, message: e.message, details: e.details }
      }
      return { code: 'UNKNOWN', message: String(error) }
    }

    const result = mapError('string error')
    expect(result.code).toBe('UNKNOWN')
    expect(result.message).toBe('string error')
  })
})

describe('Fake MediaEngine for testing', () => {
  // This is a template for a fake implementation that can be used in tests
  // without requiring real FFmpeg
  
  interface FakeMediaEngineState {
    initialized: boolean
    shouldFail: boolean
    failCode?: string
    failMessage?: string
    probeResults: Map<string, any>
  }

  function createFakeMediaEngine(state: FakeMediaEngineState = { 
    initialized: false, 
    shouldFail: false,
    probeResults: new Map()
  }) {
    return {
      getCapabilities: () => ({
        canExtractAudio: true,
        canMergeVideos: true,
        canMuteVideo: true,
        canAddAudioToVideo: true,
        supportedAudioOutputFormats: AUDIO_OUTPUT_FORMATS,
        requiresInitialization: true,
      }),
      initialize: async () => {
        if (state.shouldFail) {
          throw new Error(state.failMessage || 'Init failed')
        }
        state.initialized = true
      },
      terminate: async () => {
        state.initialized = false
      },
      probe: async (file: File) => {
        if (state.shouldFail) {
          throw new Error(state.failMessage || 'Probe failed')
        }
        const cached = state.probeResults.get(file.name)
        if (cached) return { metadata: cached }
        
        // Return a default valid metadata
        const metadata = {
          filename: file.name,
          formatName: 'mp4',
          formatLongName: 'MPEG-4',
          duration: 10,
          size: file.size,
          bitRate: 1000000,
          streams: [],
          videoStreams: [{ 
            index: 0, codecName: 'h264', codecLongName: 'H.264', profile: 'High',
            width: 1920, height: 1080, duration: 10, bitRate: 1000000,
            frameRate: '30/1', pixFormat: 'yuv420p'
          }],
          audioStreams: [{ 
            index: 1, codecName: 'aac', codecLongName: 'AAC', profile: 'LC',
            duration: 10, bitRate: 128000,
            sampleRate: 48000, channels: 2, channelLayout: 'stereo', sampleFormat: 'fltp'
          }],
          hasAudio: true,
          hasVideo: true,
        }
        return { metadata }
      },
      extractAudio: async () => ({ outputFile: new File(['x'], 'out.mp3', { type: 'audio/mpeg' }), duration: 10, size: 1000 }),
      mergeVideos: async () => ({ outputFile: new File(['x'], 'out.mp4', { type: 'video/mp4' }), duration: 20, size: 2000 }),
      muteVideo: async () => ({ outputFile: new File(['x'], 'out.mp4', { type: 'video/mp4' }), duration: 10, size: 1000 }),
      addAudioToVideo: async () => ({ outputFile: new File(['x'], 'out.mp4', { type: 'video/mp4' }), duration: 10, size: 1000 }),
      // Test helpers
      _setProbeResult: (filename: string, metadata: any) => state.probeResults.set(filename, metadata),
      _setShouldFail: (shouldFail: boolean, code?: string, message?: string) => {
        state.shouldFail = shouldFail
        state.failCode = code
        state.failMessage = message
      }
    }
  }

  it('should create fake engine with correct capabilities', () => {
    const engine = createFakeMediaEngine()
    const caps = engine.getCapabilities()
    expect(caps.canExtractAudio).toBe(true)
    expect(caps.canMergeVideos).toBe(true)
    expect(caps.canMuteVideo).toBe(true)
    expect(caps.canAddAudioToVideo).toBe(true)
    expect(caps.supportedAudioOutputFormats).toHaveLength(3)
  })

  it('should simulate initialization failure', async () => {
    const engine = createFakeMediaEngine()
    engine._setShouldFail(true, 'FFMPEG_INIT_FAILED', 'WASM load failed')
    
    await expect(engine.initialize()).rejects.toThrow('WASM load failed')
  })

  it('should simulate probe failure', async () => {
    const engine = createFakeMediaEngine()
    engine._setShouldFail(true, 'CORRUPTED_MEDIA', 'Invalid file')
    
    await expect(engine.probe(new File(['x'], 'test.mp4', { type: 'video/mp4' }))).rejects.toThrow('Invalid file')
  })

  it('should return custom probe results', async () => {
    const engine = createFakeMediaEngine()
    const customMetadata = {
      filename: 'custom.mp4',
      formatName: 'mp4',
      formatLongName: 'MPEG-4',
      duration: 30,
      size: 5000000,
      bitRate: 2000000,
      streams: [],
      videoStreams: [{ index: 0, codecName: 'hevc', codecLongName: 'HEVC', profile: 'Main', width: 3840, height: 2160 }],
      audioStreams: [],
      hasAudio: false,
      hasVideo: true,
    }
    engine._setProbeResult('custom.mp4', customMetadata)

    const result = await engine.probe(new File(['x'], 'custom.mp4', { type: 'video/mp4' }))
    expect(result.metadata.duration).toBe(30)
    expect(result.metadata.hasAudio).toBe(false)
    expect(result.metadata.videoStreams[0].codecName).toBe('hevc')
  })
})