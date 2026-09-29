import type { MediaMetadata, AudioOutputFormat } from './types'

export type MediaOperationType =
  | 'EXTRACT_AUDIO'
  | 'MERGE_VIDEOS'
  | 'MUTE_VIDEO'
  | 'ADD_AUDIO_TO_VIDEO'

export interface MediaOperationBase {
  id: string
  type: MediaOperationType
  label: string
}

export interface ExtractAudioOperation extends MediaOperationBase {
  type: 'EXTRACT_AUDIO'
  inputFile: File
  outputFormat: AudioOutputFormat
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
}

export interface MergeVideosOperation extends MediaOperationBase {
  type: 'MERGE_VIDEOS'
  videoFiles: File[]
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
  normalizeStrategy: 'none' | 'scale' | 'reencode'
}

export interface MuteVideoOperation extends MediaOperationBase {
  type: 'MUTE_VIDEO'
  inputFile: File
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
}

export interface AddAudioToVideoOperation extends MediaOperationBase {
  type: 'ADD_AUDIO_TO_VIDEO'
  videoFile: File
  audioFile: File
  outputFilename: string
  outputDirectory?: FileSystemDirectoryHandle
  mode: 'replace' | 'mix'
  newAudioVolume: number
  originalAudioVolume: number
  audioDurationBehavior: 'trim' | 'loop' | 'keep-video'
}

export type MediaOperation =
  | ExtractAudioOperation
  | MergeVideosOperation
  | MuteVideoOperation
  | AddAudioToVideoOperation

export interface MediaOperationResult {
  operationId: string
  success: boolean
  outputFile?: File
  error?: string
  metadata?: MediaMetadata
}

export interface MediaPipeline {
  id: string
  name: string
  operations: MediaOperation[]
  createdAt: number
  updatedAt: number
}

export interface PipelineExecutionResult {
  pipelineId: string
  results: MediaOperationResult[]
  finalOutput?: File
  success: boolean
}

export function createOperationId(): string {
  return `op_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function createPipelineId(): string {
  return `pipe_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

export function createExtractAudioOperation(
  inputFile: File,
  outputFormat: AudioOutputFormat,
  outputFilename: string,
  outputDirectory?: FileSystemDirectoryHandle
): ExtractAudioOperation {
  return {
    id: createOperationId(),
    type: 'EXTRACT_AUDIO',
    label: 'Extract Audio',
    inputFile,
    outputFormat,
    outputFilename,
    outputDirectory,
  }
}

export function createMergeVideosOperation(
  videoFiles: File[],
  outputFilename: string,
  outputDirectory?: FileSystemDirectoryHandle,
  normalizeStrategy: 'none' | 'scale' | 'reencode' = 'scale'
): MergeVideosOperation {
  return {
    id: createOperationId(),
    type: 'MERGE_VIDEOS',
    label: 'Merge Videos',
    videoFiles,
    outputFilename,
    outputDirectory,
    normalizeStrategy,
  }
}

export function createMuteVideoOperation(
  inputFile: File,
  outputFilename: string,
  outputDirectory?: FileSystemDirectoryHandle
): MuteVideoOperation {
  return {
    id: createOperationId(),
    type: 'MUTE_VIDEO',
    label: 'Mute Video',
    inputFile,
    outputFilename,
    outputDirectory,
  }
}

export function createAddAudioToVideoOperation(
  videoFile: File,
  audioFile: File,
  outputFilename: string,
  outputDirectory?: FileSystemDirectoryHandle,
  mode: 'replace' | 'mix' = 'replace',
  newAudioVolume = 1,
  originalAudioVolume = 1,
  audioDurationBehavior: 'trim' | 'loop' | 'keep-video' = 'trim'
): AddAudioToVideoOperation {
  return {
    id: createOperationId(),
    type: 'ADD_AUDIO_TO_VIDEO',
    label: 'Add Audio to Video',
    videoFile,
    audioFile,
    outputFilename,
    outputDirectory,
    mode,
    newAudioVolume,
    originalAudioVolume,
    audioDurationBehavior,
  }
}

export function createPipeline(
  name: string,
  operations: MediaOperation[] = []
): MediaPipeline {
  const now = Date.now()
  return {
    id: createPipelineId(),
    name,
    operations,
    createdAt: now,
    updatedAt: now,
  }
}

export function addOperationToPipeline(pipeline: MediaPipeline, operation: MediaOperation): MediaPipeline {
  return {
    ...pipeline,
    operations: [...pipeline.operations, operation],
    updatedAt: Date.now(),
  }
}

export function removeOperationFromPipeline(pipeline: MediaPipeline, operationId: string): MediaPipeline {
  return {
    ...pipeline,
    operations: pipeline.operations.filter(op => op.id !== operationId),
    updatedAt: Date.now(),
  }
}

export function reorderOperationsInPipeline(pipeline: MediaPipeline, fromIndex: number, toIndex: number): MediaPipeline {
  const operations = [...pipeline.operations]
  const [removed] = operations.splice(fromIndex, 1)
  operations.splice(toIndex, 0, removed)
  return {
    ...pipeline,
    operations,
    updatedAt: Date.now(),
  }
}

export type OperationExecutor = {
  executeExtractAudio(op: ExtractAudioOperation, onProgress: (p: { phase: string; progress: number; message: string }) => void, signal: AbortSignal): Promise<MediaOperationResult>
  executeMergeVideos(op: MergeVideosOperation, onProgress: (p: { phase: string; progress: number; message: string }) => void, signal: AbortSignal): Promise<MediaOperationResult>
  executeMuteVideo(op: MuteVideoOperation, onProgress: (p: { phase: string; progress: number; message: string }) => void, signal: AbortSignal): Promise<MediaOperationResult>
  executeAddAudioToVideo(op: AddAudioToVideoOperation, onProgress: (p: { phase: string; progress: number; message: string }) => void, signal: AbortSignal): Promise<MediaOperationResult>
}

export async function executePipeline(
  pipeline: MediaPipeline,
  executor: OperationExecutor,
  onOperationProgress: (operationId: string, progress: { phase: string; progress: number; message: string }) => void,
  onOperationComplete: (result: MediaOperationResult) => void,
  signal: AbortSignal
): Promise<PipelineExecutionResult> {
  const results: MediaOperationResult[] = []
  let lastOutput: File | undefined

  for (const operation of pipeline.operations) {
    if (signal.aborted) {
      return {
        pipelineId: pipeline.id,
        results,
        success: false,
      }
    }

    const opProgress = (p: { phase: string; progress: number; message: string }) =>
      onOperationProgress(operation.id, p)

    let result: MediaOperationResult

    switch (operation.type) {
      case 'EXTRACT_AUDIO':
        result = await executor.executeExtractAudio(operation, opProgress, signal)
        break
      case 'MERGE_VIDEOS':
        result = await executor.executeMergeVideos(operation, opProgress, signal)
        break
      case 'MUTE_VIDEO':
        result = await executor.executeMuteVideo(operation, opProgress, signal)
        break
      case 'ADD_AUDIO_TO_VIDEO':
        result = await executor.executeAddAudioToVideo(operation, opProgress, signal)
        break
      default:
        result = { operationId: 'unknown', success: false, error: 'Unknown operation type' }
    }

    results.push(result)
    onOperationComplete(result)

    if (!result.success || !result.outputFile) {
      return {
        pipelineId: pipeline.id,
        results,
        success: false,
      }
    }

    lastOutput = result.outputFile
  }

  return {
    pipelineId: pipeline.id,
    results,
    finalOutput: lastOutput,
    success: true,
  }
}