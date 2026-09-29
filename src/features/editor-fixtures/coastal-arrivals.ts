import type { DevelopmentProjectFixture } from '../../entities/editor/types'

/** Development-only visual fixture. It is not a persisted project model or media pipeline. */
export const coastalArrivalsFixture: DevelopmentProjectFixture = {
  name: 'Coastal Arrivals',
  sequenceName: 'Sequence 01',
  timecode: '00:00:34:12',
  assets: [
    { id: 'harbour', name: 'Harbour dawn', kind: 'video', durationLabel: '00:21', metadata: 'CAM A · 4K', color: 'gold', status: 'ready' },
    { id: 'walkway', name: 'Walkway', kind: 'video', durationLabel: '00:15', metadata: 'CAM A · 4K', color: 'blue', status: 'ready' },
    { id: 'arrival', name: 'Arrival', kind: 'video', durationLabel: '00:18', metadata: 'CAM B · 4K', color: 'terracotta', status: 'ready' },
    { id: 'interview', name: 'Interview_02', kind: 'video', durationLabel: '00:42', metadata: 'CAM C · 4K', color: 'sage', status: 'offline' },
  ],
  tracks: [
    { id: 'v1', label: 'V1', kind: 'video', clips: [
      { id: 'clip-harbour', assetId: 'harbour', label: 'Harbour dawn', startPercent: 7, widthPercent: 25, color: 'gold' },
      { id: 'clip-walkway', assetId: 'walkway', label: 'Walkway', startPercent: 33, widthPercent: 19, color: 'blue' },
      { id: 'clip-arrival', assetId: 'arrival', label: 'Arrival', startPercent: 53, widthPercent: 24, color: 'terracotta' },
    ] },
    { id: 'a1', label: 'A1', kind: 'audio', clips: [
      { id: 'clip-ambience', assetId: 'harbour', label: 'Harbour ambience', startPercent: 7, widthPercent: 70, color: 'sage' },
    ] },
  ],
}
