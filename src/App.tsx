import {
  BookOpen,
  Box,
  Disc3,
  FlipHorizontal2,
  HelpCircle,
  Pause,
  Play,
  RectangleVertical,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CdAudioEngine } from './audio/cdAudioEngine';
import { CdCaseCanvas } from './components/CdCaseCanvas';
import { JamesRussellTributeModal } from './components/JamesRussellTributeModal';
import { SideControls, StudioDrawerTab } from './components/SideControls';
import { WelcomeModal } from './components/WelcomeModal';
import { ALBUM_PRESETS, JAMES_RUSSELL_TRIBUTE_ALBUM } from './data/albums';
import { hydrateArchiveTracks } from './data/publicArchive';
import {
  AlbumPreset,
  CameraPreset,
  CaseFinish,
  CaseFormat,
  CaseInteractionState,
  CdDiscType,
  CustomArtworkState,
  DiscFinish,
  StudioEnvironment,
  TrayFinish,
} from './types/cdCase';

const STORAGE_KEY = 'polycarbonate_custom_cds_v1';
const WELCOME_STORAGE_KEY = 'polycarbonate_welcome_dismissed_v1';

const ECOSYSTEM_LINKS = {
  github: 'https://github.com/theAstroBruh',
  astroOs: 'https://theastrobruh.github.io/the.astro.os/',
  kofi: 'https://ko-fi.com/theastrobruh',
} as const;

const CAMERA_VIEWS: { id: CameraPreset; label: string; icon: typeof Box }[] = [
  { id: 'hero', label: 'Hero 3D', icon: Box },
  { id: 'front', label: 'Front Cover', icon: Square },
  { id: 'open', label: 'Inside Case', icon: BookOpen },
  { id: 'back', label: 'Back Inlay', icon: FlipHorizontal2 },
  { id: 'spine', label: 'Spine', icon: RectangleVertical },
  { id: 'disc', label: 'Disc Close-up', icon: Disc3 },
];

