export type MediaKind = 'video' | 'audio' | 'image'

export interface MediaStream {
  index: number
  codecName: string
  codecLongName: string
  profile: string
  width?: number
  height?: number
  duration?: number
  bitRate?: number
  sampleRate?: number
  channels?: number
  channelLayout?: string
  sampleFormat?: string
  frameRate?: string
  pixFormat?: string
  tags?: Record<string, string>
}

export interface MediaMetadata {
  filename: string
  formatName: string
  formatLongName: string
  duration: number
  size: number
  bitRate: number
  streams: MediaStream[]
  videoStreams: MediaStream[]
  audioStreams: MediaStream[]
  hasAudio: boolean
  hasVideo: boolean
}

export interface AudioOutputFormat {
  id: string
  label: string
  extension: string
  mimeType: string
  supported: boolean
}

export const AUDIO_OUTPUT_FORMATS: AudioOutputFormat[] = [
  { id: 'mp3', label: 'MP3', extension: 'mp3', mimeType: 'audio/mpeg', supported: true },
  { id: 'wav', label: 'WAV', extension: 'wav', mimeType: 'audio/wav', supported: true },
  { id: 'm4a', label: 'M4A (AAC)', extension: 'm4a', mimeType: 'audio/mp4', supported: true },
]

export interface VideoToAudioRequest {
  inputFile: File
  outputFormat: AudioOutputFormat
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
}

export interface VideoToAudioResult {
  outputFile: File
  duration: number
  size: number
}

export interface VideoFileInput {
  file: File
  metadata?: MediaMetadata
}

export interface VideoMergerRequest {
  videoFiles: VideoFileInput[]
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
  normalizeStrategy: 'none' | 'reencode' | 'scale'
}

export interface VideoCompatibilityCheck {
  compatible: boolean
  mismatches: string[]
  recommendedStrategy: 'none' | 'scale' | 'reencode'
}

export interface CheckVideoCompatibilityRequest {
  videoFiles: VideoFileInput[]
}

export interface VideoMergerResult {
  outputFile: File
  duration: number
  size: number
}

export interface MuteVideoRequest {
  inputFile: File
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
}

export interface MuteVideoResult {
  outputFile: File
  duration: number
  size: number
}

export interface AddAudioToVideoRequest {
  videoFile: File
  audioFile: File
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
  mode: 'replace' | 'mix'
  newAudioVolume: number
  originalAudioVolume: number
  audioDurationBehavior: 'trim' | 'loop' | 'keep-video'
}

export interface AddAudioToVideoResult {
  outputFile: File
  duration: number
  size: number
}

export interface ProbeResult {
  metadata: MediaMetadata
}

export type ProcessingPhase = 'idle' | 'initializing' | 'processing' | 'finalizing' | 'completed' | 'failed' | 'cancelled'

export interface ProcessingProgress {
  phase: ProcessingPhase
  progress: number
  currentOperation: string
  elapsedMs: number
  estimatedRemainingMs?: number
}

export type ProcessingStatus = ProcessingProgress['phase']

export interface MediaEngine {
  probe(file: File): Promise<ProbeResult>
  extractAudio(request: VideoToAudioRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<VideoToAudioResult>
  mergeVideos(request: VideoMergerRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<VideoMergerResult>
  checkVideoCompatibility(request: CheckVideoCompatibilityRequest): Promise<VideoCompatibilityCheck>
  muteVideo(request: MuteVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<MuteVideoResult>
  addAudioToVideo(request: AddAudioToVideoRequest, onProgress: (progress: ProcessingProgress) => void, signal: AbortSignal): Promise<AddAudioToVideoResult>
  getCapabilities(): MediaEngineCapabilities
  initialize(): Promise<void>
  terminate(): Promise<void>
}

export interface MediaEngineCapabilities {
  canExtractAudio: boolean
  canMergeVideos: boolean
  canMuteVideo: boolean
  canAddAudioToVideo: boolean
  supportedAudioOutputFormats: AudioOutputFormat[]
  maxFileSize?: number
  requiresInitialization: boolean
}

export interface MediaEngineError extends Error {
  code: MediaErrorCode
  details?: string
}

export type MediaErrorCode =
  | 'UNSUPPORTED_FORMAT'
  | 'NO_AUDIO_TRACK'
  | 'CORRUPTED_MEDIA'
  | 'FFMPEG_UNAVAILABLE'
  | 'FFMPEG_INIT_FAILED'
  | 'PROCESSING_FAILED'
  | 'CANCELLED'
  | 'INSUFFICIENT_DISK_SPACE'
  | 'DESTINATION_FAILED'
  | 'MISSING_FILE'
  | 'INCOMPATIBLE_VIDEOS'
  | 'NO_VIDEO_TRACK'
  | 'UNKNOWN'