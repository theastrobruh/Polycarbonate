export type CaseFinish = 'clear' | 'smoked' | 'frosted' | 'amber' | 'cobalt';

export type TrayFinish = 'charcoal' | 'clear' | 'cream' | 'teal';

export type DiscFinish = 'silver' | 'gold' | 'obsidian' | 'prism';

export type CdDiscType =
  | 'standard'
  | 'cdr'
  | 'mini'
  | 'vinyl'
  | 'gold'
  | 'picture'
  | 'psx'
  | 'dvd'
  | 'bluray';

export type CaseFormat = 'jewel' | 'slim' | 'dvd' | 'bluray';

export type StudioEnvironment = 'black' | 'white' | 'chroma' | 'transparent';

export type CameraPreset = 'hero' | 'front' | 'open' | 'back' | 'spine' | 'disc';

export interface AlbumTrack {
  number: number;
  title: string;
  duration: string;
  seconds: number;
  streamUrl?: string | null;
}

export interface AlbumPreset {
  id: string;
  title: string;
  artist: string;
  year: string;
  label: string;
  catalogNo: string;
  genre: string;
  upc: string;
  accentColor: string;
  secondaryColor: string;
  bgStart: string;
  bgEnd: string;
  textColor: string;
  artworkStyle: 'prismatic' | 'architectural' | 'nocturne' | 'analog';
  discType: CdDiscType;
  caseFormat: CaseFormat;
  defaultCaseFinish: CaseFinish;
  defaultTrayFinish: TrayFinish;
  defaultDiscFinish: DiscFinish;
  coverImageUrl?: string | null;
  discImageUrl?: string | null;
  backImageUrl?: string | null;
  insideImageUrl?: string | null;
  discImageOffsetX?: number;
  discImageOffsetY?: number;
  discImageScale?: number;
  audioFileUrl?: string | null;
  audioFileName?: string | null;
  isCustom?: boolean;
  isPublicDomain?: boolean;
  licenseLabel?: string;
  archiveId?: string;
  sourceUrl?: string;
  linerNote: string;
  credits: string;
  bpm: number;
  synthScale: number[];
  tracks: AlbumTrack[];
}

export interface CustomArtworkState {
  title: string;
  artist: string;
  year: string;
  label: string;
  coverImageUrl: string | null;
  discImageUrl?: string | null;
  backImageUrl?: string | null;
  insideImageUrl?: string | null;
  audioFileUrl: string | null;
  audioFileName: string | null;
}

export interface CaseInteractionState {
  lidOpen: boolean;
  discEjected: boolean;
  discFlipped: boolean;
  discOnly: boolean;
  bookletOpen: boolean;
  isPlaying: boolean;
  spinSpeed: number;
  currentTrackIndex: number;
  trackProgress: number;
  caseFinish: CaseFinish;
  trayFinish: TrayFinish;
  discFinish: DiscFinish;
  discType: CdDiscType;
  caseFormat: CaseFormat;
  environment: StudioEnvironment;
  cameraPreset: CameraPreset;
  soundFxEnabled: boolean;
}
