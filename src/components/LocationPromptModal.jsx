import { AnimatePresence, motion } from 'framer-motion'
import { LocateFixed, MapPin, ShieldCheck } from 'lucide-react'

export default function LocationPromptModal({
  open,
  locating = false,
  error = '',
  modeConfig,
  onEnableLocation,
  onDismiss,
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181310]/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="w-full max-w-sm rounded-[30px] bg-[#FAF6F0] p-6 text-center text-[#1F1B18] shadow-2xl ring-1 ring-black/10"
          >
            <div
              className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl text-white shadow-md"
              style={{ backgroundColor: modeConfig.accentDeep }}
            >
              <MapPin className="h-8 w-8" />
            </div>

            <h3 className="font-display text-2xl font-semibold tracking-tight">
              Enable your location
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5E554E]">
              Please turn on your device location so Conocer can calculate accurate distances and
              show people near you.
            </p>

            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white p-3 text-left ring-1 ring-black/6">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2F7D63]" />
              <p className="text-[11px] leading-snug text-[#5E554E]">
                Your exact spot is never shown — coordinates are lightly fuzzed for privacy, and
                you can hide distance anytime in <strong>Settings</strong>.
              </p>
            </div>

            {error && (
              <div className="mt-3 rounded-2xl bg-[#E05A47]/12 px-3.5 py-2.5 text-left text-[11px] font-semibold text-[#B43B2A] ring-1 ring-[#E05A47]/20">
                <p>{error}</p>
                {error.toLowerCase().includes('denied') && (
                  <p className="mt-1 font-normal text-[#8B2B1E]">
                    Browser tip: tap the lock/settings icon in the address bar → Location → Allow,
                    then tap <strong>Try again</strong>.
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onEnableLocation}
              disabled={locating}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold shadow-md transition hover:opacity-95 active:scale-[0.99] disabled:opacity-55"
              style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
            >
              <LocateFixed className={`h-4 w-4 ${locating ? 'animate-spin' : ''}`} />
              {locating ? 'Getting location…' : error ? 'Try again' : 'Turn on Location'}
            </button>

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                disabled={locating}
                className="mt-2.5 w-full rounded-full py-2 text-[11px] font-semibold text-[#8B8179] transition hover:text-[#1F1B18] disabled:opacity-40"
              >
                Skip for now (browse worldwide)
              </button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
