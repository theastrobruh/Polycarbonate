import {
  BookOpen,
  Box,
  Camera,
  Check,
  ChevronDown,
  Disc3,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FolderOpen,
  Globe,
  Layers,
  Music,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RectangleVertical,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  PUBLIC_ARCHIVE_CLASSICS,
  PublicArchiveCategory,
  searchInternetArchivePublicCds,
} from '../data/publicArchive';
import {
  downloadAlbumAudio,
  downloadFullCdPack,
} from '../utils/cdDownloader';
import {
  downloadCoverPngTemplate,
  downloadDiscPngTemplate,
  downloadEditableSvgTemplate,
} from '../three/cdTemplateExporter';
import {
  AlbumPreset,
  AlbumTrack,
  CameraPreset,
  CaseFinish,
  CaseFormat,
  CaseInteractionState,
  CdDiscType,
  CustomArtworkState,
  DiscFinish,
  StudioEnvironment,
  TrayFinish,
} from '../types/cdCase';

export type StudioDrawerTab = 'materials' | 'editions' | 'archive' | 'create' | null;

interface SideControlsProps {
  appReady?: boolean;
  albums: AlbumPreset[];
  album: AlbumPreset;
  customArtwork: CustomArtworkState;
  state: CaseInteractionState;
  isLightUi: boolean;
  hudHidden: boolean;
  activeDrawer: StudioDrawerTab;
  onDrawerChange: (tab: StudioDrawerTab) => void;
  onToggleHud: () => void;
  onToggleLid: () => void;
  onToggleDiscEject: () => void;
  onToggleDiscFlip: () => void;
  onToggleBooklet: () => void;
  onTogglePlay: () => void;
  onSelectTrack: (index: number) => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSpinSpeedChange: (speed: number) => void;
  onCaseFinishChange: (finish: CaseFinish) => void;
  onTrayFinishChange: (finish: TrayFinish) => void;
  onDiscFinishChange: (finish: DiscFinish) => void;
  onDiscTypeChange: (discType: CdDiscType) => void;
  onCaseFormatChange: (caseFormat: CaseFormat) => void;
  onEnvironmentChange: (env: StudioEnvironment) => void;
  onCameraPreset: (preset: CameraPreset) => void;
  onSelectAlbum: (albumId: string) => void;
  onLoadPublicAlbum: (album: AlbumPreset) => void;
  onSavePublicAlbum: (album: AlbumPreset) => void;
  onOpenTribute: () => void;
  onDraftPreviewChange: (draft: AlbumPreset | null) => void;
  onCreateCustomAlbum: (newAlbum: AlbumPreset) => void;
  onDeleteCustomAlbum: (albumId: string) => void;
  onToggleSoundFx: () => void;
  onExportSnapshot: () => void;
}

const SILK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CASE_FINISHES: { id: CaseFinish; label: string; swatch: string }[] = [
  { id: 'clear', label: 'Clear', swatch: '#eef4fa' },
  { id: 'smoked', label: 'Smoked', swatch: '#3f4451' },
  { id: 'frosted', label: 'Frosted', swatch: '#dce4ee' },
  { id: 'amber', label: 'Amber', swatch: '#e59c44' },
  { id: 'cobalt', label: 'Cobalt', swatch: '#4a90e2' },
];

const TRAY_FINISHES: { id: TrayFinish; label: string; swatch: string }[] = [
  { id: 'charcoal', label: 'Charcoal', swatch: '#1e2026' },
  { id: 'clear', label: 'Crystal', swatch: '#e5ecf2' },
  { id: 'cream', label: 'Cream', swatch: '#e7e1d5' },
  { id: 'teal', label: 'Teal', swatch: '#2c8c89' },
];

const DISC_TYPES: { id: CdDiscType; label: string }[] = [
  { id: 'standard', label: 'Standard 120mm' },
  { id: 'cdr', label: 'Burnable CD-R' },
  { id: 'mini', label: 'Mini-CD 80mm' },
  { id: 'vinyl', label: 'Vinyl-Top CD' },
  { id: 'gold', label: '24K Gold Master' },
  { id: 'picture', label: 'Picture Disc' },
  { id: 'psx', label: 'PSX Game Disc' },
  { id: 'dvd', label: 'DVD Cinema' },
  { id: 'bluray', label: 'Blu-ray Disc' },
];

const DISC_FINISHES: { id: DiscFinish; label: string; swatch: string }[] = [
  { id: 'silver', label: 'Silver', swatch: '#d9dfe8' },
  { id: 'gold', label: 'Gold', swatch: '#e4be6d' },
  { id: 'obsidian', label: 'Black', swatch: '#1c1f29' },
  { id: 'prism', label: 'Prism', swatch: '#c5e4ff' },
];

const CASE_FORMATS: { id: CaseFormat; label: string }[] = [
  { id: 'jewel', label: 'Jewel Case' },
  { id: 'slim', label: 'Slimline' },
  { id: 'dvd', label: 'DVD Case' },
  { id: 'bluray', label: 'Blu-ray Case' },
];

const BACKGROUNDS: { id: StudioEnvironment; label: string; previewClass: string }[] = [
  { id: 'transparent', label: 'PNG', previewClass: 'bg-photoshop-checker border-white/35' },
  { id: 'black', label: 'Black', previewClass: 'bg-black border-white/35' },
  { id: 'white', label: 'White', previewClass: 'bg-[#eef1f5] border-zinc-400' },
  { id: 'chroma', label: 'Chroma', previewClass: 'bg-[#00b140] border-white/35' },
];

const MOBILE_CAMERAS: { id: CameraPreset; label: string; icon: typeof Box }[] = [
  { id: 'hero', label: 'Hero 3D', icon: Box },
  { id: 'front', label: 'Front Cover', icon: Square },
  { id: 'open', label: 'Inside Case', icon: BookOpen },
  { id: 'back', label: 'Back Inlay', icon: FlipHorizontal2 },
  { id: 'spine', label: 'Spine', icon: RectangleVertical },
  { id: 'disc', label: 'Disc Close-up', icon: Disc3 },
];

const ARCHIVE_CATEGORIES: { id: PublicArchiveCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'audio', label: 'Audio CD' },
  { id: 'psx', label: 'PSX' },
  { id: 'dvd', label: 'DVD' },
  { id: 'bluray', label: 'Blu-ray' },
];

const ARTWORK_TEMPLATES = [
  {
    id: 'prismatic' as const,
    label: 'Prismatic',
    accent: '#E15A3B',
    secondary: '#3A7CA5',
    bgStart: '#F6EDE4',
    bgEnd: '#D9C4B1',
  },
  {
    id: 'architectural' as const,
    label: 'Swiss Grid',
    accent: '#1E40AF',
    secondary: '#0EA5E9',
    bgStart: '#F4F6F9',
    bgEnd: '#DCE2EC',
  },
  {
    id: 'nocturne' as const,
    label: 'Nocturne',
    accent: '#F59E0B',
    secondary: '#06B6D4',
    bgStart: '#111625',
    bgEnd: '#090B12',
  },
  {
    id: 'analog' as const,
    label: 'Analog',
    accent: '#9A3412',
    secondary: '#65A30D',
    bgStart: '#EAE6DF',
    bgEnd: '#D5CEC2',
  },
];

const ACCENT_SWATCHES = [
  '#E15A3B',
  '#1E40AF',
  '#0D9488',
  '#F59E0B',
  '#9A3412',
  '#7C3AED',
  '#BE185D',
  '#18181B',
];

