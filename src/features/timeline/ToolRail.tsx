import type { TimelineTool } from '../../entities/editor/types'
import { IconButton } from '../../shared/ui/IconButton'
import { Tooltip } from '../../shared/ui/Tooltip'

const tools: { id: TimelineTool; label: string; icon: 'select' | 'blade' | 'trim' }[] = [{ id: 'select', label: 'Select (V)', icon: 'select' }, { id: 'blade', label: 'Blade (B)', icon: 'blade' }, { id: 'trim', label: 'Trim (T)', icon: 'trim' }]
export function ToolRail({ activeTool, onSelectTool }: { activeTool: TimelineTool; onSelectTool: (tool: TimelineTool) => void }) { return <div className="tool-rail" aria-label="Timeline tools">{tools.map(tool => <Tooltip label={tool.label} key={tool.id}><IconButton icon={tool.icon} label={tool.label} active={activeTool === tool.id} onClick={() => onSelectTool(tool.id)} /></Tooltip>)}</div> }
