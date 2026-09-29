import type { MediaAsset } from '../../entities/editor/types'
import { IconButton } from '../../shared/ui/IconButton'
import { Panel } from '../../shared/ui/Panel'
import { MediaItem } from './MediaItem'

interface MediaBrowserProps { assets: MediaAsset[]; selectedAssetId: string; onSelectAsset: (id: string) => void; onClose: () => void }
export function MediaBrowser({ assets, selectedAssetId, onSelectAsset, onClose }: MediaBrowserProps) { return <Panel className="media-browser" aria-label="Media browser"><div className="panel-heading"><div><span className="eyebrow">Media</span><strong>Project media</strong></div><IconButton icon="close" label="Close media browser" onClick={onClose} /></div><label className="media-search"><span className="sr-only">Search media</span><span aria-hidden="true">⌕</span><input placeholder="Search local media" /></label><div className="media-list">{assets.map(asset => <MediaItem key={asset.id} asset={asset} selected={asset.id === selectedAssetId} onSelect={onSelectAsset} />)}</div><div className="media-drop" role="note"><strong>Import local media</strong><span>Drop files here when import is enabled.</span></div></Panel> }
