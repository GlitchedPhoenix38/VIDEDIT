import { useState } from 'react'
import type { TimelineClip, TimelineTool } from '../entities/editor/types'
import { coastalArrivalsFixture } from '../features/editor-fixtures/coastal-arrivals'
import { Header } from '../features/editor-shell/Header'
import { Inspector } from '../features/inspector/Inspector'
import { MediaBrowser } from '../features/media-browser/MediaBrowser'
import { StatusBar } from '../features/status/StatusBar'
import { TimelineShell } from '../features/timeline/TimelineShell'
import { TransportControls } from '../features/viewer/TransportControls'
import { Viewer } from '../features/viewer/Viewer'
import './app-shell.css'

export function AppShell() {
  const [mediaOpen, setMediaOpen] = useState(true)
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [selectedAssetId, setSelectedAssetId] = useState('arrival')
  const [selectedClip, setSelectedClip] = useState<TimelineClip>(coastalArrivalsFixture.tracks[0].clips[2])
  const [activeTool, setActiveTool] = useState<TimelineTool>('select')
  const [zoom, setZoom] = useState(1)
  return <div className={`app-shell ${mediaOpen ? '' : 'app-shell--media-closed'} ${inspectorOpen ? '' : 'app-shell--inspector-closed'}`}><Header mediaOpen={mediaOpen} inspectorOpen={inspectorOpen} onToggleMedia={() => setMediaOpen(open => !open)} onToggleInspector={() => setInspectorOpen(open => !open)} /><div className="workspace">{mediaOpen && <MediaBrowser assets={coastalArrivalsFixture.assets} selectedAssetId={selectedAssetId} onSelectAsset={setSelectedAssetId} onClose={() => setMediaOpen(false)} />}<main className="editing-stage"><div className="viewer-stage"><Viewer /><TransportControls /></div><TimelineShell activeTool={activeTool} onSelectTool={setActiveTool} selectedClipId={selectedClip.id} onSelectClip={setSelectedClip} zoom={zoom} onZoom={setZoom} /></main>{inspectorOpen && <Inspector clip={selectedClip} onClose={() => setInspectorOpen(false)} />}</div><StatusBar /></div>
}
