import { useState, useCallback, useRef, useEffect } from 'react'
import type { MediaMetadata, AddAudioToVideoRequest, AddAudioToVideoResult, ProcessingProgress, ProcessingPhase } from '../../entities/media'
import { compareMediaDurations } from '../../entities/media/duration'
import type { UseCaseResult } from './use-cases'
import { createAddAudioToVideoUseCase } from './use-cases'
import { createMediaEngine } from '../../services'
import { Button } from '../../shared/ui/Button'
import { Icon } from '../../shared/ui/Icon'
import { Panel } from '../../shared/ui/Panel'
import { IconButton } from '../../shared/ui/IconButton'

type AddAudioStep = 'select-video' | 'select-audio' | 'configure' | 'processing' | 'complete' | 'error'

interface AddAudioToVideoWorkflowProps {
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

export function AddAudioToVideoWorkflow({ onClose, onMinimize }: AddAudioToVideoWorkflowProps) {
  const [step, setStep] = useState<AddAudioStep>('select-video')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [videoMetadata, setVideoMetadata] = useState<MediaMetadata | null>(null)
  const [audioMetadata, setAudioMetadata] = useState<MediaMetadata | null>(null)
  const [outputFilename, setOutputFilename] = useState('')
  const [outputDirectory, setOutputDirectory] = useState<FileSystemDirectoryHandle | null>(null)
  const [mode, setMode] = useState<'replace' | 'mix'>('replace')
  const [newAudioVolume, setNewAudioVolume] = useState(1)
  const [originalAudioVolume, setOriginalAudioVolume] = useState(1)
  const [audioDurationBehavior, setAudioDurationBehavior] = useState<'trim' | 'loop' | 'keep-video'>('trim')
  const [progress, setProgress] = useState<ProcessingProgress>({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
  const [error, setError] = useState<string | null>(null)
  const [resultFile, setResultFile] = useState<File | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)
  const durationMismatch = compareMediaDurations(videoMetadata?.duration, audioMetadata?.duration)

  const abortControllerRef = useRef<AbortController | null>(null)
  const useCaseRef = useRef<ReturnType<typeof createAddAudioToVideoUseCase> | null>(null)

  useEffect(() => {
    let mounted = true
    const engine = createMediaEngine()
    const useCase = createAddAudioToVideoUseCase(engine)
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

  const handleVideoSelect = useCallback(async (file: File) => {
    if (!useCaseRef.current) return
    setError(null)
    setVideoFile(file)
    setOutputFilename(file.name.replace(/\.[^/.]+$/, '') + '-with-audio.mp4')

    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Reading video metadata...', elapsedMs: 0 })

    const result = await useCaseRef.current.probeVideo(file)
    if (result.success) {
      setVideoMetadata(result.data!.metadata)
      setStep('select-audio')
      onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
    } else {
      setError(result.error?.message || 'Failed to read video file')
      onProgress({ phase: 'failed', progress: 0, currentOperation: 'Failed to read video', elapsedMs: 0 })
    }
  }, [onProgress])

  const handleAudioSelect = useCallback(async (file: File) => {
    if (!useCaseRef.current || !videoMetadata) return
    setError(null)
    setAudioFile(file)

    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Reading audio metadata...', elapsedMs: 0 })

    const result = await useCaseRef.current.probeAudio(file)
    if (result.success) {
      const metadata = result.data!.metadata
      setAudioMetadata(metadata)
      if (compareMediaDurations(videoMetadata.duration, metadata.duration) !== 'shorter') {
        setAudioDurationBehavior(current => current === 'loop' ? 'trim' : current)
      }
      setStep('configure')
      onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
    } else {
      setError(result.error?.message || 'Failed to read audio file')
      onProgress({ phase: 'failed', progress: 0, currentOperation: 'Failed to read audio', elapsedMs: 0 })
    }
  }, [videoMetadata, onProgress])


  const handleAddAudio = useCallback(async () => {
    if (!videoFile || !audioFile || !useCaseRef.current || !isInitialized) return

    abortControllerRef.current = new AbortController()
    setStep('processing')
    setError(null)
    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Preparing operation...', elapsedMs: 0 })

    const request: AddAudioToVideoRequest = {
      videoFile,
      audioFile,
      outputFilename,
      outputDirectory: outputDirectory || undefined,
      mode,
      newAudioVolume,
      originalAudioVolume,
      audioDurationBehavior,
    }

    const result: UseCaseResult<AddAudioToVideoResult> = await useCaseRef.current.execute(request, onProgress, abortControllerRef.current.signal)

    if (result.success) {
      setResultFile(result.data!.outputFile)
      setStep('complete')
    } else {
      setError(result.error?.message || 'Operation failed')
      setStep('error')
    }
  }, [videoFile, audioFile, outputFilename, outputDirectory, mode, newAudioVolume, originalAudioVolume, audioDurationBehavior, isInitialized, onProgress])

  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort()
    setStep('configure')
    onProgress({ phase: 'cancelled', progress: 0, currentOperation: 'Cancelled', elapsedMs: 0 })
  }, [onProgress])

  const handleRetry = useCallback(() => {
    setError(null)
    setStep('configure')
  }, [])

  const handleBackToVideo = useCallback(() => {
    setAudioFile(null)
    setAudioMetadata(null)
    setStep('select-video')
  }, [])

  const handleBackToAudio = useCallback(() => {
    setStep('select-audio')
  }, [])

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

  const getMismatchDescription = () => {
    if (!durationMismatch) return null
    const videoDur = videoMetadata?.duration || 0
    const audioDur = audioMetadata?.duration || 0
    switch (durationMismatch) {
      case 'shorter':
        return `Audio (${formatDuration(audioDur)}) is shorter than video (${formatDuration(videoDur)}).`
      case 'longer':
        return `Audio (${formatDuration(audioDur)}) is longer than video (${formatDuration(videoDur)}).`
      case 'equal':
        return `Audio and video durations match (${formatDuration(videoDur)}).`
    }
  }

  const getDurationBehaviorOptions = () => {
    const options: { value: 'trim' | 'loop' | 'keep-video'; label: string; description: string }[] = [
      { value: 'trim', label: 'Trim to video length', description: 'Audio is trimmed at the last video frame; shorter audio leaves silence' },
      { value: 'keep-video', label: 'Keep video length', description: 'Keep the full video. After short audio ends, the remaining video is silent unless original audio is mixed' },
    ]
    if (durationMismatch === 'shorter') {
      options.push({ value: 'loop', label: 'Loop audio', description: 'Audio will repeat to fill video duration' })
    }
    return options
  }

  const renderSelectVideoStep = () => (
    <div className="workflow-step select-step">
      <div className="drop-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) handleVideoSelect(file) }}>
        <Icon name="video" size={48} />
        <h3>Select Video File</h3>
        <p>Drag and drop or click to browse</p>
        <Button onClick={() => document.getElementById('add-audio-video-input')?.click()}>Choose Video</Button>
        <input id="add-audio-video-input" type="file" accept="video/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleVideoSelect(e.target.files[0])} />
      </div>
      {!isInitialized && !initError && <p className="init-status">Initializing media engine...</p>}
      {initError && <p className="error-text" role="alert">{initError}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
      {isInitialized && progress.phase === 'initializing' && <p role="status">{progress.currentOperation}</p>}
    </div>
  )

  const renderSelectAudioStep = () => (
    <div className="workflow-step select-step">
      {videoMetadata && (
        <div className="selected-video-preview">
          <Icon name="video" size={20} />
          <div>
            <strong>{videoFile?.name}</strong>
            <span>{formatDuration(videoMetadata.duration)} • {videoMetadata.videoStreams[0]?.width}×{videoMetadata.videoStreams[0]?.height}</span>
          </div>
        </div>
      )}
      <div className="drop-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) handleAudioSelect(file) }}>
        <Icon name="audio" size={48} />
        <h3>Select Audio File</h3>
        <p>Drag and drop or click to browse</p>
        <Button onClick={() => document.getElementById('add-audio-audio-input')?.click()}>Choose Audio</Button>
        <input id="add-audio-audio-input" type="file" accept="audio/*" style={{ display: 'none' }} onChange={e => e.target.files?.[0] && handleAudioSelect(e.target.files[0])} />
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      {progress.phase === 'initializing' && <p role="status">{progress.currentOperation}</p>}
      <div className="action-bar">
        <Button tone="quiet" onClick={handleBackToVideo}>← Change Video</Button>
      </div>
    </div>
  )

  const renderConfigureStep = () => (
    <div className="workflow-step configure-step">
      <div className="assets-preview">
        <div className="asset-card video-card">
          <Icon name="video" size={24} />
          <div className="asset-info">
            <strong>Video</strong>
            <span>{videoFile?.name}</span>
            <div className="asset-details">
              <span>{formatDuration(videoMetadata?.duration ?? 0)}</span>
              <span>{videoMetadata?.videoStreams[0]?.width}×{videoMetadata?.videoStreams[0]?.height}</span>
              <span>{formatCodec(videoMetadata?.videoStreams ?? [])}</span>
              {videoMetadata?.hasAudio && <span className="has-audio">Has audio</span>}
            </div>
          </div>
        </div>
        <div className="merge-arrow" aria-hidden="true">
          <Icon name="forward" size={20} />
        </div>
        <div className="asset-card audio-card">
          <Icon name="audio" size={24} />
          <div className="asset-info">
            <strong>Audio</strong>
            <span>{audioFile?.name}</span>
            <div className="asset-details">
              <span>{formatDuration(audioMetadata?.duration ?? 0)}</span>
              <span>{formatCodec(audioMetadata?.audioStreams ?? [])}</span>
              <span>{audioMetadata?.audioStreams[0]?.sampleRate ? `${audioMetadata.audioStreams[0].sampleRate / 1000}kHz` : ''}</span>
              <span>{audioMetadata?.audioStreams[0]?.channels}ch</span>
            </div>
          </div>
        </div>
      </div>

      {durationMismatch && (
        <div className={`duration-mismatch ${durationMismatch}`}>
          <Icon name="warning" size={14} />
          <span>{getMismatchDescription()}</span>
        </div>
      )}

      <div className="merge-options">
        <h4>Audio Mode</h4>

        <div className="option-group">
          <label>
            <input
              type="radio"
              name="audio-mode"
              checked={mode === 'replace'}
              onChange={() => setMode('replace')}
            />
            <span>Replace existing audio</span>
          </label>
          <label>
            <input
              type="radio"
              name="audio-mode"
              checked={mode === 'mix'}
              onChange={() => setMode('mix')}
            />
            <span>Mix with existing audio</span>
          </label>
        </div>

        {!videoMetadata?.hasAudio && mode === 'mix' && (
          <div className="notice-banner">
            <Icon name="warning" size={14} />
            <span>Video has no original audio. Mix mode will behave like replace.</span>
          </div>
        )}

        {mode === 'mix' && videoMetadata?.hasAudio && (
          <div className="volume-controls">
            <div className="volume-control">
              <label>
                <span>Original Audio Volume</span>
                <output>{Math.round(originalAudioVolume * 100)}%</output>
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={originalAudioVolume}
                onChange={e => setOriginalAudioVolume(parseFloat(e.target.value))}
              />
            </div>
            <div className="volume-control">
              <label>
                <span>New Audio Volume</span>
                <output>{Math.round(newAudioVolume * 100)}%</output>
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={newAudioVolume}
                onChange={e => setNewAudioVolume(parseFloat(e.target.value))}
              />
            </div>
          </div>
        )}

        {mode === 'replace' && (
          <div className="volume-control">
            <label>
              <span>Audio Volume</span>
              <output>{Math.round(newAudioVolume * 100)}%</output>
            </label>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={newAudioVolume}
              onChange={e => setNewAudioVolume(parseFloat(e.target.value))}
            />
          </div>
        )}

        <div className="duration-behavior">
          <label>
            <span>When durations differ</span>
            <select value={audioDurationBehavior} onChange={e => setAudioDurationBehavior(e.target.value as 'trim' | 'loop' | 'keep-video')}>
              {getDurationBehaviorOptions().map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <p className="duration-behavior-description">{getDurationBehaviorOptions().find(o => o.value === audioDurationBehavior)?.description}</p>
          </label>
        </div>

        <div className="filename-input">
          <label htmlFor="add-audio-output-filename">Output Filename</label>
          <input
            id="add-audio-output-filename"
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
        <Button tone="quiet" onClick={handleBackToAudio}>← Back</Button>
        <Button tone="primary" onClick={handleAddAudio} disabled={!isInitialized}>Add Audio to Video</Button>
      </div>
    </div>
  )

  const renderProcessingStep = () => (
    <div className="workflow-step processing-step">
      <div className="processing-header">
        <h3>{mode === 'replace' ? 'Replacing Audio' : 'Mixing Audio'}</h3>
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
      <h3>Operation Complete</h3>
      <p>{resultFile?.name} ({formatBytes(resultFile!.size)})</p>
      <div className="action-bar">
        <Button tone="quiet" onClick={() => { setVideoFile(null); setAudioFile(null); setVideoMetadata(null); setAudioMetadata(null); setResultFile(null); setStep('select-video') }}>Process Another</Button>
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
        <Button tone="secondary" onClick={handleBackToAudio}>← Back</Button>
      </div>
    </div>
  )

  return (
    <Panel className="quick-tool-panel add-audio-workflow" aria-label="Add Audio to Video">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Quick Tool</span>
          <strong>Add Audio to Video</strong>
        </div>
        <div className="heading-actions">
          {onMinimize && <IconButton icon="chevron" label="Minimize" onClick={onMinimize} />}
          <IconButton icon="close" label="Close" onClick={onClose} />
        </div>
      </div>
      <div className="workflow-content">
        {step === 'select-video' && renderSelectVideoStep()}
        {step === 'select-audio' && renderSelectAudioStep()}
        {step === 'configure' && renderConfigureStep()}
        {step === 'processing' && renderProcessingStep()}
        {step === 'complete' && renderCompleteStep()}
        {step === 'error' && renderErrorStep()}
      </div>
    </Panel>
  )
}