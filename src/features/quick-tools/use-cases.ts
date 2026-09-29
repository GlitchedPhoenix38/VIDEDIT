import type {
  MediaEngine,
  VideoToAudioRequest,
  VideoToAudioResult,
  VideoMergerRequest,
  VideoMergerResult,
  MuteVideoRequest,
  MuteVideoResult,
  AddAudioToVideoRequest,
  AddAudioToVideoResult,
  ProbeResult,
  ProcessingProgress,
  MediaErrorCode,
  CheckVideoCompatibilityRequest,
  VideoCompatibilityCheck,
} from '../../entities/media'

export interface UseCaseResult<T> {
  success: boolean
  data?: T
  error?: UseCaseError
}

export interface UseCaseError {
  code: MediaErrorCode
  message: string
  details?: string
}

export interface VideoToAudioUseCase {
  execute(request: VideoToAudioRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<UseCaseResult<VideoToAudioResult>>
  probe(file: File): Promise<UseCaseResult<ProbeResult>>
}

export interface VideoMergerUseCase {
  execute(request: VideoMergerRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<UseCaseResult<VideoMergerResult>>
  probeVideo(file: File): Promise<UseCaseResult<ProbeResult>>
  checkCompatibility(request: CheckVideoCompatibilityRequest): Promise<UseCaseResult<VideoCompatibilityCheck>>
}

export interface MuteVideoUseCase {
  execute(request: MuteVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<UseCaseResult<MuteVideoResult>>
  probeVideo(file: File): Promise<UseCaseResult<ProbeResult>>
}

export interface AddAudioToVideoUseCase {
  execute(request: AddAudioToVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<UseCaseResult<AddAudioToVideoResult>>
  probeVideo(file: File): Promise<UseCaseResult<ProbeResult>>
  probeAudio(file: File): Promise<UseCaseResult<ProbeResult>>
}

function createUseCaseError(error: unknown): UseCaseError {
  if (error && typeof error === 'object' && 'code' in error) {
    const e = error as { code: MediaErrorCode; message: string; details?: string }
    return { code: e.code, message: e.message, details: e.details }
  }
  return { code: 'UNKNOWN', message: String(error) }
}

export function createVideoToAudioUseCase(engine: MediaEngine): VideoToAudioUseCase {
  return {
    async execute(request, onProgress, signal) {
      try {
        const result = await engine.extractAudio(request, onProgress, signal)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async probe(file) {
      try {
        const result = await engine.probe(file)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
  }
}

export function createVideoMergerUseCase(engine: MediaEngine): VideoMergerUseCase {
  return {
    async execute(request, onProgress, signal) {
      try {
        const result = await engine.mergeVideos(request, onProgress, signal)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async probeVideo(file) {
      try {
        const result = await engine.probe(file)
        if (result.metadata.hasVideo) {
          return { success: true, data: result }
        }
        return { success: false, error: { code: 'UNSUPPORTED_FORMAT', message: 'Selected file does not contain video' } }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async checkCompatibility(request) {
      try {
        const result = await engine.checkVideoCompatibility(request)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
  }
}

export function createMuteVideoUseCase(engine: MediaEngine): MuteVideoUseCase {
  return {
    async execute(request, onProgress, signal) {
      try {
        const result = await engine.muteVideo(request, onProgress, signal)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async probeVideo(file) {
      try {
        const result = await engine.probe(file)
        if (result.metadata.hasVideo) {
          return { success: true, data: result }
        }
        return { success: false, error: { code: 'UNSUPPORTED_FORMAT', message: 'Selected file does not contain video' } }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
  }
}

export function createAddAudioToVideoUseCase(engine: MediaEngine): AddAudioToVideoUseCase {
  return {
    async execute(request, onProgress, signal) {
      try {
        const result = await engine.addAudioToVideo(request, onProgress, signal)
        return { success: true, data: result }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async probeVideo(file) {
      try {
        const result = await engine.probe(file)
        if (result.metadata.hasVideo) {
          return { success: true, data: result }
        }
        return { success: false, error: { code: 'UNSUPPORTED_FORMAT', message: 'Selected file does not contain video' } }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
    async probeAudio(file) {
      try {
        const result = await engine.probe(file)
        if (result.metadata.hasAudio) {
          return { success: true, data: result }
        }
        return { success: false, error: { code: 'UNSUPPORTED_FORMAT', message: 'Selected file does not contain audio' } }
      } catch (error) {
        return { success: false, error: createUseCaseError(error) }
      }
    },
  }
}