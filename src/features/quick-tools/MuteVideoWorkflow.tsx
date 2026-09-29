import { useState, useCallback, useRef, useEffect } from 'react'
import type { MediaMetadata, MuteVideoRequest, MuteVideoResult, ProcessingProgress, ProcessingPhase } from '../../entities/media'
import type { UseCaseResult } from './use-cases'
import { createMuteVideoUseCase } from './use-cases'
import { createMediaEngine } from '../../services'
import { Button } from '../../shared/ui/Button'
import { Icon } from '../../shared/ui/Icon'
import { Panel } from '../../shared/ui/Panel'
import { IconButton } from '../../shared/ui/IconButton'

type MuteStep = 'select' | 'configure' | 'processing' | 'complete' | 'error'

interface MuteVideoWorkflowProps {
  onClose: () => void
  onMinimize?: () => void
}

const formatDuration = (seconds: number): string => {
  if (!seconds || seconds < 0) return 'Unknown'
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 1000)
  if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
  return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
}

const formatCodec = (streams: (MediaMetadata['videoStreams'] | MediaMetadata['audioStreams']) | undefined): string => {
  if (!streams || streams.length === 0) return 'None'
  return streams.map(s => s.codecName.toUpperCase()).join(', ')
}

export function MuteVideoWorkflow({ onClose, onMinimize }: MuteVideoWorkflowProps) {
  const [step, setStep] = useState<MuteStep>('select')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [metadata, setMetadata] = useState<MediaMetadata | null>(null)
  const [outputFilename, setOutputFilename] = useState('')
  const [outputDirectory, setOutputDirectory] = useState<FileSystemDirectoryHandle | null>(null)
  const [progress, setProgress] = useState<ProcessingProgress>({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
  const [error, setError] = useState<string | null>(null)
  const [resultFile, setResultFile] = useState<File | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)
  const useCaseRef = useRef<ReturnType<typeof createMuteVideoUseCase> | null>(null)

  useEffect(() => {
    let mounted = true
    const engine = createMediaEngine()
    const useCase = createMuteVideoUseCase(engine)
    useCaseRef.current = useCase

    const init = async () => {
      try {
        onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Initializing FFmpeg...', elapsedMs: 0 })
        await engine.initialize()
        if (mounted) {
          setIsInitialized(true)
          onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
        }
      } catch (err) {
        if (mounted) {
          setInitError('Failed to initialize media engine. Please refresh and try again.')
          onProgress({ phase: 'failed', progress: 0, currentOperation: 'Initialization failed', elapsedMs: 0 })
        }
      }
    }

    init()

    return () => {
      mounted = false
      engine.terminate()
    }
  }, [])

  const onProgress = useCallback((p: ProcessingProgress) => {
    setProgress(p)
  }, [])

  const handleFileSelect = useCallback(async (file: File) => {
    if (!useCaseRef.current) return
    setError(null)
    setVideoFile(file)
    setOutputFilename(file.name.replace(/\.[^/.]+$/, '') + '-muted.mp4')

    setStep('configure')
    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Reading video metadata...', elapsedMs: 0 })

    const result = await useCaseRef.current.probeVideo(file)
    if (result.success) {
      setMetadata(result.data!.metadata)
      onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
    } else {
      setError(result.error?.message || 'Failed to read video file')
      onProgress({ phase: 'failed', progress: 0, currentOperation: 'Failed to read video', elapsedMs: 0 })
    }
  }, [onProgress])

  const handleMute = useCallback(async () => {
    if (!videoFile || !useCaseRef.current || !isInitialized) return

    abortControllerRef.current = new AbortController()
    setStep('processing')
    setError(null)
    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Preparing mute operation...', elapsedMs: 0 })

    const request: MuteVideoRequest = {
      inputFile: videoFile,
      outputFilename,
      outputDirectory: outputDirectory || undefined,
    }

    const result: UseCaseResult<MuteVideoResult> = await useCaseRef.current.execute(request, onProgress, abortControllerRef.current.signal)

    if (result.success) {
      setResultFile(result.data!.outputFile)
      setStep('complete')
    } else {
      setError(result.error?.message || 'Mute operation failed')
      setStep('error')
    }
  }, [videoFile, outputFilename, outputDirectory, isInitialized, onProgress])

  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort()
    setStep('configure')
    onProgress({ phase: 'cancelled', progress: 0, currentOperation: 'Cancelled', elapsedMs: 0 })
  }, [onProgress])

  const handleRetry = useCallback(() => {
    setError(null)
    setStep('configure')
  }, [])

  const handleSelectAnother = useCallback(() => {
    setVideoFile(null)
    setMetadata(null)
    setResultFile(null)
    setError(null)
    setStep('select')
    onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
  }, [onProgress])

  const handleDownload = useCallback(() => {
    if (resultFile) {
      const url = URL.createObjectURL(resultFile)
      const a = document.createElement('a')
      a.href = url
      a.download = resultFile.name
      a.click()
      URL.revokeObjectURL(url)
    }
  }, [resultFile])

  const getPhaseLabel = (phase: ProcessingPhase): string => {
    const labels: Record<ProcessingPhase, string> = {
      idle: 'Ready',
      initializing: 'Initializing...',
      processing: 'Processing...',
      finalizing: 'Finalizing...',
      completed: 'Complete',
      failed: 'Failed',
      cancelled: 'Cancelled',
    }
    return labels[phase]
  }

  const renderSelectStep = () => (
    <div className="workflow-step select-step">
      <div className="drop-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) handleFileSelect(file) }}>
        <Icon name="video" size={48} />
        <h3>Select a video file</h3>
        <p>Drag and drop or click to browse</p>
        <Button onClick={() => document.getElementById('mute-video-input')?.click()}>Choose File</Button>
        <input id="mute-video-input" type="file" accept="video/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
      </div>
      {!isInitialized && !initError && <p className="init-status">Initializing media engine...</p>}
      {initError && <p className="error-text">{initError}</p>}
    </div>
  )

  const renderConfigureStep = () => (
    <div className="workflow-step configure-step">
      {metadata && (
        <div className="metadata-panel">
          <div className="metadata-header">
            <Icon name="video" size={20} />
            <div>
              <strong>{videoFile?.name}</strong>
              <span>{formatBytes(videoFile!.size)}</span>
            </div>
          </div>
          <div className="metadata-grid">
            <div className="metadata-item">
              <span className="label">Duration</span>
              <span className="value">{formatDuration(metadata.duration)}</span>
            </div>
            <div className="metadata-item">
              <span className="label">Resolution</span>
              <span className="value">{metadata.videoStreams[0]?.width || '?'}×{metadata.videoStreams[0]?.height || '?'}</span>
            </div>
            <div className="metadata-item">
              <span className="label">Video Codec</span>
              <span className="value">{formatCodec(metadata.videoStreams)}</span>
            </div>
            <div className="metadata-item">
              <span className="label">Audio Present</span>
              <span className="value">{metadata.hasAudio ? 'Yes' : 'No'}</span>
            </div>
            {metadata.hasAudio && (
              <div className="metadata-item">
                <span className="label">Audio Codec</span>
                <span className="value">{formatCodec(metadata.audioStreams)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="output-options">
        <h4>Operation</h4>
        <div className="operation-description">
          <Icon name="warning" size={20} />
          <div>
            <strong>Remove Audio Track</strong>
            <p>This will create a copy of the video with the audio stream removed. The video stream will be copied without re-encoding (fast, no quality loss).</p>
            {!metadata?.hasAudio && <p className="warning-text">Note: This video appears to have no audio track. The operation will still produce a video file without audio.</p>}
          </div>
        </div>

        <div className="filename-input">
          <label htmlFor="mute-output-filename">Output Filename</label>
          <input
            id="mute-output-filename"
            type="text"
            value={outputFilename}
            onChange={e => setOutputFilename(e.target.value)}
            placeholder="output.mp4"
          />
        </div>

        <div className="destination-row">
          <label>Destination</label>
          <Button tone="quiet" onClick={async () => { try { const handle = await (window as any).showDirectoryPicker(); setOutputDirectory(handle) } catch {} }}>Choose Folder</Button>
          {outputDirectory && <span className="dest-path">{outputDirectory.name}</span>}
        </div>
      </div>

      <div className="action-bar">
        <Button tone="quiet" onClick={handleSelectAnother}>← Back</Button>
        <Button tone="primary" onClick={handleMute} disabled={!isInitialized}>Mute Video</Button>
      </div>
    </div>
  )

  const renderProcessingStep = () => (
    <div className="workflow-step processing-step">
      <div className="processing-header">
        <h3>Removing Audio Track</h3>
        <span className="phase-badge">{getPhaseLabel(progress.phase)}</span>
      </div>
      <div className="progress-bar" role="progressbar" aria-valuenow={Math.round(progress.progress * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${progress.progress * 100}%` }} />
      </div>
      <p className="progress-text">{progress.currentOperation}</p>
      {progress.estimatedRemainingMs && (
        <p className="progress-eta">Estimated: {Math.round(progress.estimatedRemainingMs / 1000)}s remaining</p>
      )}
      <p className="progress-elapsed">Elapsed: {Math.round(progress.elapsedMs / 1000)}s</p>
      <Button tone="secondary" onClick={handleCancel}>Cancel</Button>
    </div>
  )

  const renderCompleteStep = () => (
    <div className="workflow-step complete-step">
      <div className="success-icon" aria-hidden="true">
        <Icon name="job" size={48} />
      </div>
      <h3>Mute Complete</h3>
      <p>{resultFile?.name} ({formatBytes(resultFile!.size)})</p>
      <div className="action-bar">
        <Button tone="quiet" onClick={handleSelectAnother}>Mute Another</Button>
        <Button tone="primary" onClick={handleDownload}>Download</Button>
      </div>
    </div>
  )

  const renderErrorStep = () => (
    <div className="workflow-step error-step">
      <Icon name="warning" size={48} />
      <h3>Operation Failed</h3>
      <p className="error-text">{error}</p>
      <div className="action-bar">
        <Button tone="quiet" onClick={handleRetry}>Try Again</Button>
        <Button tone="secondary" onClick={handleSelectAnother}>← Back</Button>
      </div>
    </div>
  )

  return (
    <Panel className="quick-tool-panel mute-video-workflow" aria-label="Mute Video">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Quick Tool</span>
          <strong>Mute Video</strong>
        </div>
        <div className="heading-actions">
          {onMinimize && <IconButton icon="chevron" label="Minimize" onClick={onMinimize} />}
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
      </div>
      <div className="workflow-content">
        {step === 'select' && renderSelectStep()}
        {step === 'configure' && renderConfigureStep()}
        {step === 'processing' && renderProcessingStep()}
        {step === 'complete' && renderCompleteStep()}
        {step === 'error' && renderErrorStep()}
      </div>
    </Panel>
  )
}