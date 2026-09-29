export type MediaKind = 'video' | 'audio' | 'image'
export type TimelineTool = 'select' | 'blade' | 'trim'

export interface MediaAsset {
  id: string
  name: string
  kind: MediaKind
  durationLabel: string
  metadata: string
  color: 'gold' | 'blue' | 'terracotta' | 'sage'
  status?: 'ready' | 'processing' | 'offline'
}

export interface TimelineClip {
  id: string
  assetId: string
  label: string
  startPercent: number
  widthPercent: number
  color: MediaAsset['color']
}

export interface TimelineTrack {
  id: string
  label: string
  kind: 'video' | 'audio'
  clips: TimelineClip[]
}

export interface DevelopmentProjectFixture {
  name: string
  sequenceName: string
  timecode: string
  assets: MediaAsset[]
  tracks: TimelineTrack[]
}
