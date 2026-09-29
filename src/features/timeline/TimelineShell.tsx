import type { TimelineClip, TimelineTool, TimelineTrack as TimelineTrackModel } from '../../entities/editor/types'
import { coastalArrivalsFixture } from '../editor-fixtures/coastal-arrivals'
import { ToolRail } from './ToolRail'
import { TimelineRuler } from './TimelineRuler'
import { TimelineTrack } from './TimelineTrack'

interface TimelineShellProps { activeTool: TimelineTool; onSelectTool: (tool: TimelineTool) => void; selectedClipId: string; onSelectClip: (clip: TimelineClip) => void; zoom: number; onZoom: (zoom: number) => void }
export function TimelineShell({ activeTool, onSelectTool, selectedClipId, onSelectClip, zoom, onZoom }: TimelineShellProps) { return <section className="timeline-shell" aria-label="Timeline"><header className="timeline-toolbar"><ToolRail activeTool={activeTool} onSelectTool={onSelectTool} /><div><span className="eyebrow">Timeline</span><strong>Assembly</strong></div><TimelineRuler zoom={zoom} onZoom={onZoom} /></header><div className="timeline-body">{coastalArrivalsFixture.tracks.map((track: TimelineTrackModel) => <TimelineTrack key={track.id} track={track} selectedClipId={selectedClipId} onSelectClip={onSelectClip} zoom={zoom} />)}<div className="playhead" style={{ left: '56%' }} aria-hidden="true"><i /></div></div></section> }
