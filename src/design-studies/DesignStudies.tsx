import { useEffect, useRef, useState } from 'react'

type Direction = 'editorial' | 'console' | 'storyboard'
type Tool = 'Select' | 'Blade' | 'Trim'

const directions: { id: Direction; name: string; note: string }[] = [
  { id: 'editorial', name: 'Cutroom Editorial', note: 'Cinematic focus · asymmetric stage' },
  { id: 'console', name: 'Precision Console', note: 'Technical density · fixed workstation' },
  { id: 'storyboard', name: 'Adaptive Storyboard', note: 'Media-led flow · task lenses' },
]

const clips = [
  { id: 'a', label: 'Harbour dawn', time: 8, length: 20, hue: 'sun' },
  { id: 'b', label: 'Walkway', time: 31, length: 15, hue: 'blue' },
  { id: 'c', label: 'Arrival', time: 48, length: 18, hue: 'red' },
]

function Icon({ children }: { children: string }) { return <span className="icon" aria-hidden="true">{children}</span> }

function Transport({ processing, setProcessing }: { processing: boolean; setProcessing: (next: boolean) => void }) {
  return <div className="transport"><button aria-label="Previous frame"><Icon>‹|</Icon></button><button className="play" aria-label="Play"><Icon>▶</Icon></button><button aria-label="Next frame"><Icon>|›</Icon></button><span className="timecode">00:00:34:12</span><button className={`job-toggle ${processing ? 'is-running' : ''}`} onClick={() => setProcessing(!processing)}>{processing ? 'Proxy · 68%' : 'Create proxy'}</button></div>
}

function Viewer({ direction }: { direction: Direction }) {
  return <section className="viewer"><div className={`frame frame-${direction}`}><div className="safe-frame" /><div className="viewer-title">SEQUENCE 01 <span>REC.709</span></div><div className="shot shot-one" /><div className="shot shot-two" /><div className="viewer-caption">Harbour / 04</div><div className="viewer-hover">⌁  Hover tools · trim · compare</div></div></section>
}

function MediaBrowser({ open, direction }: { open: boolean; direction: Direction }) {
  if (!open) return null
  return <aside className="media-browser"><header><span>{direction === 'storyboard' ? 'ASSET MAP' : 'MEDIA / RUSHES'}</span><button aria-label="More media options">···</button></header><div className="media-grid">{clips.map((clip, i) => <button className={`media-card ${clip.hue}`} key={clip.id}><div className="thumb"><span>{i === 0 ? '00:21' : i === 1 ? '00:15' : '00:18'}</span></div><strong>{clip.label}</strong><small>CAM A · 4K</small></button>)}<button className="media-card missing"><div className="thumb">!</div><strong>Interview_02</strong><small>Media offline</small></button></div><div className="drop-state">Drop media here <span>Local files stay local</span></div></aside>
}

function Inspector({ open, width, direction }: { open: boolean; width: number; direction: Direction }) {
  if (!open) return null
  return <aside className="inspector" style={{ width }}><header><span>{direction === 'storyboard' ? 'CONTEXT TRAY' : 'INSPECTOR'}</span><button aria-label="Inspector options">···</button></header><div className="selected-summary"><span className="mini-thumb red" /><div><strong>Arrival</strong><small>V1 · 00:00:48:00</small></div></div><section className="property"><label>Transform <span>⌄</span></label><div><small>Position</small><b>960.0 × 540.0</b></div><div><small>Scale</small><b>100.0%</b></div></section><section className="property"><label>Audio <span>⌄</span></label><div><small>Level</small><b>−2.4 dB</b></div></section><div className="error-state"><b>!</b><span><strong>1 file needs attention</strong><small>Interview_02 is unavailable</small></span></div></aside>
}

