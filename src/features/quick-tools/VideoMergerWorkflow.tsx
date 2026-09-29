import { useState, useCallback, useRef, useEffect } from 'react'
import type { MediaMetadata, VideoMergerRequest, VideoMergerResult, VideoFileInput, ProcessingProgress, ProcessingPhase } from '../../entities/media'
import type { UseCaseResult } from './use-cases'
import { createVideoMergerUseCase } from './use-cases'
import { createMediaEngine } from '../../services'
import { Button } from '../../shared/ui/Button'
import { Icon } from '../../shared/ui/Icon'
import { Panel } from '../../shared/ui/Panel'
import { IconButton } from '../../shared/ui/IconButton'

type MergerStep = 'select' | 'configure' | 'processing' | 'complete' | 'error'

interface VideoMergerWorkflowProps {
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

export function VideoMergerWorkflow({ onClose, onMinimize }: VideoMergerWorkflowProps) {
  const [step, setStep] = useState<MergerStep>('select')
  const [videoFiles, setVideoFiles] = useState<VideoFileInput[]>([])
  const [outputFilename, setOutputFilename] = useState('')
  const [outputDirectory, setOutputDirectory] = useState<FileSystemDirectoryHandle | null>(null)
  const [normalizeStrategy, setNormalizeStrategy] = useState<'none' | 'reencode' | 'scale'>('scale')
  const [progress, setProgress] = useState<ProcessingProgress>({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
  const [error, setError] = useState<string | null>(null)
  const [resultFile, setResultFile] = useState<File | null>(null)
  const [isInitialized, setIsInitialized] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)
  const useCaseRef = useRef<ReturnType<typeof createVideoMergerUseCase> | null>(null)

  useEffect(() => {
    let mounted = true
    const engine = createMediaEngine()
    const useCase = createVideoMergerUseCase(engine)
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

  const handleFileSelect = useCallback(async (files: FileList) => {
    if (!useCaseRef.current) return
    setError(null)

    for (const file of Array.from(files)) {
      onProgress({ phase: 'initializing', progress: 0, currentOperation: `Reading ${file.name}...`, elapsedMs: 0 })
      const result = await useCaseRef.current.probeVideo(file)
      if (result.success) {
        setVideoFiles(prev => [...prev, { file, metadata: result.data!.metadata }])
      } else {
        setError(result.error?.message || `Failed to read ${file.name}`)
      }
      onProgress({ phase: 'idle', progress: 0, currentOperation: '', elapsedMs: 0 })
    }

    if (videoFiles.length + files.length >= 2) {
      setStep('configure')
      updateOutputFilename()
    }
  }, [videoFiles.length, onProgress])

  const updateOutputFilename = useCallback(() => {
    if (videoFiles.length > 0) {
      const baseName = videoFiles[0].file.name.replace(/\.[^/.]+$/, '')
      setOutputFilename(`${baseName}-merged.mp4`)
    }
  }, [videoFiles])

  const handleRemoveVideo = useCallback((index: number) => {
    setVideoFiles(prev => prev.filter((_, i) => i !== index))
    if (videoFiles.length - 1 < 2) {
      setStep('select')
    }
  }, [videoFiles.length])

  const handleReorder = useCallback((fromIndex: number, toIndex: number) => {
    setVideoFiles(prev => {
      const newFiles = [...prev]
      const [removed] = newFiles.splice(fromIndex, 1)
      newFiles.splice(toIndex, 0, removed)
      return newFiles
    })
  }, [])

  const handleMerge = useCallback(async () => {
    if (videoFiles.length < 2 || !useCaseRef.current || !isInitialized) return

    // If "None/Fast" strategy is selected, check compatibility first
    if (normalizeStrategy === 'none') {
      const compatResult = await useCaseRef.current.checkCompatibility({ videoFiles })
      if (!compatResult.success) {
        setError(compatResult.error?.message || 'Compatibility check failed')
        setStep('error')
        return
      }
      if (!compatResult.data!.compatible) {
        // Auto-switch to recommended strategy
        const recommended = compatResult.data!.recommendedStrategy
        setNormalizeStrategy(recommended)
        setError(`Fast merge not compatible: ${compatResult.data!.mismatches.join('; ')}. Switched to ${recommended === 'scale' ? 'Scale & Pad' : 'Full Re-encode'}.`)
        // Continue with the recommended strategy
      }
    }

    abortControllerRef.current = new AbortController()
    setStep('processing')
    setError(null)
    onProgress({ phase: 'initializing', progress: 0, currentOperation: 'Preparing merge...', elapsedMs: 0 })

    const request: VideoMergerRequest = {
      videoFiles,
      outputFilename,
      outputDirectory: outputDirectory || undefined,
      normalizeStrategy,
    }

    const result: UseCaseResult<VideoMergerResult> = await useCaseRef.current.execute(request, onProgress, abortControllerRef.current.signal)

    if (result.success) {
      setResultFile(result.data!.outputFile)
      setStep('complete')
    } else {
      setError(result.error?.message || 'Merge failed')
      setStep('error')
    }
  }, [videoFiles, outputFilename, outputDirectory, normalizeStrategy, isInitialized, onProgress])

  const handleCancel = useCallback(() => {
    abortControllerRef.current?.abort()
    setStep('configure')
    onProgress({ phase: 'cancelled', progress: 0, currentOperation: 'Cancelled', elapsedMs: 0 })
  }, [onProgress])

  const handleRetry = useCallback(() => {
    setError(null)
    setStep('configure')
  }, [])

  const handleSelectMore = useCallback(() => {
    setStep('select')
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

  const getTotalDuration = (): number => {
    return videoFiles.reduce((sum, v) => sum + (v.metadata?.duration || 0), 0)
  }

  const getCompatibilityWarnings = (): string[] => {
    const warnings: string[] = []
    if (videoFiles.length < 2) return warnings

    const first = videoFiles[0].metadata
    if (!first) return warnings

    const firstVideo = first.videoStreams[0]
    const firstAudio = first.audioStreams[0]

    for (let i = 1; i < videoFiles.length; i++) {
      const meta = videoFiles[i].metadata
      if (!meta) continue

      const video = meta.videoStreams[0]
      const audio = meta.audioStreams[0]

      if (video && firstVideo) {
        if (video.width !== firstVideo.width || video.height !== firstVideo.height) {
          warnings.push(`Video ${i + 1}: Different resolution (${video.width}×${video.height} vs ${firstVideo.width}×${firstVideo.height})`)
        }
        if (video.frameRate !== firstVideo.frameRate) {
          warnings.push(`Video ${i + 1}: Different frame rate (${video.frameRate} vs ${firstVideo.frameRate})`)
        }
        if (video.codecName !== firstVideo.codecName) {
          warnings.push(`Video ${i + 1}: Different codec (${video.codecName} vs ${firstVideo.codecName})`)
        }
      }

      const hasAudio = !!audio
      const firstHasAudio = !!firstAudio
      if (hasAudio !== firstHasAudio) {
        warnings.push(`Video ${i + 1}: ${hasAudio ? 'Has' : 'Missing'} audio track (first video ${firstHasAudio ? 'has' : 'lacks'} audio)`)
      }
    }

    return warnings
  }

  const renderSelectStep = () => (
    <div className="workflow-step select-step">
      <div className="drop-zone" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleFileSelect(e.dataTransfer.files) }}>
        <Icon name="video" size={48} />
        <h3>Select Videos to Merge</h3>
        <p>Drag and drop or click to browse (minimum 2 videos)</p>
        <Button onClick={() => document.getElementById('video-merger-input')?.click()}>Choose Videos</Button>
        <input id="video-merger-input" type="file" accept="video/*" multiple style={{ display: 'none' }} onChange={e => e.target.files && handleFileSelect(e.target.files)} />
      </div>

      {videoFiles.length > 0 && (
        <div className="selected-files-preview">
          <h4>Selected ({videoFiles.length})</h4>
          <div className="file-list">
            {videoFiles.map((v, i) => (
              <div key={i} className="file-list-item">
                <span className="file-index">{i + 1}</span>
                <div className="file-info">
                  <strong>{v.file.name}</strong>
                  <span>{formatDuration(v.metadata?.duration ?? 0)} • {v.metadata?.videoStreams[0]?.width}×{v.metadata?.videoStreams[0]?.height}</span>
                </div>
                <Button tone="quiet" className="button-small" onClick={() => handleRemoveVideo(i)}>
                  <Icon name="close" size={14} />
                </Button>
              </div>
            ))}
          </div>
          {videoFiles.length >= 2 && (
            <div className="total-duration">
              Total estimated duration: {formatDuration(getTotalDuration())}
            </div>
          )}
        </div>
      )}

      {!isInitialized && !initError && <p className="init-status">Initializing media engine...</p>}
      {initError && <p className="error-text">{initError}</p>}
    </div>
  )

  const renderConfigureStep = () => {
    const warnings = getCompatibilityWarnings()

    return (
      <div className="workflow-step configure-step">
        <div className="assets-preview">
          <h4>Videos to Merge (in order)</h4>
          <div className="video-sequence">
            {videoFiles.map((v, i) => (
              <div key={i} className="sequence-item">
                <span className="sequence-number">{i + 1}</span>
                <div className="sequence-info">
                  <strong>{v.file.name}</strong>
                  <span>{formatDuration(v.metadata?.duration ?? 0)} • {v.metadata?.videoStreams[0]?.width}×{v.metadata?.videoStreams[0]?.height} • {formatCodec(v.metadata?.videoStreams)}</span>
                  {v.metadata?.hasAudio && <span className="has-audio">Has audio</span>}
                </div>
                <div className="sequence-actions">
                  <Button tone="quiet" className="button-small" onClick={() => handleReorder(i, i - 1)} disabled={i === 0}>
                    <Icon name="back" size={14} />
                  </Button>
                  <Button tone="quiet" className="button-small" onClick={() => handleReorder(i, i + 1)} disabled={i === videoFiles.length - 1}>
                    <Icon name="forward" size={14} />
                  </Button>
                  <Button tone="quiet" className="button-small" onClick={() => handleRemoveVideo(i)}>
                    <Icon name="close" size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="total-duration">
          Total estimated duration: {formatDuration(getTotalDuration())}
        </div>

        {warnings.length > 0 && (
          <div className="compatibility-warnings">
            <Icon name="warning" size={14} />
            <div>
              <strong>Compatibility Notes:</strong>
              <ul>
                {warnings.map((w, i) => <li key={i}>{w}</li>)}
              </ul>
              <p>Select a normalization strategy below to handle differences.</p>
            </div>
          </div>
        )}

        <div className="merge-options">
          <h4>Normalization Strategy</h4>
          <div className="format-options">
            <button
              className={`format-option ${normalizeStrategy === 'none' ? 'selected' : ''}`}
              onClick={() => setNormalizeStrategy('none')}
            >
              <span className="format-label">None (Fast)</span>
              <span className="format-ext">Concatenate directly</span>
            </button>
            <button
              className={`format-option ${normalizeStrategy === 'scale' ? 'selected' : ''}`}
              onClick={() => setNormalizeStrategy('scale')}
            >
              <span className="format-label">Scale & Pad</span>
              <span className="format-ext">Match first video's resolution</span>
            </button>
            <button
              className={`format-option ${normalizeStrategy === 'reencode' ? 'selected' : ''}`}
              onClick={() => setNormalizeStrategy('reencode')}
            >
              <span className="format-label">Full Re-encode</span>
              <span className="format-ext">Maximum compatibility</span>
            </button>
          </div>

          <div className="strategy-description">
            {normalizeStrategy === 'none' && <p>Fastest, but requires all videos to have identical codec, resolution, frame rate, and audio properties. May fail if videos are incompatible.</p>}
            {normalizeStrategy === 'scale' && <p>Recommended. Scales and pads all videos to match the first video's resolution while preserving aspect ratio. Re-encodes video streams.</p>}
            {normalizeStrategy === 'reencode' && <p>Most compatible. Fully re-encodes all videos. Slower but handles any format differences.</p>}
          </div>

          <div className="filename-input">
            <label htmlFor="merger-output-filename">Output Filename</label>
            <input
              id="merger-output-filename"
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
          <Button tone="quiet" onClick={handleSelectMore}>← Add More Videos</Button>
          <Button tone="primary" onClick={handleMerge} disabled={!isInitialized || videoFiles.length < 2}>Merge Videos</Button>
        </div>
      </div>
    )
  }

  const renderProcessingStep = () => (
    <div className="workflow-step processing-step">
      <div className="processing-header">
        <h3>Merging Videos</h3>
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
      <h3>Merge Complete</h3>
      <p>{resultFile?.name} ({formatBytes(resultFile!.size)})</p>
      <div className="action-bar">
        <Button tone="quiet" onClick={() => { setVideoFiles([]); setResultFile(null); setStep('select') }}>Merge Another</Button>
        <Button tone="primary" onClick={handleDownload}>Download</Button>
      </div>
    </div>
  )

  const renderErrorStep = () => (
    <div className="workflow-step error-step">
      <Icon name="warning" size={48} />
      <h3>Merge Failed</h3>
      <p className="error-text">{error}</p>
      <div className="action-bar">
        <Button tone="quiet" onClick={handleRetry}>Try Again</Button>
        <Button tone="secondary" onClick={handleSelectMore}>← Back</Button>
      </div>
    </div>
  )

  return (
    <Panel className="quick-tool-panel video-merger-workflow" aria-label="Video Merger">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">Quick Tool</span>
          <strong>Video Merger</strong>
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