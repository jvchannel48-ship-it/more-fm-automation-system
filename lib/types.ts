export interface Track {
  uid: string
  title?: string
  artist?: string
  src: string
  startAt: number
  duration: number
  fadeIn: number
  fadeOut: number
  liveStream?: boolean
}

export interface StationSettings {
  broadcastEnabled: boolean
  remixMode: boolean
  fullBass: boolean
  staticSoundEnabled?: boolean
  staticSoundWatts?: 1000 | 5000 | 10000 | 50000 | 100000
  autoPost?: boolean
  whatsNew?: string
  screenBannerEnabled?: boolean
  screenBanners?: string[]
  customArtists?: {name:string;genre:string;language:'english'|'tagalog'}[]
  cloudflareVerification?: boolean
  autoAddArtistNames?: boolean
  djYuanHongMode?: boolean
  dreamtrackJingleEnabled?: boolean
  calabangaJingleEnabled?: boolean
  midiokeVersion?: string
  midiokeApkUrl?: string
  midiokeWebsiteUrl?: string
  midiokeRemoteUrl?: string
}

export interface NowResponse {
  serverTime: number
  offAir: boolean
  nextOnAir: number | null
  tracks: Track[]
  staticSoundEnabled?: boolean
  staticSoundWatts?: 1000 | 5000 | 10000 | 50000 | 100000
}

export interface AdminStatus extends StationSettings {
  songsThisWeek: number
  artistsThisHour: number
  queued: number
}
