import type { MediaAsset } from '../../entities/editor/types'
import { Icon } from '../../shared/ui/Icon'

interface MediaItemProps { asset: MediaAsset; selected: boolean; onSelect: (id: string) => void }
export function MediaItem({ asset, selected, onSelect }: MediaItemProps) { return <button className={`media-item media-item--${asset.color} ${selected ? 'is-selected' : ''} ${asset.status === 'offline' ? 'is-offline' : ''}`} onClick={() => onSelect(asset.id)} aria-pressed={selected}><span className="media-item__thumbnail"><span className="media-item__duration">{asset.durationLabel}</span>{asset.status === 'offline' && <span className="media-item__offline"><Icon name="warning" size={14} /> Offline</span>}</span><span className="media-item__body"><strong>{asset.name}</strong><small><Icon name={asset.kind === 'video' ? 'video' : asset.kind === 'audio' ? 'audio' : 'media'} size={12} />{asset.metadata}</small></span></button> }
