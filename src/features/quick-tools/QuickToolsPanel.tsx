import { useState, useRef, useEffect } from 'react'
import { Icon } from '../../shared/ui/Icon'
import { Panel } from '../../shared/ui/Panel'
import { IconButton } from '../../shared/ui/IconButton'
import { VideoToAudioWorkflow } from './VideoToAudioWorkflow'
import { VideoMergerWorkflow } from './VideoMergerWorkflow'
import { MuteVideoWorkflow } from './MuteVideoWorkflow'
import { AddAudioToVideoWorkflow } from './AddAudioToVideoWorkflow'
import { WorkflowSessionProvider } from './WorkflowSession'

type QuickToolType = 'video-to-audio' | 'video-merger' | 'mute-video' | 'add-audio' | 'video-clipper' | 'video-converter' | 'audio-converter' | 'audio-cutter' | 'video-compressor' | 'video-resizer' | 'extract-frames'

interface QuickTool {
  id: QuickToolType
  label: string
  description: string
  icon: string
  implemented: boolean
  comingSoon?: boolean
}

const QUICK_TOOLS: QuickTool[] = [
  { id: 'video-to-audio', label: 'Video → Audio', description: 'Extract audio from video', icon: 'video', implemented: true },
  { id: 'video-merger', label: 'Video Merger', description: 'Combine multiple videos', icon: 'video', implemented: true },
  { id: 'mute-video', label: 'Mute Video', description: 'Remove audio from video', icon: 'audio', implemented: true },
  { id: 'add-audio', label: 'Add Audio to Video', description: 'Add or replace audio track', icon: 'audio', implemented: true },
  { id: 'video-clipper', label: 'Video Clipper', description: 'Trim and cut video', icon: 'trim', implemented: false, comingSoon: true },
  { id: 'video-converter', label: 'Video Converter', description: 'Convert video formats', icon: 'video', implemented: false, comingSoon: true },
  { id: 'audio-converter', label: 'Audio Converter', description: 'Convert audio formats', icon: 'audio', implemented: false, comingSoon: true },
  { id: 'audio-cutter', label: 'Audio Cutter', description: 'Trim audio files', icon: 'trim', implemented: false, comingSoon: true },
  { id: 'video-compressor', label: 'Video Compressor', description: 'Reduce video file size', icon: 'video', implemented: false, comingSoon: true },
  { id: 'video-resizer', label: 'Video Resizer', description: 'Change video resolution', icon: 'video', implemented: false, comingSoon: true },
  { id: 'extract-frames', label: 'Extract Frames', description: 'Export video frames as images', icon: 'video', implemented: false, comingSoon: true },
]

interface QuickToolsPanelProps {
  isOpen: boolean
  onClose: () => void
  anchorRef: React.RefObject<HTMLDivElement | null>
}

export function QuickToolsPanel({ isOpen, onClose, anchorRef }: QuickToolsPanelProps) {
  const [activeWorkflow, setActiveWorkflow] = useState<QuickToolType | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node) &&
          anchorRef.current && !anchorRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, anchorRef, onClose])

  const handleToolClick = (tool: QuickTool) => {
    if (!tool.implemented) return
    setActiveWorkflow(tool.id)
  }

  const handleWorkflowClose = () => {
    setActiveWorkflow(null)
  }

  const handleWorkflowMinimize = () => {
    setActiveWorkflow(null)
  }

  if (!isOpen) return null

  const renderActiveWorkflow = () => {
    if (activeWorkflow === 'video-to-audio') {
      return (
        <WorkflowSessionProvider>
          <VideoToAudioWorkflow
            onClose={handleWorkflowClose}
            onMinimize={handleWorkflowMinimize}
          />
        </WorkflowSessionProvider>
      )
    }

    if (activeWorkflow === 'video-merger') {
      return (
        <WorkflowSessionProvider>
          <VideoMergerWorkflow
            onClose={handleWorkflowClose}
            onMinimize={handleWorkflowMinimize}
          />
        </WorkflowSessionProvider>
      )
    }

    if (activeWorkflow === 'mute-video') {
      return (
        <WorkflowSessionProvider>
          <MuteVideoWorkflow
            onClose={handleWorkflowClose}
            onMinimize={handleWorkflowMinimize}
          />
        </WorkflowSessionProvider>
      )
    }

    if (activeWorkflow === 'add-audio') {
      return (
        <WorkflowSessionProvider>
          <AddAudioToVideoWorkflow
            onClose={handleWorkflowClose}
            onMinimize={handleWorkflowMinimize}
          />
        </WorkflowSessionProvider>
      )
    }

    return null
  }

  if (!isOpen) return null

  return (
    <div className="quick-tools-panel-overlay" onClick={onClose}>
      <div ref={panelRef}>
        <Panel
          className="quick-tools-panel"
          role="dialog"
          aria-label="Quick Tools"
          onClick={e => e.stopPropagation()}
        >
          <div className="panel-heading">
            <div>
              <span className="eyebrow">Quick Tools</span>
              <strong>Common Media Tasks</strong>
            </div>
            <IconButton icon="close" label="Close Quick Tools" onClick={onClose} />
          </div>
          {activeWorkflow ? (
            renderActiveWorkflow()
          ) : (
            <div className="quick-tools-grid">
              {QUICK_TOOLS.map(tool => (
                <button
                  key={tool.id}
                  className={`quick-tool-card ${tool.implemented ? '' : 'disabled'} ${tool.comingSoon ? 'coming-soon' : ''}`}
                  onClick={() => handleToolClick(tool)}
                  disabled={!tool.implemented}
                  aria-disabled={!tool.implemented}
                >
                  <Icon name={tool.icon as any} size={24} />
                  <div className="tool-info">
                    <strong>{tool.label}</strong>
                    <span>{tool.description}</span>
                  </div>
                  {!tool.implemented && tool.comingSoon && (
                    <span className="coming-soon-badge">Soon</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}