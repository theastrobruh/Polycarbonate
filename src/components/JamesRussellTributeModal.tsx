import { Disc3, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface JamesRussellTributeModalProps {
  open: boolean;
  isLightUi: boolean;
  onClose: () => void;
  onLoadTributeDisc: () => void;
}

const SILK_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function JamesRussellTributeModal({
  open,
  isLightUi,
  onClose,
  onLoadTributeDisc,
}: JamesRussellTributeModalProps) {
  const surface = isLightUi
    ? 'bg-white text-zinc-900 border-zinc-900/14 shadow-[0_28px_72px_rgba(15,23,42,0.22)]'
    : 'bg-[#0e1118] text-zinc-100 border-white/14 shadow-[0_32px_90px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)]';

  const muted = isLightUi ? 'text-zinc-600' : 'text-zinc-400';
  const border = isLightUi ? 'border-zinc-900/12' : 'border-white/12';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="russell-tribute-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/62"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: SILK_EASE }}
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg rounded-2xl border p-6 ${surface}`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-amber-400/55 to-transparent"
            />
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <p className={`text-[11px] font-mono tracking-wide ${muted}`}>
                  In Memoriam · 1931 – November 25, 2026
                </p>
                <h2
                  id="russell-tribute-title"
                  className="font-display text-xl font-bold tracking-tight mt-0.5"
                >
                  James T. Russell
                </h2>
                <p className={`text-xs mt-0.5 ${muted}`}>
                  Inventor of Digital-to-Optical Recording · US Patent 3,501,586
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close tribute"
                className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${border} ${muted} hover:text-current`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Optical Allegory Diagram: "Light Without Touch" */}
            <div
              className={`rounded-xl border p-4 mb-4 ${
                isLightUi ? 'bg-zinc-50 border-zinc-900/10' : 'bg-white/[0.03] border-white/10'
              }`}
            >
              <svg
                viewBox="0 0 420 96"
                className="w-full h-20"
                aria-label="Optical beam reading digital pits without physical contact"
              >
                <defs>
                  <linearGradient id="russell-disc-bar" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#94a3b8" stopOpacity="0.25" />
                    <stop offset="35%" stopColor="#eab308" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.95" />
                    <stop offset="68%" stopColor="#eab308" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.25" />
                  </linearGradient>
                </defs>
                {/* Reflective polycarbonate layer with micron pits */}
                <path
                  d="M20 26 H148 V34 H168 V26 H196 V34 H214 V26 H244 V34 H268 V26 H400"
                  fill="none"
                  stroke="url(#russell-disc-bar)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {/* Incident & reflected laser beam */}
                <path
                  d="M148 82 L205 34 L262 82"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <circle cx="205" cy="34" r="4" fill="#fbbf24" />
                <rect x="136" y="78" width="24" height="10" rx="2" fill="#38bdf8" fillOpacity="0.8" />
                <rect x="250" y="78" width="24" height="10" rx="2" fill="#eab308" fillOpacity="0.85" />
              </svg>
              <p className={`text-[11px] font-mono text-center mt-1 ${muted}`}>
                “Music preserved in pure light — read without ever touching the surface.”
              </p>
            </div>

            <div className={`space-y-2.5 text-xs leading-relaxed ${muted}`}>
              <p>
                Seeking to protect his beloved vinyl records from needle wear and scratches in the
                late 1960s, physicist <strong className={isLightUi ? 'text-zinc-900' : 'text-zinc-100'}>James T. Russell</strong>{' '}
                conceived a breakthrough: encoding binary sound as microscopic pits read by a
                focused beam of light.
              </p>
              <p>
                Every gleaming Compact Disc, PSX game disc, DVD, and Blu-ray spinning in this
                studio exists because of his patience, curiosity, and optical insight. Thank you
                for letting sound travel on light.
              </p>
            </div>

            <div className={`flex flex-wrap items-center justify-end gap-2 pt-4 mt-4 border-t ${border}`}>
              <button
                type="button"
                onClick={onClose}
                className={`px-3.5 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${border} ${muted} hover:text-current`}
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadTributeDisc();
                  onClose();
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border transition-all active:scale-[0.97] cursor-pointer ${
                  isLightUi
                    ? 'bg-zinc-900 text-white border-zinc-900 hover:bg-zinc-800'
                    : 'bg-white text-zinc-950 border-white hover:bg-zinc-200'
                }`}
              >
                <Disc3 className="w-3.5 h-3.5" />
                <span>Load 24K Gold Tribute CD</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