function loadSavedCustomCds(): AlbumPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [customAlbums, setCustomAlbums] = useState<AlbumPreset[]>(() => loadSavedCustomCds());
  const allAlbums = useMemo(() => [...ALBUM_PRESETS, ...customAlbums], [customAlbums]);

  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('theastrobruh-thinking-on-u');
  const [publicPreviewAlbum, setPublicPreviewAlbum] = useState<AlbumPreset | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<StudioDrawerTab>(null);
  const [draftPreviewAlbum, setDraftPreviewAlbum] = useState<AlbumPreset | null>(null);
  const [hudHidden, setHudHidden] = useState(false);
  const [tributeOpen, setTributeOpen] = useState(false);
  const [appReady, setAppReady] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WELCOME_STORAGE_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [dontShowWelcomeAgain, setDontShowWelcomeAgain] = useState<boolean>(() => {
    try {
      return localStorage.getItem(WELCOME_STORAGE_KEY) === 'true' || true;
    } catch {
      return true;
    }
  });
  const [cameraRequestTick, setCameraRequestTick] = useState(0);

  const handleCloseWelcome = useCallback(() => {
    setWelcomeOpen(false);
    try {
      if (dontShowWelcomeAgain) {
        localStorage.setItem(WELCOME_STORAGE_KEY, 'true');
      } else {
        localStorage.removeItem(WELCOME_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [dontShowWelcomeAgain]);

  const snapshotFnRef = useRef<(() => string | null) | null>(null);

  const selectedAlbum = useMemo(
    () => allAlbums.find((a) => a.id === selectedAlbumId) ?? allAlbums[0],
    [allAlbums, selectedAlbumId]
  );

  // When Create CD drawer is open, render the live draft; otherwise public preview or collection selection
  const activeAlbum =
    activeDrawer === 'create' && draftPreviewAlbum
      ? draftPreviewAlbum
      : publicPreviewAlbum ?? selectedAlbum;

  const customArtwork: CustomArtworkState = useMemo(
    () => ({
      title: activeAlbum.title,
      artist: activeAlbum.artist,
      year: activeAlbum.year,
      label: activeAlbum.label,
      coverImageUrl: activeAlbum.coverImageUrl ?? null,
      discImageUrl: activeAlbum.discImageUrl ?? null,
      backImageUrl: activeAlbum.backImageUrl ?? null,
      insideImageUrl: activeAlbum.insideImageUrl ?? null,
      audioFileUrl: activeAlbum.audioFileUrl ?? null,
      audioFileName: activeAlbum.audioFileName ?? null,
    }),
    [activeAlbum]
  );

  const [state, setState] = useState<CaseInteractionState>({
    lidOpen: false,
    discEjected: false,
    discFlipped: false,
    discOnly: false,
    bookletOpen: false,
    isPlaying: false,
    spinSpeed: 1.0,
    currentTrackIndex: 0,
    trackProgress: 0,
    caseFinish: ALBUM_PRESETS[0].defaultCaseFinish,
    trayFinish: ALBUM_PRESETS[0].defaultTrayFinish,
    discFinish: ALBUM_PRESETS[0].defaultDiscFinish,
    discType: ALBUM_PRESETS[0].discType,
    caseFormat: ALBUM_PRESETS[0].caseFormat,
    environment: 'transparent',
    cameraPreset: 'hero',
    soundFxEnabled: true,
  });

  const effectiveState = useMemo<CaseInteractionState>(() => {
    if (activeDrawer === 'create' && draftPreviewAlbum) {
      return {
        ...state,
        discType: draftPreviewAlbum.discType,
        caseFormat: draftPreviewAlbum.caseFormat,
        caseFinish: draftPreviewAlbum.defaultCaseFinish,
        trayFinish: draftPreviewAlbum.defaultTrayFinish,
        discFinish: draftPreviewAlbum.defaultDiscFinish,
      };
    }
    return state;
  }, [state, activeDrawer, draftPreviewAlbum]);

  useEffect(() => {
    try {
      const serializable = customAlbums.map((cd) => ({
        ...cd,
        audioFileUrl: cd.audioFileUrl?.startsWith('blob:') ? null : cd.audioFileUrl,
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota issues for large embedded cover art
    }
  }, [customAlbums]);

  const audioEngineRef = useRef<CdAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new CdAudioEngine();
  }

  useEffect(() => {
    const timer = window.setTimeout(() => setAppReady(true), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!state.isPlaying) return;
    const id = window.setInterval(() => {
      const progress = audioEngineRef.current?.getCustomAudioProgress();
      setState((prev) => {
        if (!prev.isPlaying) return prev;
        if (progress) {
          return { ...prev, trackProgress: progress.current };
        }
        return { ...prev, trackProgress: prev.trackProgress + 0.25 * playbackRate };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [state.isPlaying, playbackRate]);

  useEffect(() => {
    const engine = audioEngineRef.current;
    return () => {
      engine?.dispose();
    };
  }, []);

  const activeTrackStreamUrl =
    activeAlbum.tracks[state.currentTrackIndex]?.streamUrl ?? customArtwork.audioFileUrl;

  useEffect(() => {
    const timer = window.setTimeout(() => setAppReady(true), 2200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!state.isPlaying) return;
    const id = window.setInterval(() => {
      const progress = audioEngineRef.current?.getCustomAudioProgress();
      setState((prev) => {
        if (!prev.isPlaying) return prev;
        if (progress) {
          return { ...prev, trackProgress: progress.current };
        }
        return { ...prev, trackProgress: prev.trackProgress + 0.25 * playbackRate };
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [state.isPlaying, playbackRate]);

  useEffect(() => {
    const engine = audioEngineRef.current;
    if (!engine) return;
    engine.updateAlbum(activeAlbum);
    if (state.isPlaying) {
      engine.startPlayback(activeAlbum, activeTrackStreamUrl);
    }
  }, [activeAlbum, activeTrackStreamUrl, state.isPlaying]);

  const handleSelectAlbum = useCallback(
    (albumId: string) => {
      const next = allAlbums.find((a) => a.id === albumId);
      if (!next) return;
      setPublicPreviewAlbum(null);
      setSelectedAlbumId(next.id);
      setState((prev) => ({
        ...prev,
        currentTrackIndex: 0,
        discType: next.discType,
        caseFormat: next.caseFormat,
        caseFinish: next.defaultCaseFinish,
        trayFinish: next.defaultTrayFinish,
        discFinish: next.defaultDiscFinish,
      }));
    },
    [allAlbums]
  );

  const handleLoadPublicAlbum = useCallback(async (archiveAlbum: AlbumPreset) => {
    setPublicPreviewAlbum(archiveAlbum);
    setState((prev) => ({
      ...prev,
      currentTrackIndex: 0,
      discType: archiveAlbum.discType,
      caseFormat: archiveAlbum.caseFormat,
      caseFinish: archiveAlbum.defaultCaseFinish,
      trayFinish: archiveAlbum.defaultTrayFinish,
      discFinish: archiveAlbum.defaultDiscFinish,
    }));
    const hydrated = await hydrateArchiveTracks(archiveAlbum);
    setPublicPreviewAlbum((curr) => (curr?.id === hydrated.id ? hydrated : curr));
  }, []);

  const handleSavePublicAlbum = useCallback(
    async (archiveAlbum: AlbumPreset) => {
      const hydrated = await hydrateArchiveTracks(archiveAlbum);
      const savedId = hydrated.id;
      setCustomAlbums((prev) => {
        if (prev.some((a) => a.id === savedId)) return prev;
        return [...prev, { ...hydrated, isCustom: true }];
      });
      setPublicPreviewAlbum(null);
      setSelectedAlbumId(savedId);
      setState((prev) => ({
        ...prev,
        currentTrackIndex: 0,
        discType: hydrated.discType,
        caseFormat: hydrated.caseFormat,
        caseFinish: hydrated.defaultCaseFinish,
        trayFinish: hydrated.defaultTrayFinish,
        discFinish: hydrated.defaultDiscFinish,
      }));
    },
    []
  );

  const handleLoadJamesRussellTribute = useCallback(() => {
    setPublicPreviewAlbum(null);
    setSelectedAlbumId(JAMES_RUSSELL_TRIBUTE_ALBUM.id);
    setState((prev) => ({
      ...prev,
      lidOpen: true,
      discEjected: true,
      discFlipped: false,
      currentTrackIndex: 0,
      discType: JAMES_RUSSELL_TRIBUTE_ALBUM.discType,
      caseFormat: JAMES_RUSSELL_TRIBUTE_ALBUM.caseFormat,
      caseFinish: JAMES_RUSSELL_TRIBUTE_ALBUM.defaultCaseFinish,
      trayFinish: JAMES_RUSSELL_TRIBUTE_ALBUM.defaultTrayFinish,
      discFinish: JAMES_RUSSELL_TRIBUTE_ALBUM.defaultDiscFinish,
      cameraPreset: 'hero',
    }));
    setCameraRequestTick((t) => t + 1);
  }, []);

  const handleCreateCustomAlbum = useCallback((newAlbum: AlbumPreset) => {
    setPublicPreviewAlbum(null);
    setCustomAlbums((prev) => [...prev, newAlbum]);
    setSelectedAlbumId(newAlbum.id);
    setState((prev) => ({
      ...prev,
      currentTrackIndex: 0,
      discType: newAlbum.discType,
      caseFormat: newAlbum.caseFormat,
      caseFinish: newAlbum.defaultCaseFinish,
      trayFinish: newAlbum.defaultTrayFinish,
      discFinish: newAlbum.defaultDiscFinish,
    }));
  }, []);

  const handleDeleteCustomAlbum = useCallback(
    (albumId: string) => {
      setCustomAlbums((prev) => prev.filter((a) => a.id !== albumId));
      if (selectedAlbumId === albumId) {
        handleSelectAlbum(ALBUM_PRESETS[0].id);
      }
    },
    [selectedAlbumId, handleSelectAlbum]
  );

  const handleToggleLid = useCallback(() => {
    setState((prev) => {
      const nextOpen = !prev.lidOpen;
      audioEngineRef.current?.playMechanicalFoley(
        nextOpen ? 'lid-open' : 'lid-close',
        prev.soundFxEnabled
      );
      return {
        ...prev,
        lidOpen: nextOpen,
        bookletOpen: nextOpen ? prev.bookletOpen : false,
        discEjected: nextOpen ? prev.discEjected : false,
        discFlipped: nextOpen ? prev.discFlipped : false,
      };
    });
  }, []);

  const handleToggleDiscEject = useCallback(() => {
    setState((prev) => {
      const nextEjected = !prev.discEjected;
      if (nextEjected && !prev.lidOpen) {
        audioEngineRef.current?.playMechanicalFoley('lid-open', prev.soundFxEnabled);
      }
      audioEngineRef.current?.playMechanicalFoley(
        nextEjected ? 'disc-eject' : 'disc-seat',
        prev.soundFxEnabled
      );
      return {
        ...prev,
        lidOpen: nextEjected ? true : prev.lidOpen,
        discEjected: nextEjected,
        discFlipped: nextEjected ? prev.discFlipped : false,
      };
    });
  }, []);

  const handleToggleDiscFlip = useCallback(() => {
    setState((prev) => {
      const nextFlip = !prev.discFlipped;
      if (!prev.discEjected) {
        audioEngineRef.current?.playMechanicalFoley('disc-eject', prev.soundFxEnabled);
      }
      return {
        ...prev,
        lidOpen: true,
        discEjected: true,
        discFlipped: nextFlip,
      };
    });
  }, []);

  const handleToggleDiscOnly = useCallback(() => {
    setState((prev) => ({
      ...prev,
      discOnly: !prev.discOnly,
    }));
  }, []);

  const handleToggleBooklet = useCallback(() => {
    setState((prev) => {
      const nextBooklet = !prev.bookletOpen;
      audioEngineRef.current?.playMechanicalFoley('booklet-flip', prev.soundFxEnabled);
      return {
        ...prev,
        lidOpen: true,
        bookletOpen: nextBooklet,
      };
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    setState((prev) => {
      const nextPlay = !prev.isPlaying;
      const trackUrl = activeAlbum.tracks[prev.currentTrackIndex]?.streamUrl ?? customArtwork.audioFileUrl;
      if (nextPlay) {
        audioEngineRef.current?.startPlayback(activeAlbum, trackUrl);
      } else {
        audioEngineRef.current?.stopPlayback();
      }
      return {
        ...prev,
        isPlaying: nextPlay,
        lidOpen: nextPlay ? true : prev.lidOpen,
        discEjected: nextPlay,
        discFlipped: nextPlay ? prev.discFlipped : false,
      };
    });
  }, [activeAlbum, customArtwork.audioFileUrl]);

  const handleSelectTrack = useCallback(
    (index: number) => {
      const trackUrl = activeAlbum.tracks[index]?.streamUrl ?? customArtwork.audioFileUrl;
      audioEngineRef.current?.startPlayback(activeAlbum, trackUrl);
      setState((prev) => ({
        ...prev,
        currentTrackIndex: index,
        isPlaying: true,
        lidOpen: true,
        discEjected: true,
      }));
    },
    [activeAlbum, customArtwork.audioFileUrl]
  );

  const handlePrevTrack = useCallback(() => {
    setState((prev) => {
      const nextIdx =
        (prev.currentTrackIndex - 1 + activeAlbum.tracks.length) % activeAlbum.tracks.length;
      if (prev.isPlaying) {
        const trackUrl = activeAlbum.tracks[nextIdx]?.streamUrl ?? customArtwork.audioFileUrl;
        audioEngineRef.current?.startPlayback(activeAlbum, trackUrl);
      }
      return { ...prev, currentTrackIndex: nextIdx };
    });
  }, [activeAlbum, customArtwork.audioFileUrl]);

  const handleNextTrack = useCallback(() => {
    setState((prev) => {
      const nextIdx = (prev.currentTrackIndex + 1) % activeAlbum.tracks.length;
      if (prev.isPlaying) {
        const trackUrl = activeAlbum.tracks[nextIdx]?.streamUrl ?? customArtwork.audioFileUrl;
        audioEngineRef.current?.startPlayback(activeAlbum, trackUrl);
      }
      return { ...prev, currentTrackIndex: nextIdx };
    });
  }, [activeAlbum, customArtwork.audioFileUrl]);

  const handlePartClick = useCallback(
    (part: 'lid' | 'disc' | 'booklet') => {
      if (part === 'lid') {
        handleToggleLid();
      } else if (part === 'booklet') {
        if (!state.lidOpen) {
          handleToggleLid();
        } else {
          handleToggleBooklet();
        }
      } else if (part === 'disc') {
        if (!state.lidOpen) {
          handleToggleLid();
        } else if (!state.discEjected) {
          handleToggleDiscEject();
        } else {
          handleToggleDiscFlip();
        }
      }
    },
    [
      state.lidOpen,
      state.discEjected,
      handleToggleLid,
      handleToggleBooklet,
      handleToggleDiscEject,
      handleToggleDiscFlip,
    ]
  );

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setState((prev) => ({
      ...prev,
      cameraPreset: preset,
      lidOpen: preset === 'open' ? true : prev.lidOpen,
      discEjected: preset === 'disc' ? true : prev.discEjected,
    }));
    setCameraRequestTick((t) => t + 1);
  }, []);

  const handleExportSnapshot = useCallback(() => {
    const dataUrl = snapshotFnRef.current?.();
    if (!dataUrl) return;
    const link = document.createElement('a');
    const safeName = activeAlbum.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'cd-case';
    link.download = `${safeName}.png`;
    link.href = dataUrl;
    link.click();
  }, [activeAlbum.title]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'h' || e.key === 'H') {
        setHudHidden((h) => !h);
      } else if (e.key === 'o' || e.key === 'O') {
        handleToggleLid();
      } else if (e.key === 'e' || e.key === 'E') {
        handleToggleDiscEject();
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleDiscFlip();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleLid, handleToggleDiscEject, handleToggleDiscFlip, handleTogglePlay]);

  const isLightUi = state.environment === 'white';

  const stageBgClass =
    state.environment === 'black'
      ? 'bg-black text-zinc-100'
      : state.environment === 'white'
      ? 'bg-[#eef1f5] text-zinc-900'
      : state.environment === 'chroma'
      ? 'bg-[#00b140] text-zinc-100'
      : 'bg-photoshop-checker text-zinc-900';

  const headerClass = isLightUi
    ? 'bg-[#eef1f5]/94 border-zinc-900/10 text-zinc-900'
    : 'bg-[#0b0d13]/94 border-white/12 text-zinc-100';

  const headerDockClass = isLightUi
    ? 'bg-white/85 border-zinc-900/12'
    : 'bg-[#121622]/92 border-white/12 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]';

  const hintClass =
    state.environment === 'black'
      ? 'text-zinc-500'
      : state.environment === 'white'
      ? 'text-zinc-500'
      : state.environment === 'chroma'
      ? 'text-white/85'
      : 'text-zinc-700';

  return (
    <div className={`relative w-screen h-screen overflow-hidden select-none ${stageBgClass}`}>
      <AnimatePresence>
        {!appReady && (
          <motion.div
            key="polycarbonate-preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07090F] text-white"
          >
            <div className="relative flex items-center justify-center mb-5">
              <div className="absolute w-24 h-24 rounded-full bg-cyan-500/20 blur-xl animate-pulse" />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.4, ease: 'linear' }}
                className="relative w-14 h-14 rounded-full border border-white/15 bg-white/5 flex items-center justify-center shadow-[0_0_30px_rgba(56,189,248,0.25)]"
              >
                <Disc3 className="w-7 h-7 text-cyan-400" />
              </motion.div>
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-white">Polycarbonate</h1>
            <p className="mt-1 text-xs font-mono tracking-widest uppercase text-zinc-400">
              Initializing WebGL Studio...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.header
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: appReady ? 1 : 0, y: appReady ? 0 : -24 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26, delay: appReady ? 0.08 : 0 }}
        className={`fixed top-0 inset-x-0 z-20 flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3 border-b transition-colors ${headerClass}`}
      >
        {/* Subtle Astro.Studio prism horizon accent along header seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-sky-400/40 to-transparent"
        />

        {/* Zone 1: Brand Lockup + Ecosystem Buttons */}
        <div className="flex items-center gap-3 lg:gap-5 min-w-0">
          <div className="flex flex-col items-start min-w-0 shrink-0">
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                handleCameraPreset('hero');
              }}
              className="flex items-center gap-2 font-display text-base sm:text-lg font-bold tracking-tight leading-none whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="logo-disc-loop relative w-[18px] h-[18px] flex items-center justify-center shrink-0"
              >
                <svg viewBox="0 0 24 24" className="w-full h-full">
                  <defs>
                    <linearGradient id="poly-disc-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop
                        offset="0%"
                        stopColor={isLightUi ? '#18181b' : '#ffffff'}
                        stopOpacity="0.95"
                      />
                      <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.9" />
                      <stop
                        offset="78%"
                        stopColor={isLightUi ? '#71717a' : '#a1a1aa'}
                        stopOpacity="0.6"
                      />
                      <stop
                        offset="100%"
                        stopColor={isLightUi ? '#18181b' : '#ffffff'}
                        stopOpacity="0.95"
                      />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="12"
                    cy="12"
                    r="9.8"
                    fill="none"
                    stroke="url(#poly-disc-grad)"
                    strokeWidth="2.2"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="6"
                    fill="none"
                    stroke={isLightUi ? 'rgba(24,24,27,0.3)' : 'rgba(255,255,255,0.32)'}
                    strokeWidth="1.1"
                    strokeDasharray="5 4"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="2.2"
                    fill="none"
                    stroke={isLightUi ? '#18181b' : '#ffffff'}
                    strokeWidth="1.5"
                  />
                </svg>
              </span>
              <span className={isLightUi ? 'logo-sheen-light' : 'logo-sheen-dark'}>
                Polycarbonate
              </span>
            </a>

            <span
              className={`pl-[26px] mt-0.5 text-[9.5px] font-medium tracking-[0.02em] leading-none whitespace-nowrap ${
                isLightUi ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              by: theAstroBruh ft Hydrogen
            </span>
          </div>

          {/* Astro.Studio Ecosystem Buttons: GitHub · the.astro.os · Ko-Fi */}
          <nav
            aria-label="Astro.Studio ecosystem"
            className={`hidden sm:flex items-center gap-0.5 p-1 rounded-xl border shrink-0 ${headerDockClass}`}
          >
            <a
              href={ECOSYSTEM_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub — theAstroBruh"
              aria-label="GitHub"
              className={`w-7 h-7 inline-flex items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.96] ${
                isLightUi
                  ? 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-900/6'
                  : 'text-zinc-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18.92-.26 1.91-.38 2.9-.39.98.01 1.97.13 2.9.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>

            <a
              href={ECOSYSTEM_LINKS.astroOs}
              target="_blank"
              rel="noopener noreferrer"
              title="Open the.astro.os"
              aria-label="the.astro.os"
              className={`w-7 h-7 inline-flex items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.96] ${
                isLightUi
                  ? 'text-zinc-600 hover:text-sky-700 hover:bg-sky-500/10'
                  : 'text-zinc-300 hover:text-sky-300 hover:bg-sky-400/12'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-24 12 12)" />
              </svg>
            </a>

            <a
              href={ECOSYSTEM_LINKS.kofi}
              target="_blank"
              rel="noopener noreferrer"
              title="Support on Ko-Fi"
              aria-label="Ko-Fi"
              className={`w-7 h-7 inline-flex items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.96] ${
                isLightUi
                  ? 'text-zinc-600 hover:text-rose-600 hover:bg-rose-500/10'
                  : 'text-zinc-300 hover:text-rose-300 hover:bg-rose-400/12'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17 8h1.5a2.5 2.5 0 0 1 0 5H17" />
                <path d="M4 8h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z" />
                <path d="M10.5 11.4c-.5-.8-1.8-.7-2 .3-.2.9.8 1.9 2 2.8 1.2-.9 2.2-1.9 2-2.8-.2-1-1.5-1.1-2-.3Z" fill="currentColor" stroke="none" />
              </svg>
            </a>
          </nav>
        </div>

        {/* Top-Right Corner Zone: Mobile Ecosystem Icons + Camera Angles + Guide + Open/Close Case */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Compact Mobile Ecosystem Buttons (< sm) */}
          <nav
            aria-label="Astro.Studio ecosystem mobile"
            className={`sm:hidden flex items-center gap-0.5 p-0.5 rounded-xl border ${headerDockClass}`}
          >
            <a
              href={ECOSYSTEM_LINKS.github}
              target="_blank"
              rel="noopener noreferrer"
              title="GitHub"
              aria-label="GitHub"
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                isLightUi ? 'text-zinc-600 hover:text-zinc-950' : 'text-zinc-300 hover:text-white'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18.92-.26 1.91-.38 2.9-.39.98.01 1.97.13 2.9.39 2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
              </svg>
            </a>
            <a
              href={ECOSYSTEM_LINKS.astroOs}
              target="_blank"
              rel="noopener noreferrer"
              title="the.astro.os"
              aria-label="the.astro.os"
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                isLightUi ? 'text-zinc-600 hover:text-sky-700' : 'text-zinc-300 hover:text-sky-300'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="4" />
                <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-24 12 12)" />
              </svg>
            </a>
            <a
              href={ECOSYSTEM_LINKS.kofi}
              target="_blank"
              rel="noopener noreferrer"
              title="Ko-Fi"
              aria-label="Ko-Fi"
              className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                isLightUi ? 'text-zinc-600 hover:text-rose-600' : 'text-zinc-300 hover:text-rose-300'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17 8h1.5a2.5 2.5 0 0 1 0 5H17" />
                <path d="M4 8h13v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z" />
                <path d="M10.5 11.4c-.5-.8-1.8-.7-2 .3-.2.9.8 1.9 2 2.8 1.2-.9 2.2-1.9 2-2.8-.2-1-1.5-1.1-2-.3Z" fill="currentColor" stroke="none" />
              </svg>
            </a>
          </nav>

          <nav
            aria-label="Camera angles"
            className={`hidden md:flex items-center gap-0.5 p-1 rounded-xl border ${headerDockClass}`}
          >
            {CAMERA_VIEWS.map((view) => {
              const Icon = view.icon;
              const active = state.cameraPreset === view.id;
              return (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => handleCameraPreset(view.id)}
                  title={view.label}
                  aria-label={view.label}
                  className={`relative w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200 active:scale-[0.95] cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
                    active
                      ? isLightUi
                        ? 'text-white'
                        : 'text-zinc-950'
                      : isLightUi
                      ? 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-900/5'
                      : 'text-zinc-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="cam-corner-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className={`absolute inset-0 rounded-lg ${
                        isLightUi ? 'bg-zinc-900' : 'bg-white'
                      }`}
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5" />
                </button>
              );
            })}
          </nav>

          {/* Disc Only Mode Toggle */}
          <button
            type="button"
            onClick={handleToggleDiscOnly}
            title="Solo CD girando sin carátula"
            className={`h-8 sm:h-9 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl border text-[11px] font-medium transition-all duration-200 active:scale-[0.96] cursor-pointer ${
              state.discOnly
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                : isLightUi
                  ? 'bg-white/85 border-zinc-900/12 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                  : 'bg-[#121622]/92 border-white/12 text-zinc-300 hover:text-white hover:border-white/25'
            }`}
          >
            <Disc3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{state.discOnly ? 'Show Case' : 'Disc Only'}</span>
          </button>

          {/* Welcome Guide Trigger */}
          <button
            type="button"
            onClick={() => setWelcomeOpen(true)}
            title="Welcome & Studio Guide"
            aria-label="Open welcome guide"
            className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl border transition-all duration-200 active:scale-[0.96] cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
              isLightUi
                ? 'bg-white/85 border-zinc-900/12 text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100'
                : 'bg-[#121622]/92 border-white/12 text-zinc-300 hover:text-white hover:border-white/25'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleLid}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold rounded-xl border transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500 ${
              isLightUi
                ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800 shadow-[0_6px_16px_rgba(24,24,27,0.22),inset_0_1px_0_rgba(255,255,255,0.16)]'
                : 'bg-white text-zinc-950 border-white hover:bg-zinc-200 shadow-[0_6px_16px_rgba(0,0,0,0.34),inset_0_1px_0_rgba(255,255,255,0.95)]'
            }`}
          >
            {state.lidOpen ? 'Close Case' : 'Open Case'}
          </button>
        </div>
      </motion.header>

      <div
        className={`fixed top-[68px] left-6 z-10 pointer-events-none hidden md:flex items-center gap-2 text-xs ${hintClass}`}
      >
        <span>Drag to orbit</span>
        <span aria-hidden="true">·</span>
        <span>Scroll to zoom</span>
        <span aria-hidden="true">·</span>
        <span>Click lid or disc to interact</span>
      </div>

      {/* Now Playing Floating Player */}
      <AnimatePresence>
        {!hudHidden && effectiveState.isPlaying && (
          <motion.div
            key="now-playing-pill"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            className={`fixed bottom-20 md:bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col gap-1.5 px-4 py-2.5 rounded-2xl border backdrop-blur-md w-[min(92vw,420px)] ${
              isLightUi
                ? 'bg-white/92 border-zinc-900/12 text-zinc-900 shadow-lg'
                : 'bg-[#0c0f17]/90 border-white/12 text-white shadow-[0_14px_34px_rgba(0,0,0,0.55)]'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400" />
                </span>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold truncate">
                    {activeAlbum.tracks[effectiveState.currentTrackIndex]?.title ?? activeAlbum.title}
                  </span>
                  <span className={`text-[10px] truncate ${isLightUi ? 'text-zinc-500' : 'text-zinc-400'}`}>
                    {activeAlbum.artist} · {activeAlbum.title}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShuffle((s) => !s)}
                  title="Shuffle"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    shuffle
                      ? 'text-cyan-400 bg-cyan-500/15'
                      : isLightUi
                        ? 'text-zinc-500 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handlePrevTrack}
                  title="Previous track"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isLightUi ? 'text-zinc-600 hover:text-zinc-950' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  title={effectiveState.isPlaying ? 'Pause' : 'Play'}
                  className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 transition-colors cursor-pointer"
                >
                  {effectiveState.isPlaying ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (shuffle && activeAlbum.tracks.length > 1) {
                      let next = Math.floor(Math.random() * activeAlbum.tracks.length);
                      if (next === effectiveState.currentTrackIndex) {
                        next = (next + 1) % activeAlbum.tracks.length;
                      }
                      handleSelectTrack(next);
                    } else {
                      handleNextTrack();
                    }
                  }}
                  title="Next track"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isLightUi ? 'text-zinc-600 hover:text-zinc-950' : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleDiscOnly}
                  title={effectiveState.discOnly ? 'Show Case' : 'Disc Only'}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    effectiveState.discOnly
                      ? 'text-cyan-400 bg-cyan-500/15'
                      : isLightUi
                        ? 'text-zinc-500 hover:text-zinc-900'
                        : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Disc3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const rates = [1, 1.25, 1.5, 0.75];
                    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
                    setPlaybackRate(nextRate);
                    audioEngineRef.current?.setPlaybackRate(nextRate);
                  }}
                  title="Playback speed"
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono border transition-colors cursor-pointer ${
                    isLightUi
                      ? 'border-zinc-900/15 text-zinc-700 hover:bg-zinc-100'
                      : 'border-white/15 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {playbackRate}x
                </button>
              </div>
            </div>

            {(() => {
              const totalSec = activeAlbum.tracks[effectiveState.currentTrackIndex]?.seconds ?? 180;
              const currentSec = Math.min(totalSec, Math.max(0, effectiveState.trackProgress));
              const fmt = (s: number) =>
                `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
              return (
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-mono w-9 ${isLightUi ? 'text-zinc-500' : 'text-zinc-400'}`}>
                    {fmt(currentSec)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={totalSec}
                    step={0.5}
                    value={currentSec}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      audioEngineRef.current?.seek(val);
                      setState((prev) => ({ ...prev, trackProgress: val }));
                    }}
                    className="flex-1 h-1 accent-cyan-400 cursor-pointer"
                  />
                  <span className={`text-[10px] font-mono w-9 text-right ${isLightUi ? 'text-zinc-500' : 'text-zinc-400'}`}>
                    {fmt(totalSec)}
                  </span>
                </div>
              );
            })()}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discrete Bottom-Left Tribute to James T. Russell (1931–2026) */}
      {!hudHidden && (
        <motion.button
          type="button"
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: appReady ? 1 : 0, x: appReady ? 0 : -28 }}
          transition={{ type: 'spring', stiffness: 210, damping: 24, delay: appReady ? 0.28 : 0 }}
          onClick={() => setTributeOpen(true)}
          className={`hidden md:inline-flex fixed bottom-3.5 left-4 z-20 items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-colors duration-200 active:scale-[0.98] cursor-pointer ${
            isLightUi
              ? 'bg-white/95 text-zinc-700 border-zinc-900/12 hover:text-zinc-950 hover:border-zinc-900/25 shadow-sm'
              : 'bg-[#0c0f17]/95 text-zinc-300 border-white/12 hover:text-white hover:border-sky-300/25 shadow-[0_14px_34px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)]'
          }`}
        >
          <Disc3 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>In Tribute: James T. Russell (1931–2026)</span>
        </motion.button>
      )}

      <main className="w-full h-full">
        <CdCaseCanvas
          album={activeAlbum}
          customArtwork={customArtwork}
          state={effectiveState}
          drawerOpen={!hudHidden && activeDrawer !== null}
          cameraRequestTick={cameraRequestTick}
          onPartClick={handlePartClick}
          onRegisterSnapshotFn={(fn) => {
            snapshotFnRef.current = fn;
          }}
          getAudioEnergy={() => audioEngineRef.current?.getAudioEnergy() ?? 0}
          onSceneReady={() => setAppReady(true)}
        />
      </main>

      <SideControls
        appReady={appReady}
        albums={allAlbums}
        album={activeAlbum}
        customArtwork={customArtwork}
        state={effectiveState}
        isLightUi={isLightUi}
        hudHidden={hudHidden}
        activeDrawer={activeDrawer}
        onDrawerChange={setActiveDrawer}
        onToggleHud={() => setHudHidden((h) => !h)}
        onToggleLid={handleToggleLid}
        onToggleDiscEject={handleToggleDiscEject}
        onToggleDiscFlip={handleToggleDiscFlip}
        onToggleBooklet={handleToggleBooklet}
        onTogglePlay={handleTogglePlay}
        onSelectTrack={handleSelectTrack}
        onPrevTrack={handlePrevTrack}
        onNextTrack={handleNextTrack}
        onSpinSpeedChange={(spinSpeed) => setState((prev) => ({ ...prev, spinSpeed }))}
        onCaseFinishChange={(caseFinish: CaseFinish) =>
          setState((prev) => ({ ...prev, caseFinish }))
        }
        onTrayFinishChange={(trayFinish: TrayFinish) =>
          setState((prev) => ({ ...prev, trayFinish }))
        }
        onDiscFinishChange={(discFinish: DiscFinish) =>
          setState((prev) => ({ ...prev, discFinish }))
        }
        onDiscTypeChange={(discType: CdDiscType) =>
          setState((prev) => ({ ...prev, discType }))
        }
        onCaseFormatChange={(caseFormat: CaseFormat) =>
          setState((prev) => ({ ...prev, caseFormat }))
        }
        onEnvironmentChange={(environment: StudioEnvironment) =>
          setState((prev) => ({ ...prev, environment }))
        }
        onCameraPreset={handleCameraPreset}
        onSelectAlbum={handleSelectAlbum}
        onLoadPublicAlbum={handleLoadPublicAlbum}
        onSavePublicAlbum={handleSavePublicAlbum}
        onOpenTribute={() => setTributeOpen(true)}
        onDraftPreviewChange={setDraftPreviewAlbum}
        onCreateCustomAlbum={handleCreateCustomAlbum}
        onDeleteCustomAlbum={handleDeleteCustomAlbum}
        onToggleSoundFx={() =>
          setState((prev) => ({ ...prev, soundFxEnabled: !prev.soundFxEnabled }))
        }
        onExportSnapshot={handleExportSnapshot}
      />

      <JamesRussellTributeModal
        open={tributeOpen}
        isLightUi={isLightUi}
        onClose={() => setTributeOpen(false)}
        onLoadTributeDisc={handleLoadJamesRussellTribute}
      />

      <WelcomeModal
        open={welcomeOpen}
        isLightUi={isLightUi}
        dontShowAgain={dontShowWelcomeAgain}
        onToggleDontShowAgain={setDontShowWelcomeAgain}
        onClose={handleCloseWelcome}
        onStartCreating={() => {
          setHudHidden(false);
          setActiveDrawer('create');
        }}
        onOpenArchive={() => {
          setHudHidden(false);
          setActiveDrawer('archive');
        }}
      />
    </div>
  );
}
