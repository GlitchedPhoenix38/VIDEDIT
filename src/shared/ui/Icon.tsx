type IconName = 'media' | 'inspector' | 'export' | 'play' | 'back' | 'forward' | 'select' | 'blade' | 'trim' | 'search' | 'more' | 'close' | 'chevron' | 'video' | 'audio' | 'warning' | 'job'

const paths: Record<IconName, string> = {
  media: 'M3 5h18M3 12h18M3 19h18', inspector: 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h4', export: 'M12 3v11m0-11 4 4m-4-4-4 4M5 14v5h14v-5', play: 'M8 5v14l11-7z', back: 'M7 6v12m3-6 7-5v10z', forward: 'M17 6v12m-3-6-7-5v10z', select: 'M5 3l13 9-6 1 3 7-3 1-3-7-4 4z', blade: 'm5 5 14 14M19 5 5 19M4 12h16', trim: 'M7 5v14M17 5v14M10 8h4v8h-4z', search: 'm20 20-4-4m2-5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z', more: 'M6 12h.01M12 12h.01M18 12h.01', close: 'm6 6 12 12M18 6 6 18', chevron: 'm8 10 4 4 4-4', video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3', audio: 'M9 18V5l9-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm9-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z', warning: 'M12 4 3 20h18L12 4Zm0 5v5m0 3h.01', job: 'M12 3v4m0 10v4M3 12h4m10 0h4M5.6 5.6l2.8 2.8m7.2 7.2 2.8 2.8m0-12.8-2.8 2.8m-7.2 7.2-2.8 2.8'
}

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}
