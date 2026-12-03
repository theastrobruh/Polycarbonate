import {
  ArrowRight,
  Camera,
  Disc3,
  Globe,
  Layers,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';

interface WelcomeModalProps {
  open: boolean;
  isLightUi: boolean;
  dontShowAgain: boolean;
  onToggleDontShowAgain: (next: boolean) => void;
  onClose: () => void;
  onStartCreating: () => void;
  onOpenArchive: () => void;
}

const SILK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function WelcomeModal({
  open,
  isLightUi,
  dontShowAgain,
  onToggleDontShowAgain,
  onClose,
  onStartCreating,
  onOpenArchive,
}: WelcomeModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const surface = isLightUi
    ? 'bg-white text-zinc-900 border-zinc-900/14 shadow-[0_30px_80px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]'
    : 'bg-[#0e1118] text-zinc-100 border-white/14 shadow-[0_32px_90px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]';

  const cardSurface = isLightUi
    ? 'bg-zinc-50/85 border-zinc-900/10 hover:bg-zinc-100 hover:border-zinc-900/20'
    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20';

  const muted = isLightUi ? 'text-zinc-600' : 'text-zinc-400';
  const border = isLightUi ? 'border-zinc-900/12' : 'border-white/12';

  const primaryBtn = isLightUi
    ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800 shadow-[0_6px_18px_rgba(24,24,27,0.22)]'
    : 'bg-white text-zinc-950 border-white hover:bg-zinc-200 shadow-[0_6px_20px_rgba(0,0,0,0.4)]';

  const secondaryBtn = isLightUi
    ? 'bg-zinc-100 text-zinc-800 border-zinc-900/12 hover:bg-zinc-200'
    : 'bg-white/[0.05] text-zinc-200 border-white/14 hover:bg-white/[0.1]';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-studio-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/62"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: SILK_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto studio-scroll rounded-2xl border p-5 sm:p-6 ${surface}`}
          >
            {/* Subtle Astro.Studio Top Optical Hairline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-sky-400/55 to-transparent"
            />

            {/* Header */}
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="min-w-0">
                <div className={`flex items-center gap-2 text-[11px] font-mono ${muted} mb-1.5`}>
                  <span>the.astro.os</span>
                  <span aria-hidden="true">·</span>
                  <span>Optical Studio</span>
                  <span aria-hidden="true">·</span>
                  <span>by theAstroBruh ft Hydrogen</span>
                </div>

                <h2
                  id="welcome-studio-title"
                  className="font-display text-xl sm:text-2xl font-bold tracking-tight text-balance"
                >
                  Inspect, build, and render physical optical discs in 3D.
                </h2>

                <p className={`text-xs sm:text-[13px] leading-relaxed mt-1.5 ${muted}`}>
                  Explore Jewel Cases, Slimline, PSX, DVD, and Blu-ray editions with real-time
                  diffraction iridescence, procedural Web Audio playback, and transparent PNG export.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close welcome guide"
                className={`p-1.5 rounded-xl border shrink-0 transition-colors cursor-pointer ${border} ${muted} hover:text-current`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4 Core Workflow Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              <button
                type="button"
                onClick={onClose}
                className={`text-left rounded-xl border p-3.5 transition-all duration-200 cursor-pointer ${cardSurface}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Disc3 className="w-4 h-4 text-sky-400 shrink-0" />
                  <h3 className="text-xs font-semibold">3D Case &amp; Disc Physics</h3>
                </div>
                <p className={`text-[11.5px] leading-relaxed ${muted}`}>
                  Click the lid, disc, or booklet directly—or use left controls to open cases,
                  eject discs, and inspect rainbow grating reflections.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartCreating();
                }}
                className={`text-left rounded-xl border p-3.5 transition-all duration-200 cursor-pointer ${cardSurface}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Plus className="w-4 h-4 text-amber-400 shrink-0" />
                  <h3 className="text-xs font-semibold">Create Custom CDs &amp; Templates</h3>
                </div>
                <p className={`text-[11.5px] leading-relaxed ${muted}`}>
                  Upload cover &amp; label art, attach your own audio tracks, or download editable
                  SVG and 2048px PNG print guides.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenArchive();
                }}
                className={`text-left rounded-xl border p-3.5 transition-all duration-200 cursor-pointer ${cardSurface}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                  <h3 className="text-xs font-semibold">Public Archive &amp; Case Formats</h3>
                </div>
                <p className={`text-[11.5px] leading-relaxed ${muted}`}>
                  Browse copyright-free classics, search Archive.org, and switch shells between
                  Jewel Case, Slimline, PSX, DVD, and Blu-ray.
                </p>
              </button>

              <button
                type="button"
                onClick={onClose}
                className={`text-left rounded-xl border p-3.5 transition-all duration-200 cursor-pointer ${cardSurface}`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Camera className="w-4 h-4 text-indigo-400 shrink-0" />
                  <h3 className="text-xs font-semibold">Studio Stages &amp; Alpha PNG</h3>
                </div>
                <p className={`text-[11.5px] leading-relaxed ${muted}`}>
                  Stage discs over Transparent PNG, Matte Black, Gallery White, or Chroma Green,
                  and capture crisp renders in one click.
                </p>
              </button>
            </div>

            {/* Concise Navigation & Keyboard Reference */}
            <div
              className={`rounded-xl border px-3.5 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                isLightUi ? 'bg-zinc-50 border-zinc-900/10' : 'bg-white/[0.02] border-white/10'
              }`}
            >
              <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${muted}`}>
                <span className="inline-flex items-center gap-1 font-medium text-current">
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>Shortcuts:</span>
                </span>
                <span>
                  <strong className="font-mono text-current">O</strong> Lid
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-current">E</strong> Eject
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-current">F</strong> Flip
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-current">Space</strong> Play/Pause
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  <strong className="font-mono text-current">H</strong> Clean View
                </span>
              </div>

              <span className={`font-mono text-[10.5px] ${muted}`}>
                Foldable side rails
              </span>
            </div>

            {/* Footer Controls */}
            <div className={`flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t ${border}`}>
              <label className={`inline-flex items-center gap-2 text-xs cursor-pointer select-none ${muted}`}>
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => onToggleDontShowAgain(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-sky-500 cursor-pointer"
                />
                <span>Don&apos;t show automatically on startup</span>
              </label>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartCreating();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${secondaryBtn}`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Create a CD</span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border transition-all active:scale-[0.97] whitespace-nowrap cursor-pointer ${primaryBtn}`}
                >
                  <span>Enter Studio</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