export function SideControls({
  albums,
  album,
  customArtwork,
  state,
  isLightUi,
  hudHidden,
  activeDrawer,
  onDrawerChange,
  onToggleHud,
  onToggleLid,
  onToggleDiscEject,
  onToggleDiscFlip,
  onToggleBooklet,
  onTogglePlay,
  onSelectTrack,
  onPrevTrack,
  onNextTrack,
  onSpinSpeedChange,
  onCaseFinishChange,
  onTrayFinishChange,
  onDiscFinishChange,
  onDiscTypeChange,
  onCaseFormatChange,
  onEnvironmentChange,
  onCameraPreset,
  onSelectAlbum,
  onLoadPublicAlbum,
  onSavePublicAlbum,
  onOpenTribute,
  onDraftPreviewChange,
  onCreateCustomAlbum,
  onDeleteCustomAlbum,
  onToggleSoundFx,
  onExportSnapshot,
  appReady = true,
}: SideControlsProps) {
  const [mobileAudioSheetOpen, setMobileAudioSheetOpen] = useState(false);

  const [collectionView, setCollectionView] = useState<'list' | 'grid' | 'large'>('list');
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1180 : false
  );
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1180 : false
  );
  const userToggledRailsRef = useRef(false);

  const [openSections, setOpenSections] = useState({
    mechanics: true,
    background: true,
    collection: true,
    tracks: true,
  });

  useEffect(() => {
    const onResize = () => {
      if (userToggledRailsRef.current) return;
      const isTabletOrSmaller = window.innerWidth < 1180;
      setLeftCollapsed(isTabletOrSmaller);
      setRightCollapsed(isTabletOrSmaller);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const toggleLeftRail = () => {
    userToggledRailsRef.current = true;
    setLeftCollapsed((v) => !v);
  };

  const toggleRightRail = () => {
    userToggledRailsRef.current = true;
    setRightCollapsed((v) => !v);
  };

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const [archiveCategory, setArchiveCategory] = useState<PublicArchiveCategory>('all');
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archiveResults, setArchiveResults] = useState<AlbumPreset[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const [archiveHasSearched, setArchiveHasSearched] = useState(false);

  const [draftTitle, setDraftTitle] = useState('Midnight Optical');
  const [draftArtist, setDraftArtist] = useState('Studio Edition');
  const [draftYear, setDraftYear] = useState('2026');
  const [draftLabel, setDraftLabel] = useState('Private Press');
  const [draftLinerNote, setDraftLinerNote] = useState(
    'Custom master pressed and packaged in Polycarbonate Studio.'
  );
  const [draftDiscType, setDraftDiscType] = useState<CdDiscType>('standard');
  const [draftCaseFormat, setDraftCaseFormat] = useState<CaseFormat>('jewel');
  const [draftCaseFinish, setDraftCaseFinish] = useState<CaseFinish>('clear');
  const [draftTrayFinish, setDraftTrayFinish] = useState<TrayFinish>('charcoal');
  const [draftTemplateIdx, setDraftTemplateIdx] = useState(0);
  const [draftAccent, setDraftAccent] = useState(ARTWORK_TEMPLATES[0].accent);
  const [draftCoverUrl, setDraftCoverUrl] = useState<string | null>(null);
  const [draftDiscUrl, setDraftDiscUrl] = useState<string | null>(null);
  const [draftAudioUrl, setDraftAudioUrl] = useState<string | null>(null);
  const [draftAudioName, setDraftAudioName] = useState<string | null>(null);
  const [draftTracks, setDraftTracks] = useState<AlbumTrack[]>([
    { number: 1, title: 'Opening Theme', duration: '03:24', seconds: 204 },
    { number: 2, title: 'Polycarbonate Reflections', duration: '04:12', seconds: 252 },
    { number: 3, title: 'Rainbow Grating', duration: '03:48', seconds: 228 },
  ]);
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackDuration, setNewTrackDuration] = useState('03:30');

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const discInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const savedAlbumIds = useMemo(() => new Set(albums.map((a) => a.id)), [albums]);

  const filteredCuratedArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return PUBLIC_ARCHIVE_CLASSICS.filter((item) => {
      if (archiveCategory === 'audio') {
        if (item.discType === 'psx' || item.discType === 'dvd' || item.discType === 'bluray') {
          return false;
        }
      } else if (archiveCategory !== 'all' && item.discType !== archiveCategory) {
        return false;
      }

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.artist.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        item.year.toLowerCase().includes(q) ||
        (item.licenseLabel ?? '').toLowerCase().includes(q)
      );
    });
  }, [archiveCategory, archiveQuery]);

  const handleArchiveSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    const q = archiveQuery.trim();
    if (!q) {
      setArchiveResults([]);
      setArchiveHasSearched(false);
      setArchiveError(null);
      return;
    }

    setArchiveLoading(true);
    setArchiveError(null);
    setArchiveHasSearched(true);
    try {
      const results = await searchInternetArchivePublicCds(q, archiveCategory);
      setArchiveResults(results);
    } catch {
      setArchiveError('Live archive unavailable right now — showing offline classics.');
      setArchiveResults([]);
    } finally {
      setArchiveLoading(false);
    }
  };

  const buildDraftAlbum = (overrides?: Partial<AlbumPreset>): AlbumPreset => {
    const tpl = ARTWORK_TEMPLATES[draftTemplateIdx] ?? ARTWORK_TEMPLATES[0];
    const cleanTitle = draftTitle.trim() || 'Untitled Mix';
    const cleanArtist = draftArtist.trim() || 'Custom Artist';
    const cleanYear = draftYear.trim() || '2026';
    const cleanLabel = draftLabel.trim() || 'Private Press';

    return {
      id: 'draft-preview',
      title: cleanTitle,
      artist: cleanArtist,
      year: cleanYear,
      label: cleanLabel,
      catalogNo: 'CST-2026',
      genre: DISC_TYPES.find((d) => d.id === draftDiscType)?.label ?? 'Custom CD',
      upc: '0 894210 55412 8',
      accentColor: draftAccent,
      secondaryColor: tpl.secondary,
      bgStart: tpl.bgStart,
      bgEnd: tpl.bgEnd,
      textColor: tpl.id === 'nocturne' ? '#F8FAFC' : '#18181B',
      artworkStyle: tpl.id,
      discType: draftDiscType,
      caseFormat: draftCaseFormat,
      defaultCaseFinish: draftCaseFinish,
      defaultTrayFinish: draftTrayFinish,
      defaultDiscFinish:
        draftDiscType === 'gold'
          ? 'gold'
          : draftDiscType === 'vinyl' || draftDiscType === 'psx'
          ? 'obsidian'
          : draftDiscType === 'cdr' || draftDiscType === 'dvd' || draftDiscType === 'bluray'
          ? 'prism'
          : 'silver',
      coverImageUrl: draftCoverUrl,
      discImageUrl: draftDiscUrl,
      audioFileUrl: draftAudioUrl,
      audioFileName: draftAudioName,
      isCustom: true,
      linerNote: draftLinerNote.trim() || `Custom edition pressed for ${cleanArtist}.`,
      credits: `${cleanLabel} · ${cleanYear}`,
      bpm: 92,
      synthScale: [60, 64, 67, 71, 74, 76, 79],
      tracks:
        draftTracks.length > 0
          ? draftTracks
          : [{ number: 1, title: 'Track 01', duration: '03:30', seconds: 210 }],
      ...overrides,
    };
  };

  useEffect(() => {
    if (activeDrawer === 'create') {
      onDraftPreviewChange(buildDraftAlbum());
    } else {
      onDraftPreviewChange(null);
    }
  }, [
    activeDrawer,
    draftTitle,
    draftArtist,
    draftYear,
    draftLabel,
    draftLinerNote,
    draftDiscType,
    draftCaseFormat,
    draftCaseFinish,
    draftTrayFinish,
    draftTemplateIdx,
    draftAccent,
    draftCoverUrl,
    draftDiscUrl,
    draftAudioUrl,
    draftAudioName,
    draftTracks,
  ]);

  const currentTrack = album.tracks[state.currentTrackIndex] ?? album.tracks[0];
  const displayTitle = customArtwork.title.trim() || album.title;
  const displayArtist = customArtwork.artist.trim() || album.artist;

  // CardGram & Astro.Studio unified obsidian studio surfaces (zero backdrop-filter over WebGL)
  const panelSurface = isLightUi
    ? 'bg-white/96 text-zinc-900 border-zinc-900/12 shadow-[0_18px_42px_rgba(15,23,42,0.12),inset_0_1px_0_rgba(255,255,255,0.95)]'
    : 'bg-[#0c0f17]/95 text-zinc-100 border-white/12 shadow-[0_22px_52px_rgba(0,0,0,0.56),inset_0_1px_0_rgba(255,255,255,0.09)]';

  const mutedText = isLightUi ? 'text-zinc-500' : 'text-zinc-400';
  const subtleBorder = isLightUi ? 'border-zinc-900/12' : 'border-white/10';

  const tactileBtnBase =
    'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';

  const activeBtn = isLightUi
    ? 'bg-zinc-900 text-white border-zinc-900 shadow-[0_4px_12px_rgba(24,24,27,0.22),inset_0_1px_0_rgba(255,255,255,0.16)]'
    : 'bg-zinc-100 text-zinc-950 border-white shadow-[0_4px_14px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.9)]';

  const inactiveBtn = isLightUi
    ? 'bg-zinc-50/70 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950 hover:border-zinc-900/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]'
    : 'bg-white/[0.03] text-zinc-300 hover:bg-sky-400/[0.08] hover:text-white hover:border-sky-300/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]';

  const primaryBtn = isLightUi
    ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800 shadow-[0_6px_18px_rgba(24,24,27,0.24),inset_0_1px_0_rgba(255,255,255,0.16)]'
    : 'bg-white text-zinc-950 border-white hover:bg-zinc-200 shadow-[0_6px_18px_rgba(0,0,0,0.36),inset_0_1px_0_rgba(255,255,255,0.95)]';

  const handleCoverUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDiscUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftDiscUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAudioUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setDraftAudioUrl(url);
    setDraftAudioName(file.name);
    e.target.value = '';
  };

  const handleAddDraftTrack = () => {
    const title = newTrackTitle.trim();
    if (!title) return;
    const dur = newTrackDuration.trim() || '03:30';
    const [m, s] = dur.split(':').map((n) => parseInt(n, 10) || 0);
    setDraftTracks((prev) => [
      ...prev,
      {
        number: prev.length + 1,
        title,
        duration: dur,
        seconds: m * 60 + s,
      },
    ]);
    setNewTrackTitle('');
  };

  const handleRemoveDraftTrack = (idx: number) => {
    setDraftTracks((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((t, i) => ({ ...t, number: i + 1 }))
    );
  };

  const handleSaveCustomCd = () => {
    const catNo = `CST-${String(Math.floor(100 + Math.random() * 899))}`;
    const newAlbum = buildDraftAlbum({
      id: `custom-${Date.now()}`,
      catalogNo: catNo,
      credits: `${draftLabel.trim() || 'Private Press'} · ${catNo} · ${draftYear.trim() || '2026'}`,
    });
    onCreateCustomAlbum(newAlbum);
    onDrawerChange('editions');
  };

  const renderDrawerBody = () => {
    if (activeDrawer === 'materials') {
      return (
        <div className="space-y-4">
          <div>
            <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>CD Type</p>
            <div className="grid grid-cols-2 gap-1.5">
              {DISC_TYPES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDiscTypeChange(item.id)}
                  className={`px-2.5 py-2 text-xs font-medium rounded-xl border text-left whitespace-nowrap truncate ${tactileBtnBase} ${
                    state.discType === item.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>Case Format</p>
            <div className="grid grid-cols-2 gap-1.5">
              {CASE_FORMATS.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => onCaseFormatChange(fmt.id)}
                  className={`px-2.5 py-2 text-xs font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                    state.caseFormat === fmt.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>Outer Shell</p>
            <div className="flex flex-wrap gap-1.5">
              {CASE_FINISHES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onCaseFinishChange(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                    state.caseFinish === item.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>Inner Tray</p>
            <div className="flex flex-wrap gap-1.5">
              {TRAY_FINISHES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTrayFinishChange(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                    state.trayFinish === item.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>Disc Reflective Layer</p>
            <div className="flex flex-wrap gap-1.5">
              {DISC_FINISHES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onDiscFinishChange(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                    state.discFinish === item.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: item.swatch }}
                  />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (activeDrawer === 'editions') {
      return (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider opacity-60">
              View
            </span>
            <div className="flex items-center gap-1">
              {(['list', 'grid', 'large'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCollectionView(mode)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                    collectionView === mode
                      ? activeBtn
                      : `${subtleBorder} border opacity-70 hover:opacity-100`
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div
            className={
              collectionView === 'grid'
                ? 'grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto studio-scroll pr-1'
                : 'space-y-2 max-h-[300px] overflow-y-auto studio-scroll pr-1'
            }
          >
            {albums.map((preset) => {
              const selected = preset.id === album.id;
              const thumb = preset.coverImageUrl ? (
                <img
                  src={preset.coverImageUrl}
                  alt={preset.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${preset.bgStart}, ${preset.bgEnd})`,
                  }}
                >
                  <Disc3 className="w-4 h-4 opacity-80" style={{ color: preset.accentColor }} />
                </div>
              );

              if (collectionView === 'grid') {
                return (
                  <div
                    key={preset.id}
                    className={`group relative rounded-xl border overflow-hidden transition-all duration-200 ${
                      selected ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectAlbum(preset.id)}
                      className="w-full text-left cursor-pointer"
                    >
                      <div className="aspect-square w-full overflow-hidden bg-black/20">
                        {thumb}
                      </div>
                      <div className="p-2">
                        <p className="text-[11px] font-semibold truncate">{preset.title}</p>
                        <p className="text-[10px] opacity-70 truncate">{preset.artist}</p>
                      </div>
                    </button>
                    {preset.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomAlbum(preset.id)}
                        title="Delete custom CD"
                        aria-label={`Delete ${preset.title}`}
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-black/50 opacity-80 md:opacity-0 md:group-hover:opacity-100 hover:bg-red-500/80 text-white transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={preset.id}
                  className={`group relative rounded-xl border transition-all duration-200 ${
                    selected ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectAlbum(preset.id)}
                    className={`w-full text-left cursor-pointer flex items-center gap-2.5 ${
                      collectionView === 'large' ? 'p-2.5' : 'p-2'
                    }`}
                  >
                    <div
                      className={`shrink-0 rounded-lg overflow-hidden ring-1 ring-white/10 ${
                        collectionView === 'large' ? 'w-14 h-14' : 'w-10 h-10'
                      }`}
                    >
                      {thumb}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <span className="text-xs font-semibold truncate">{preset.title}</span>
                        <span className="font-mono text-[10px] opacity-70 shrink-0">
                          {preset.isCustom ? 'Custom' : preset.year}
                        </span>
                      </div>
                      <p className="text-[11px] opacity-75 truncate">
                        {preset.artist} · {preset.genre}
                      </p>
                    </div>
                  </button>
                  {preset.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomAlbum(preset.id)}
                      title="Delete custom CD"
                      aria-label={`Delete ${preset.title}`}
                      className="absolute bottom-2 right-2 p-1 rounded opacity-80 md:opacity-0 md:group-hover:opacity-100 hover:bg-red-500/20 text-red-500 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onDrawerChange('archive')}
              className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-medium whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Public Library</span>
            </button>

            <button
              type="button"
              onClick={() => onDrawerChange('create')}
              className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-dashed text-xs font-semibold whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Create Custom CD</span>
            </button>
          </div>
        </div>
      );
    }

    if (activeDrawer === 'archive') {
      const renderArchiveItem = (item: AlbumPreset) => {
        const isCurrent = album.id === item.id;
        const isSaved = savedAlbumIds.has(item.id);
        return (
          <div
            key={item.id}
            className={`rounded-xl border p-2.5 transition-all duration-200 ${
              isCurrent ? activeBtn : `${subtleBorder} ${inactiveBtn}`
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/15"
                    style={{ backgroundColor: item.accentColor }}
                  />
                  <p className="text-xs font-semibold truncate">{item.title}</p>
                </div>
                <p className="text-[11px] opacity-75 truncate pl-4">
                  {item.artist} · {item.year}
                </p>
                <p className="text-[10px] font-mono opacity-65 truncate pl-4 mt-0.5">
                  {item.licenseLabel || 'Public Domain'} · {item.discType.toUpperCase()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 pl-4 pt-1">
              <button
                type="button"
                onClick={() => onLoadPublicAlbum(item)}
                className={`flex-1 py-1 px-2 text-[11px] font-medium rounded-lg border whitespace-nowrap ${tactileBtnBase} ${
                  isCurrent ? primaryBtn : `${subtleBorder} ${inactiveBtn}`
                }`}
              >
                {isCurrent ? 'Loaded in 3D' : 'Load in 3D'}
              </button>

              <button
                type="button"
                disabled={isSaved}
                onClick={() => onSavePublicAlbum(item)}
                className={`inline-flex items-center justify-center gap-1 py-1 px-2 text-[11px] font-medium rounded-lg border whitespace-nowrap ${tactileBtnBase} ${
                  isSaved
                    ? 'opacity-55 cursor-default border-transparent'
                    : `${subtleBorder} ${inactiveBtn}`
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-3 h-3 shrink-0" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3 h-3 shrink-0" />
                    <span>Save</span>
                  </>
                )}
              </button>
            </div>
          </div>
        );
      };

      return (
        <div className="space-y-3">
          <p className={`text-[11px] leading-relaxed ${mutedText}`}>
            Copyright-free &amp; public-domain classics ready to inspect, spin, or save to your shelf.
          </p>

          <form onSubmit={handleArchiveSearch} className="flex items-center gap-1.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className={`w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none ${mutedText}`}
              />
              <input
                type="search"
                value={archiveQuery}
                onChange={(e) => {
                  setArchiveQuery(e.target.value);
                  if (!e.target.value.trim()) {
                    setArchiveResults([]);
                    setArchiveHasSearched(false);
                    setArchiveError(null);
                  }
                }}
                placeholder="Search Bach, Voyager, 1927..."
                aria-label="Search public domain CD archive"
                className={`w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 ${subtleBorder}`}
              />
            </div>
            <button
              type="submit"
              disabled={archiveLoading}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl border whitespace-nowrap shrink-0 ${tactileBtnBase} ${primaryBtn}`}
            >
              {archiveLoading ? '...' : 'Search'}
            </button>
          </form>

          <div className="flex flex-wrap gap-1">
            {ARCHIVE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setArchiveCategory(cat.id)}
                className={`px-2 py-1 text-[11px] font-medium rounded-lg border whitespace-nowrap ${tactileBtnBase} ${
                  archiveCategory === cat.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {archiveError && (
            <p className={`text-[11px] text-amber-400 px-1`}>{archiveError}</p>
          )}

          <div className="max-h-[300px] overflow-y-auto studio-scroll space-y-2 pr-1">
            {archiveHasSearched && archiveResults.length > 0 && (
              <div className="space-y-1.5">
                <p className={`text-[10px] font-mono uppercase tracking-wider px-0.5 ${mutedText}`}>
                  Internet Archive Results ({archiveResults.length})
                </p>
                {archiveResults.map(renderArchiveItem)}
              </div>
            )}

            {filteredCuratedArchive.length > 0 ? (
              <div className="space-y-1.5">
                <p className={`text-[10px] font-mono uppercase tracking-wider px-0.5 ${mutedText}`}>
                  Curated Public Classics ({filteredCuratedArchive.length})
                </p>
                {filteredCuratedArchive.map(renderArchiveItem)}
              </div>
            ) : (
              !archiveLoading &&
              archiveResults.length === 0 && (
                <p className={`text-xs py-4 text-center ${mutedText}`}>
                  No matching releases in this filter. Try Search to query Archive.org.
                </p>
              )
            )}
          </div>
        </div>
      );
    }

    if (activeDrawer === 'create') {
      return (
        <div className="space-y-3">
          <label
            className={`flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border border-dashed cursor-pointer transition-colors ${subtleBorder} hover:border-cyan-400/60 hover:bg-cyan-500/5`}
          >
            <span className="text-[11px] font-semibold text-cyan-400">
              Quick Auto-Fill (Select Images + Audio)
            </span>
            <span className={`text-[10px] text-center ${mutedText}`}>
              Drop or pick cover, disc art & MP3s together — auto-detected by name
            </span>
            <input
              type="file"
              multiple
              accept="image/*,audio/*"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                if (files.length === 0) return;
                for (const file of files) {
                  const lower = file.name.toLowerCase();
                  if (file.type.startsWith('image/')) {
                    const url = URL.createObjectURL(file);
                    if (lower.includes('disk') || lower.includes('disc')) {
                      setDraftDiscUrl(url);
                    } else {
                      setDraftCoverUrl(url);
                    }
                  } else if (file.type.startsWith('audio/')) {
                    const url = URL.createObjectURL(file);
                    setDraftAudioUrl(url);
                    setDraftAudioName(file.name);
                    if (!draftTitle.trim() || draftTitle === 'Custom Optical Mix') {
                      setDraftTitle(file.name.replace(/\.[^/.]+$/, ''));
                    }
                  }
                }
              }}
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>Title</span>
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                className={`w-full px-2.5 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 ${subtleBorder}`}
              />
            </label>
            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>Artist</span>
              <input
                type="text"
                value={draftArtist}
                onChange={(e) => setDraftArtist(e.target.value)}
                className={`w-full px-2.5 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 ${subtleBorder}`}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>CD Type</span>
              <select
                value={draftDiscType}
                onChange={(e) => {
                  const nextType = e.target.value as CdDiscType;
                  setDraftDiscType(nextType);
                  if (nextType === 'dvd') {
                    setDraftCaseFormat('dvd');
                  } else if (nextType === 'bluray') {
                    setDraftCaseFormat('bluray');
                    setDraftCaseFinish('cobalt');
                  } else if (draftCaseFormat === 'dvd' || draftCaseFormat === 'bluray') {
                    setDraftCaseFormat('jewel');
                  }
                }}
                className={`w-full px-2 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              >
                {DISC_TYPES.map((dt) => (
                  <option key={dt.id} value={dt.id} className="text-zinc-900 bg-white">
                    {dt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>Case</span>
              <select
                value={draftCaseFormat}
                onChange={(e) => setDraftCaseFormat(e.target.value as CaseFormat)}
                className={`w-full px-2 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              >
                {CASE_FORMATS.map((cf) => (
                  <option key={cf.id} value={cf.id} className="text-zinc-900 bg-white">
                    {cf.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>Shell</span>
              <select
                value={draftCaseFinish}
                onChange={(e) => setDraftCaseFinish(e.target.value as CaseFinish)}
                className={`w-full px-2 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              >
                {CASE_FINISHES.map((cf) => (
                  <option key={cf.id} value={cf.id} className="text-zinc-900 bg-white">
                    {cf.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={`block text-[11px] font-medium mb-1 ${mutedText}`}>Tray</span>
              <select
                value={draftTrayFinish}
                onChange={(e) => setDraftTrayFinish(e.target.value as TrayFinish)}
                className={`w-full px-2 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              >
                {TRAY_FINISHES.map((tf) => (
                  <option key={tf.id} value={tf.id} className="text-zinc-900 bg-white">
                    {tf.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <span className={`block text-[11px] font-medium mb-1.5 ${mutedText}`}>
              Artwork Style & Accent
            </span>
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {ARTWORK_TEMPLATES.map((tpl, idx) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setDraftTemplateIdx(idx);
                    setDraftAccent(tpl.accent);
                  }}
                  className={`px-2 py-1.5 text-[11px] font-medium rounded-xl border ${tactileBtnBase} ${
                    draftTemplateIdx === idx ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                  }`}
                >
                  {tpl.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setDraftAccent(hex)}
                  title={`Accent ${hex}`}
                  className={`w-4 h-4 rounded-full border transition-transform cursor-pointer ${
                    draftAccent === hex
                      ? 'scale-125 ring-2 ring-offset-1 ring-blue-500 border-white'
                      : 'border-black/25'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className={`pt-2 border-t space-y-2 ${subtleBorder}`}>
            <span className={`block text-[11px] font-medium ${mutedText}`}>
              Download Editable Print Template
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={downloadEditableSvgTemplate}
                title="Download layered SVG template for Illustrator, Figma, or Photoshop"
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                onClick={downloadDiscPngTemplate}
                title="Download 2048px transparent Disc Label guide PNG"
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>Disc PNG</span>
              </button>
              <button
                type="button"
                onClick={downloadCoverPngTemplate}
                title="Download 2048px Front Cover guide PNG"
                className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>Cover PNG</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <input
              ref={coverInputRef}
              type="file"
              accept="image/*"
              onChange={handleCoverUpload}
              className="hidden"
            />
            <input
              ref={discInputRef}
              type="file"
              accept="image/*"
              onChange={handleDiscUpload}
              className="hidden"
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{draftCoverUrl ? 'Replace Cover' : 'Cover Art'}</span>
            </button>
            {draftCoverUrl && (
              <button
                type="button"
                onClick={() => setDraftCoverUrl(null)}
                className={`px-2 py-1.5 text-[11px] rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                ×
              </button>
            )}
            <button
              type="button"
              onClick={() => discInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
            >
              <Disc3 className="w-3.5 h-3.5" />
              <span>{draftDiscUrl ? 'Replace Disc' : 'Disc Art'}</span>
            </button>
            {draftDiscUrl && (
              <button
                type="button"
                onClick={() => setDraftDiscUrl(null)}
                className={`px-2 py-1.5 text-[11px] rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                ×
              </button>
            )}
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
            >
              <Music className="w-3.5 h-3.5" />
              <span className="truncate max-w-[110px]">{draftAudioName || 'Audio File'}</span>
            </button>
          </div>

          <div className={`pt-2 border-t space-y-1.5 ${subtleBorder}`}>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTrackTitle}
                placeholder="Add track..."
                onChange={(e) => setNewTrackTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddDraftTrack();
                  }
                }}
                className={`flex-1 min-w-0 px-2.5 py-1 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              />
              <input
                type="text"
                value={newTrackDuration}
                placeholder="03:30"
                onChange={(e) => setNewTrackDuration(e.target.value)}
                className={`w-14 px-2 py-1 text-xs font-mono tabular-nums rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              />
              <button
                type="button"
                onClick={handleAddDraftTrack}
                className={`px-2.5 py-1 text-xs font-medium rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
              >
                Add
              </button>
            </div>

            <div className="max-h-[82px] overflow-y-auto studio-scroll space-y-1 pr-1">
              {draftTracks.map((t, idx) => (
                <div
                  key={`${t.number}-${t.title}`}
                  className={`flex items-center justify-between text-[11px] px-2 py-1 rounded-lg border ${subtleBorder}`}
                >
                  <span className="truncate">
                    <span className="font-mono opacity-60 mr-1.5">
                      {String(t.number).padStart(2, '0')}
                    </span>
                    {t.title}
                  </span>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    <span className="font-mono tabular-nums opacity-65">{t.duration}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDraftTrack(idx)}
                      className="text-red-500 hover:text-red-400 cursor-pointer"
                      aria-label={`Remove ${t.title}`}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <input
              type="text"
              value={draftLinerNote}
              onChange={(e) => setDraftLinerNote(e.target.value)}
              placeholder="Booklet liner note..."
              aria-label="Booklet liner note"
              className={`w-full px-2.5 py-1 text-[11px] rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
            />

            <div className="flex items-center gap-1.5 pt-1">
              <input
                type="text"
                value={draftYear}
                onChange={(e) => setDraftYear(e.target.value)}
                placeholder="Year"
                aria-label="Release year"
                className={`w-14 px-2 py-1.5 text-xs font-mono tabular-nums rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              />
              <input
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                placeholder="Label"
                aria-label="Record label"
                className={`flex-1 min-w-0 px-2 py-1.5 text-xs rounded-xl border bg-transparent focus:outline-none ${subtleBorder}`}
              />
              <button
                type="button"
                onClick={handleSaveCustomCd}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl border whitespace-nowrap shrink-0 ${tactileBtnBase} ${primaryBtn}`}
              >
                Save CD
              </button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  if (hudHidden) {
    return (
      <motion.button
        type="button"
        onClick={onToggleHud}
        initial={{ opacity: 0, y: 12, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: SILK_EASE }}
        aria-label="Show studio controls"
        className={`fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border ${tactileBtnBase} ${panelSurface}`}
      >
        <Eye className="w-3.5 h-3.5" />
        <span>Show UI</span>
      </motion.button>
    );
  }

  return (
    <>
      {/* ========================================================================
          DESKTOP & TABLET LEFT RAIL: Slim, Collapsible & Individually Foldable
         ======================================================================== */}
      <motion.aside
        aria-label="CD Case Controls"
        initial={{ opacity: 0, x: -44 }}
        animate={{ opacity: appReady ? 1 : 0, x: appReady ? 0 : -44 }}
        transition={{ type: 'spring', stiffness: 210, damping: 24, delay: appReady ? 0.16 : 0 }}
        className="hidden md:flex fixed left-3 lg:left-4 top-1/2 -translate-y-1/2 z-20 items-start gap-2"
      >
        {leftCollapsed ? (
          <motion.div
            key="left-dock-collapsed"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
            className="flex flex-col gap-1.5 w-[44px]"
          >
            {/* Unfold Left Rail */}
            <button
              type="button"
              onClick={toggleLeftRail}
              title="Expand menus"
              aria-label="Expand menus"
              className={`w-11 h-10 flex items-center justify-center rounded-2xl border ${tactileBtnBase} ${panelSurface}`}
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>

            {/* Quick CD Mechanics */}
            <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
              <button
                type="button"
                onClick={onToggleLid}
                title={state.lidOpen ? 'Close Lid' : 'Open Lid'}
                aria-label={state.lidOpen ? 'Close Lid' : 'Open Lid'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  state.lidOpen ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <FolderOpen className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleDiscEject}
                title={state.discEjected ? 'Seat Disc' : 'Eject Disc'}
                aria-label={state.discEjected ? 'Seat Disc' : 'Eject Disc'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  state.discEjected ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <Disc3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleDiscFlip}
                title={state.discFlipped ? 'Label Side' : 'Rainbow Side'}
                aria-label={state.discFlipped ? 'Label Side' : 'Rainbow Side'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  state.discFlipped ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleBooklet}
                title={state.bookletOpen ? 'Close Booklet' : 'Flip Booklet'}
                aria-label={state.bookletOpen ? 'Close Booklet' : 'Flip Booklet'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  state.bookletOpen ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <BookOpen className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Collection, Archive, Create & Finishes */}
            <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
              <button
                type="button"
                onClick={() => onDrawerChange(activeDrawer === 'editions' ? null : 'editions')}
                title="Browse CDs"
                aria-label="Browse CDs"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  activeDrawer === 'editions' ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDrawerChange(activeDrawer === 'archive' ? null : 'archive')}
                title="Public Library"
                aria-label="Public Library"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  activeDrawer === 'archive' ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <Globe className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDrawerChange(activeDrawer === 'create' ? null : 'create')}
                title="Create New CD"
                aria-label="Create New CD"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  activeDrawer === 'create' ? activeBtn : primaryBtn
                }`}
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDrawerChange(activeDrawer === 'materials' ? null : 'materials')}
                title="CD Types & Finish"
                aria-label="CD Types & Finish"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  activeDrawer === 'materials' ? activeBtn : `border-transparent ${inactiveBtn}`
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="left-dock-expanded"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, ease: SILK_EASE }}
            className="flex flex-col gap-2 w-[164px] lg:w-[172px] max-h-[calc(100vh-110px)] overflow-y-auto studio-scroll pr-0.5"
          >
            {/* Slim Fold Bar */}
            <div
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-2xl border ${panelSurface}`}
            >
              <span className={`text-[10px] font-mono uppercase tracking-wider ${mutedText}`}>
                Controls
              </span>
              <button
                type="button"
                onClick={toggleLeftRail}
                title="Collapse menus"
                aria-label="Collapse menus"
                className={`p-1 rounded-lg ${tactileBtnBase} ${inactiveBtn}`}
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Card 1: Foldable CD Mechanics */}
            <section
              aria-label="CD Mechanics"
              className={`rounded-2xl border p-2 ${panelSurface}`}
            >
              <button
                type="button"
                onClick={() => toggleSection('mechanics')}
                aria-expanded={openSections.mechanics}
                className="w-full flex items-center justify-between px-0.5 py-0.5 text-left cursor-pointer group"
              >
                <span className={`text-[10.5px] font-medium ${mutedText}`}>CD Mechanics</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${mutedText} ${
                    openSections.mechanics ? 'rotate-0' : '-rotate-90'
                  }`}
                />
              </button>
              {openSections.mechanics && (
                <div className="space-y-1 mt-1.5">
                  <button
                    type="button"
                    onClick={onToggleLid}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      state.lidOpen ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <FolderOpen className="w-3 h-3 shrink-0" />
                    <span>{state.lidOpen ? 'Close Lid' : 'Open Lid'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleDiscEject}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      state.discEjected ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <Disc3 className="w-3 h-3 shrink-0" />
                    <span>{state.discEjected ? 'Seat Disc' : 'Eject Disc'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleDiscFlip}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      state.discFlipped ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>{state.discFlipped ? 'Label Side' : 'Rainbow Side'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleBooklet}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      state.bookletOpen ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <BookOpen className="w-3 h-3 shrink-0" />
                    <span>{state.bookletOpen ? 'Close Booklet' : 'Flip Booklet'}</span>
                  </button>
                </div>
              )}
            </section>

            {/* Card 2: Foldable Background Stage */}
            <section
              aria-label="Background"
              className={`rounded-2xl border p-2 ${panelSurface}`}
            >
              <button
                type="button"
                onClick={() => toggleSection('background')}
                aria-expanded={openSections.background}
                className="w-full flex items-center justify-between px-0.5 py-0.5 text-left cursor-pointer"
              >
                <span className={`text-[10.5px] font-medium ${mutedText}`}>Background</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${mutedText} ${
                    openSections.background ? 'rotate-0' : '-rotate-90'
                  }`}
                />
              </button>
              {openSections.background && (
                <div className="grid grid-cols-2 gap-1 mt-1.5">
                  {BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onEnvironmentChange(bg.id)}
                      className={`flex items-center gap-1 px-1.5 py-1 text-[10.5px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                        state.environment === bg.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded border shrink-0 ${bg.previewClass}`} />
                      <span>{bg.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Card 3: Foldable Collection, Public Archive & Create New CD */}
            <section
              aria-label="Collection"
              className={`rounded-2xl border p-2 ${panelSurface}`}
            >
              <button
                type="button"
                onClick={() => toggleSection('collection')}
                aria-expanded={openSections.collection}
                className="w-full flex items-center justify-between px-0.5 py-0.5 text-left cursor-pointer"
              >
                <span className={`text-[10.5px] font-medium ${mutedText}`}>Collection</span>
                <span className="flex items-center gap-1">
                  <span className={`text-[10px] font-mono tabular-nums ${mutedText}`}>
                    {albums.length}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${mutedText} ${
                      openSections.collection ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </span>
              </button>
              {openSections.collection && (
                <div className="space-y-1 mt-1.5">
                  <button
                    type="button"
                    onClick={() => onDrawerChange(activeDrawer === 'editions' ? null : 'editions')}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      activeDrawer === 'editions' ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <Layers className="w-3 h-3 shrink-0" />
                    <span>Browse CDs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDrawerChange(activeDrawer === 'archive' ? null : 'archive')}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      activeDrawer === 'archive' ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                    }`}
                  >
                    <Globe className="w-3 h-3 shrink-0" />
                    <span>Public Library</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDrawerChange(activeDrawer === 'create' ? null : 'create')}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                      activeDrawer === 'create' ? activeBtn : primaryBtn
                    }`}
                  >
                    <Plus className="w-3 h-3 shrink-0" />
                    <span>Create New CD</span>
                  </button>
                </div>
              )}
            </section>

            {/* Card 4: CD Types & Studio Finishes */}
            <section
              aria-label="CD Types and Finish"
              className={`rounded-2xl border p-1.5 ${panelSurface}`}
            >
              <button
                type="button"
                onClick={() => onDrawerChange(activeDrawer === 'materials' ? null : 'materials')}
                className={`w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${
                  activeDrawer === 'materials' ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                }`}
              >
                <SlidersHorizontal className="w-3 h-3 shrink-0" />
                <span>CD Types &amp; Finish</span>
              </button>
            </section>
          </motion.div>
        )}

        {/* Animated Left Expanded Drawer */}
        <AnimatePresence mode="wait">
          {activeDrawer && (
            <motion.div
              key={activeDrawer}
              initial={{ opacity: 0, x: -12, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: SILK_EASE }}
              className={`w-[268px] lg:w-[288px] max-h-[calc(100vh-110px)] overflow-y-auto studio-scroll rounded-2xl border p-3 ${panelSurface}`}
            >
              <div className={`flex items-center justify-between pb-2 mb-2.5 border-b ${subtleBorder}`}>
                <p className="text-xs font-semibold">
                  {activeDrawer === 'materials'
                    ? 'CD Types & Finishes'
                    : activeDrawer === 'editions'
                    ? 'CD Collection'
                    : activeDrawer === 'archive'
                    ? 'Public CD Archive'
                    : 'Create Custom CD'}
                </p>
                <button
                  type="button"
                  onClick={() => onDrawerChange(null)}
                  aria-label="Close panel"
                  className={`p-1 rounded-lg ${tactileBtnBase} ${inactiveBtn}`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderDrawerBody()}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.aside>

      {/* ========================================================================
          DESKTOP & TABLET RIGHT RAIL: Slim, Collapsible Audio Dock & Card
         ======================================================================== */}
      <motion.aside
        aria-label="Audio and Export Controls"
        initial={{ opacity: 0, x: 44 }}
        animate={{ opacity: appReady ? 1 : 0, x: appReady ? 0 : 44 }}
        transition={{ type: 'spring', stiffness: 210, damping: 24, delay: appReady ? 0.22 : 0 }}
        className="hidden md:flex fixed right-3 lg:right-4 top-1/2 -translate-y-1/2 z-20 flex-col items-end gap-2"
      >
        {rightCollapsed ? (
          <motion.div
            key="right-dock-collapsed"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
            className="flex flex-col items-center gap-1.5 w-[44px]"
          >
            <button
              type="button"
              onClick={toggleRightRail}
              title="Expand audio player"
              aria-label="Expand audio player"
              className={`w-11 h-10 flex items-center justify-center rounded-2xl border ${tactileBtnBase} ${panelSurface}`}
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>

            <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
              <button
                type="button"
                onClick={onTogglePlay}
                title={state.isPlaying ? 'Pause' : 'Play'}
                aria-label={state.isPlaying ? 'Pause' : 'Play'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
                  state.isPlaying ? activeBtn : primaryBtn
                }`}
              >
                {state.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onPrevTrack}
                title="Previous track"
                aria-label="Previous track"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                title="Next track"
                aria-label="Next track"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExportSnapshot}
                title={state.environment === 'transparent' ? 'Save Alpha PNG' : 'Save PNG'}
                aria-label={state.environment === 'transparent' ? 'Save Alpha PNG' : 'Save PNG'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
              >
                <Camera className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggleSoundFx}
                title={state.soundFxEnabled ? 'Mute foley' : 'Enable foley'}
                aria-label={state.soundFxEnabled ? 'Mute foley' : 'Enable foley'}
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
              >
                {state.soundFxEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onToggleHud}
                title="Hide UI"
                aria-label="Hide studio controls"
                className={`w-9 h-9 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
              >
                <EyeOff className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="right-dock-expanded"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, ease: SILK_EASE }}
            className="flex flex-col items-end gap-2"
          >
            <div className={`w-[180px] lg:w-[190px] rounded-2xl border p-2.5 space-y-2.5 ${panelSurface}`}>
              <div className="flex items-start justify-between gap-1.5 min-w-0">
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-semibold truncate">{displayTitle}</p>
                  <p className={`text-[10px] truncate ${mutedText}`}>
                    {displayArtist} · {DISC_TYPES.find((d) => d.id === state.discType)?.label}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleRightRail}
                  title="Collapse audio panel"
                  aria-label="Collapse audio panel"
                  className={`p-1 rounded-lg shrink-0 ${tactileBtnBase} ${inactiveBtn}`}
                >
                  <PanelRightClose className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className={`pt-2 border-t space-y-2 ${subtleBorder}`}>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={onPrevTrack}
                    aria-label="Previous track"
                    className={`p-1.5 rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                  >
                    <SkipBack className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-xl border whitespace-nowrap ${tactileBtnBase} ${primaryBtn}`}
                  >
                    {state.isPlaying ? (
                      <>
                        <Pause className="w-3 h-3 shrink-0" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 shrink-0" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onNextTrack}
                    aria-label="Next track"
                    className={`p-1.5 rounded-xl border ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
                  <span className="font-mono tabular-nums opacity-70">
                    {String(currentTrack.number).padStart(2, '0')}
                  </span>
                  <span className="font-medium truncate flex-1">
                    {customArtwork.audioFileName || currentTrack.title}
                  </span>
                  <span className={`font-mono tabular-nums shrink-0 ${mutedText}`}>
                    {currentTrack.duration}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <label
                    htmlFor="spin-rpm-desktop"
                    className={`text-[10.5px] font-medium whitespace-nowrap ${mutedText}`}
                  >
                    RPM
                  </label>
                  <input
                    id="spin-rpm-desktop"
                    type="range"
                    min="0.2"
                    max="3.0"
                    step="0.1"
                    value={state.spinSpeed}
                    onChange={(e) => onSpinSpeedChange(parseFloat(e.target.value))}
                    className="studio-slider flex-1 min-w-0"
                  />
                  <span className="font-mono tabular-nums text-[10.5px] w-7 text-right">
                    {state.spinSpeed.toFixed(1)}×
                  </span>
                </div>
              </div>

              <div className={`pt-2 border-t ${subtleBorder}`}>
                <button
                  type="button"
                  onClick={() => toggleSection('tracks')}
                  aria-expanded={openSections.tracks}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <span className={`text-[10.5px] font-medium ${mutedText}`}>Tracks</span>
                  <span className="flex items-center gap-1">
                    <span className={`text-[10px] font-mono tabular-nums ${mutedText}`}>
                      {album.tracks.length}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${mutedText} ${
                        openSections.tracks ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </span>
                </button>
                {openSections.tracks && (
                  <div className="max-h-[112px] overflow-y-auto studio-scroll space-y-0.5 pr-0.5 mt-1.5">
                    {album.tracks.map((track, idx) => {
                      const active = idx === state.currentTrackIndex;
                      return (
                        <button
                          key={track.number}
                          type="button"
                          onClick={() => onSelectTrack(idx)}
                          className={`w-full flex items-center justify-between px-1.5 py-1 rounded-xl text-[10.5px] border ${tactileBtnBase} ${
                            active ? activeBtn : `border-transparent ${inactiveBtn}`
                          }`}
                        >
                          <span className="flex items-center gap-1 truncate">
                            <span className="font-mono tabular-nums opacity-65">
                              {String(track.number).padStart(2, '0')}
                            </span>
                            <span className="truncate font-medium">{track.title}</span>
                          </span>
                          <span className="font-mono tabular-nums opacity-65 shrink-0 ml-1">
                            {track.duration}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className={`pt-2 border-t flex items-center gap-1 ${subtleBorder}`}>
                <button
                  type="button"
                  onClick={onExportSnapshot}
                  title={
                    state.environment === 'transparent'
                      ? 'Export Transparent PNG'
                      : 'Download PNG render'
                  }
                  className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                >
                  <Camera className="w-3 h-3 shrink-0" />
                  <span>{state.environment === 'transparent' ? 'Alpha PNG' : 'Save PNG'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSoundFx}
                  title={state.soundFxEnabled ? 'Mute foley' : 'Enable foley'}
                  aria-label={state.soundFxEnabled ? 'Mute foley' : 'Enable foley'}
                  className={`p-1.5 rounded-xl border shrink-0 ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                >
                  {state.soundFxEnabled ? (
                    <Volume2 className="w-3 h-3" />
                  ) : (
                    <VolumeX className="w-3 h-3" />
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 pt-1">
                <button
                  type="button"
                  onClick={() => void downloadAlbumAudio(album)}
                  title="Download album audio tracks (MP3)"
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[10.5px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>Audio</span>
                </button>
                <button
                  type="button"
                  onClick={() => void downloadFullCdPack(album)}
                  title="Download audio, cover, disc art, back, inside & booklet"
                  className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[10.5px] font-medium rounded-xl border whitespace-nowrap ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                >
                  <Download className="w-3 h-3 shrink-0" />
                  <span>Full Pack</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleHud}
              aria-label="Hide studio controls"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10.5px] font-medium rounded-xl border ${tactileBtnBase} ${panelSurface}`}
            >
              <EyeOff className="w-3 h-3" />
              <span>Hide UI</span>
            </button>
          </motion.div>
        )}
      </motion.aside>

      {/* ========================================================================
          MOBILE EDGE RAILS (< 768px): Unobstructed Center CD + Tactile CardGram Pills
         ======================================================================== */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45, delay: 0.1, ease: SILK_EASE }}
        className="md:hidden fixed left-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2"
      >
        {/* Mobile Group 1: CD Mechanics */}
        <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
          <button
            type="button"
            onClick={onToggleLid}
            aria-label={state.lidOpen ? 'Close Lid' : 'Open Lid'}
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              state.lidOpen ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <FolderOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDiscEject}
            aria-label={state.discEjected ? 'Seat Disc' : 'Eject Disc'}
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              state.discEjected ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <Disc3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleDiscFlip}
            aria-label={state.discFlipped ? 'Show Label Side' : 'Flip Rainbow Side'}
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              state.discFlipped ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleBooklet}
            aria-label={state.bookletOpen ? 'Close Booklet' : 'Flip Booklet'}
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              state.bookletOpen ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Group: Background */}
        <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
          <button
            type="button"
            onClick={() => {
              const order: StudioEnvironment[] = ['transparent', 'black', 'white', 'chroma'];
              const next = order[(order.indexOf(state.environment) + 1) % order.length];
              onEnvironmentChange(next);
            }}
            aria-label={`Background: ${state.environment}`}
            title={`Background: ${state.environment}`}
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} border-transparent ${inactiveBtn}`}
          >
            <span
              className="w-4 h-4 rounded-full ring-1 ring-white/30"
              style={{
                background:
                  state.environment === 'transparent'
                    ? 'conic-gradient(#52525b 0 25%, #e4e4e7 0 50%, #52525b 0 75%, #e4e4e7 0)'
                    : state.environment === 'black'
                      ? '#0a0c12'
                      : state.environment === 'white'
                        ? '#f4f4f5'
                        : '#00b140',
              }}
            />
          </button>
        </div>

        {/* Mobile Group 2: Collection, Public Library & Create New CD */}
        <div className={`rounded-2xl border p-1 flex flex-col gap-1 ${panelSurface}`}>
          <button
            type="button"
            onClick={() => {
              setMobileAudioSheetOpen(false);
              onDrawerChange(activeDrawer === 'editions' ? null : 'editions');
            }}
            aria-label="CD Collection"
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              activeDrawer === 'editions' ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileAudioSheetOpen(false);
              onDrawerChange(activeDrawer === 'archive' ? null : 'archive');
            }}
            aria-label="Public CD Archive"
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              activeDrawer === 'archive' ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <Globe className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setMobileAudioSheetOpen(false);
              onDrawerChange(activeDrawer === 'create' ? null : 'create');
            }}
            aria-label="Create New CD"
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              activeDrawer === 'create' ? activeBtn : primaryBtn
            }`}
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Group 3: CD Types & Studio Finishes */}
        <div className={`rounded-2xl border p-1 ${panelSurface}`}>
          <button
            type="button"
            onClick={() => {
              setMobileAudioSheetOpen(false);
              onDrawerChange(activeDrawer === 'materials' ? null : 'materials');
            }}
            aria-label="CD Types and Finishes"
            className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
              activeDrawer === 'materials' ? activeBtn : `border-transparent ${inactiveBtn}`
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.45, delay: 0.14, ease: SILK_EASE }}
        className="md:hidden fixed right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5"
      >
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={state.isPlaying ? 'Pause' : 'Play'}
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
            state.isPlaying ? activeBtn : primaryBtn
          }`}
        >
          {state.isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onPrevTrack}
          aria-label="Previous track"
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${panelSurface}`}
        >
          <SkipBack className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onNextTrack}
          aria-label="Next track"
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${panelSurface}`}
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            onDrawerChange(null);
            setMobileAudioSheetOpen((v) => !v);
          }}
          aria-label="Tracks and Background"
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${
            mobileAudioSheetOpen ? activeBtn : panelSurface
          }`}
        >
          <Music className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onExportSnapshot}
          aria-label="Save PNG"
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${panelSurface}`}
        >
          <Camera className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSoundFx}
          aria-label={state.soundFxEnabled ? 'Mute foley' : 'Enable foley'}
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${panelSurface}`}
        >
          {state.soundFxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onToggleHud}
          aria-label="Hide controls"
          className={`w-11 h-11 flex items-center justify-center rounded-xl border ${tactileBtnBase} ${panelSurface}`}
        >
          <EyeOff className="w-4 h-4" />
        </button>
      </motion.div>

      {/* Mobile Bottom Compact Minimalist Icon Camera Strip */}
      <AnimatePresence>
        {!activeDrawer && !mobileAudioSheetOpen && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: SILK_EASE }}
            className={`md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 p-1 rounded-2xl border ${panelSurface}`}
          >
            {MOBILE_CAMERAS.map((cam) => {
              const Icon = cam.icon;
              const active = state.cameraPreset === cam.id;
              return (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onCameraPreset(cam.id)}
                  title={cam.label}
                  aria-label={cam.label}
                  className={`relative w-11 h-11 flex items-center justify-center rounded-xl transition-colors shrink-0 cursor-pointer ${
                    active ? (isLightUi ? 'text-white' : 'text-zinc-950') : inactiveBtn
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mobile-cam-pill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className={`absolute inset-0 rounded-xl ${
                        isLightUi ? 'bg-zinc-900' : 'bg-white'
                      }`}
                    />
                  )}
                  <Icon className="relative z-10 w-4 h-4" />
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Mobile Slide-Up Sheet */}
      <AnimatePresence>
        {(activeDrawer || mobileAudioSheetOpen) && (
          <motion.div
            key={mobileAudioSheetOpen ? 'mobile-audio' : activeDrawer ?? 'sheet'}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.26, ease: SILK_EASE }}
            className={`md:hidden fixed inset-x-3 bottom-3 z-30 max-h-[68vh] overflow-y-auto studio-scroll rounded-2xl border p-4 ${panelSurface}`}
          >
            <div className={`flex items-center justify-between pb-2.5 mb-3 border-b ${subtleBorder}`}>
              <p className="text-xs font-semibold">
                {mobileAudioSheetOpen
                  ? 'Audio, Tracks & Background'
                  : activeDrawer === 'materials'
                  ? 'CD Types & Finishes'
                  : activeDrawer === 'editions'
                  ? 'CD Collection'
                  : activeDrawer === 'archive'
                  ? 'Public CD Archive'
                  : 'Create Custom CD'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onDrawerChange(null);
                  setMobileAudioSheetOpen(false);
                }}
                aria-label="Close panel"
                className={`p-1.5 rounded-lg ${tactileBtnBase} ${inactiveBtn}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mobileAudioSheetOpen ? (
              <div className="space-y-4">
                <div>
                  <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>Background</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BACKGROUNDS.map((bg) => (
                      <button
                        key={bg.id}
                        type="button"
                        onClick={() => onEnvironmentChange(bg.id)}
                        className={`flex flex-col items-center gap-1 py-2 px-1 text-[11px] font-medium rounded-xl border ${tactileBtnBase} ${
                          state.environment === bg.id ? activeBtn : `${subtleBorder} ${inactiveBtn}`
                        }`}
                      >
                        <span className={`w-4 h-4 rounded border ${bg.previewClass}`} />
                        <span>{bg.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="spin-rpm-mobile"
                    className={`text-xs font-medium whitespace-nowrap ${mutedText}`}
                  >
                    Spin RPM
                  </label>
                  <input
                    id="spin-rpm-mobile"
                    type="range"
                    min="0.2"
                    max="3.0"
                    step="0.1"
                    value={state.spinSpeed}
                    onChange={(e) => onSpinSpeedChange(parseFloat(e.target.value))}
                    className="studio-slider flex-1 min-w-0"
                  />
                  <span className="font-mono tabular-nums text-xs w-8 text-right">
                    {state.spinSpeed.toFixed(1)}×
                  </span>
                </div>

                <div>
                  <p className={`text-[11px] font-medium mb-1.5 ${mutedText}`}>
                    Tracks · {displayTitle}
                  </p>
                  <div className="space-y-1 max-h-[150px] overflow-y-auto studio-scroll">
                    {album.tracks.map((track, idx) => {
                      const active = idx === state.currentTrackIndex;
                      return (
                        <button
                          key={track.number}
                          type="button"
                          onClick={() => onSelectTrack(idx)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs border ${tactileBtnBase} ${
                            active ? activeBtn : `border-transparent ${inactiveBtn}`
                          }`}
                        >
                          <span className="flex items-center gap-2 truncate">
                            <span className="font-mono tabular-nums opacity-65">
                              {String(track.number).padStart(2, '0')}
                            </span>
                            <span className="truncate font-medium">{track.title}</span>
                          </span>
                          <span className="font-mono tabular-nums opacity-65 shrink-0 ml-2">
                            {track.duration}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`pt-2 border-t ${subtleBorder}`}>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileAudioSheetOpen(false);
                      onOpenTribute();
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border text-xs font-medium ${tactileBtnBase} ${subtleBorder} ${inactiveBtn}`}
                  >
                    <Disc3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>In Tribute: James T. Russell (1931–2026)</span>
                  </button>
                </div>
              </div>
            ) : (
              renderDrawerBody()
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