function Timeline({ selected, setSelected, zoom, setZoom, tool, setTool, playhead, setPlayhead }: { selected: string; setSelected: (id: string) => void; zoom: number; setZoom: (n: number) => void; tool: Tool; setTool: (tool: Tool) => void; playhead: number; setPlayhead: (n: number) => void }) {
  const [dragging, setDragging] = useState<string | null>(null)
  const rail = useRef<HTMLDivElement>(null)
  const scrub = (event: React.PointerEvent<HTMLDivElement>) => { const r = event.currentTarget.getBoundingClientRect(); setPlayhead(Math.max(3, Math.min(97, ((event.clientX - r.left) / r.width) * 100))) }
  useEffect(() => { const up = () => setDragging(null); window.addEventListener('pointerup', up); return () => window.removeEventListener('pointerup', up) }, [])
  return <section className="timeline"><header className="timeline-header"><div className="tool-group">{(['Select', 'Blade', 'Trim'] as Tool[]).map(t => <button key={t} onClick={() => setTool(t)} className={tool === t ? 'active' : ''}>{t === 'Select' ? '↖' : t === 'Blade' ? '✂' : '↔'}<span>{t}</span></button>)}</div><div className="zoom"><button onClick={() => setZoom(Math.max(0.75, zoom - .25))}>−</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom(Math.min(1.75, zoom + .25))}>+</button></div></header><div className="ruler" onPointerDown={scrub}><span>00:00</span><span>00:15</span><span>00:30</span><span>00:45</span><span>01:00</span></div><div className="track-area" ref={rail}><div className="track-label"><b>V1</b><small>Picture</small></div><div className="track video-track">{clips.map((clip, i) => <button key={clip.id} onClick={() => setSelected(clip.id)} onPointerDown={(event) => { event.stopPropagation(); setSelected(clip.id); setDragging(clip.id) }} className={`clip ${clip.hue} ${selected === clip.id ? 'selected' : ''} ${dragging === clip.id ? 'dragging' : ''}`} style={{ left: `${clip.time * zoom}%`, width: `${clip.length * zoom}%` }}><i /><span>{clip.label}</span><em>{dragging === clip.id ? 'Snap · 00:00:48' : i === 2 ? 'Selected · drag preview' : 'Hover to trim'}</em></button>)}<div className="drop-guide">Insert / ripple</div></div><div className="track-label"><b>A1</b><small>Dialogue</small></div><div className="track audio-track"><div className="audio-clip" style={{ width: `${78 * zoom}%` }}><span>Harbour ambience</span><div className="wave">∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿∿</div></div></div><div className="playhead" style={{ left: `${playhead}%` }}><i /></div></div></section>
}

function Study({ direction }: { direction: Direction }) {
  const [selected, setSelected] = useState('c')
  const [browser, setBrowser] = useState(true)
  const [inspector, setInspector] = useState(true)
  const [inspectorWidth, setInspectorWidth] = useState(250)
  const [zoom, setZoom] = useState(1)
  const [tool, setTool] = useState<Tool>('Select')
  const [processing, setProcessing] = useState(true)
  const [playhead, setPlayhead] = useState(56)
  const directionInfo = directions.find(item => item.id === direction)!
  const resize = (event: React.PointerEvent) => { event.preventDefault(); const start = event.clientX; const initial = inspectorWidth; const move = (e: PointerEvent) => setInspectorWidth(Math.max(210, Math.min(360, initial + start - e.clientX))); const end = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end) }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', end) }
  return <main className={`study study-${direction}`}><div className="study-topbar"><div className="brand">VID<span>EDIT</span> <small>DESIGN STUDY</small></div><div className="project-name"><b>COASTAL ARRIVALS</b><span>Sequence 01 · 00:01:18</span></div><div className="workspace-actions"><button onClick={() => setBrowser(!browser)}>{browser ? 'Hide' : 'Show'} media</button><button onClick={() => setInspector(!inspector)}>{inspector ? 'Close' : 'Open'} inspector</button><button className="export">Export</button></div></div><div className="study-label"><span>{directionInfo.name}</span><small>{directionInfo.note}</small></div><div className="workspace"><MediaBrowser open={browser} direction={direction} /><div className="center"><Viewer direction={direction} /><Transport processing={processing} setProcessing={setProcessing} /><Timeline selected={selected} setSelected={setSelected} zoom={zoom} setZoom={setZoom} tool={tool} setTool={setTool} playhead={playhead} setPlayhead={setPlayhead} /></div>{inspector && <><div className="resize-handle" onPointerDown={resize} /><Inspector open={inspector} width={inspectorWidth} direction={direction} /></>}</div><div className="prototype-note"><span>PROTOTYPE</span> Select clips, scrub ruler, drag clips, resize inspector, change zoom, toggle panels and processing. Sample data only.</div></main>
}

export function DesignStudies() {
  const [direction, setDirection] = useState<Direction>('editorial')
  return <div className="studies-shell"><nav className="study-nav"><div><b>DESIGN STUDIES</b><span>Same fictional sequence · three interaction languages</span></div>{directions.map(item => <button key={item.id} onClick={() => setDirection(item.id)} className={direction === item.id ? 'current' : ''}><strong>{item.name}</strong><small>{item.note}</small></button>)}</nav><Study direction={direction} /></div>
}
