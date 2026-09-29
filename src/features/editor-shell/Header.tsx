import { useState, useRef } from 'react'
import { Button } from '../../shared/ui/Button'
import { Icon } from '../../shared/ui/Icon'
import { QuickToolsPanel } from '../../features/quick-tools'

interface HeaderProps {
  mediaOpen: boolean
  inspectorOpen: boolean
  onToggleMedia: () => void
  onToggleInspector: () => void
}

export function Header({ mediaOpen, inspectorOpen, onToggleMedia, onToggleInspector }: HeaderProps) {
  const [quickToolsOpen, setQuickToolsOpen] = useState(false)
  const quickToolsAnchorRef = useRef<HTMLDivElement>(null)

  return (
    <header className="app-header">
      <div className="brand" aria-label="VIDEDIT home">VID<span>EDIT</span></div>
      <div className="project-identity">
        <strong>Coastal Arrivals</strong>
        <span>Sequence 01 · local project</span>
      </div>
      <nav className="header-actions" aria-label="Workspace controls">
        <Button tone="quiet" onClick={onToggleMedia}>
          <Icon name="media" />
          {mediaOpen ? 'Hide media' : 'Show media'}
        </Button>
        <Button tone="quiet" onClick={onToggleInspector}>
          <Icon name="inspector" />
          {inspectorOpen ? 'Hide inspector' : 'Show inspector'}
        </Button>
        <div ref={quickToolsAnchorRef}>
          <Button
            tone="quiet"
            onClick={() => setQuickToolsOpen(!quickToolsOpen)}
            aria-expanded={quickToolsOpen}
            aria-haspopup="dialog"
          >
            <Icon name="more" />
            Quick Tools
          </Button>
        </div>
        <Button tone="primary">
          <Icon name="export" />
          Export
        </Button>
        <QuickToolsPanel
          isOpen={quickToolsOpen}
          onClose={() => setQuickToolsOpen(false)}
          anchorRef={quickToolsAnchorRef}
        />
      </nav>
    </header>
  )
}