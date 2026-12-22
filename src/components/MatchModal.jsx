import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Send, Sparkles, X } from 'lucide-react'
import AvatarImage from './AvatarImage'

export default function MatchModal({
  profile,
  user,
  modeConfig,
  onClose,
  onSendMessage,
}) {
  const [message, setMessage] = useState('')

  const sharedInterests = profile
    ? profile.interests.filter((i) => user.interests.includes(i))
    : []

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = message.trim()
    if (!trimmed) return
    onSendMessage(profile.id, trimmed)
    setMessage('')
  }

  return (
    <AnimatePresence>
      {profile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181310]/70 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.88, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="relative w-full max-w-md overflow-hidden rounded-[32px] bg-[#FAF6F0] p-6 text-center text-[#1F1B18] shadow-2xl ring-1 ring-white/25"
          >
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
              style={{ backgroundColor: modeConfig.accent }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close match dialog"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/85 text-[#6E655E] transition hover:bg-white hover:text-[#1F1B18]"
            >
              <X className="h-4 w-4" />
            </button>

            <div
              className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold tracking-wider uppercase"
              style={{ backgroundColor: modeConfig.accentSoft, color: modeConfig.textAccent }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              New {modeConfig.label} Match
            </div>

            <h2 className="font-display text-3xl font-semibold tracking-tight">
              You &amp; {profile.name}
            </h2>
            <p className="mt-1.5 text-sm text-[#6E655E]">
              Say hello before the 24-hour window closes.
            </p>

            <div className="relative mx-auto my-6 flex h-36 items-center justify-center">
              <motion.div
                initial={{ x: -30, rotate: -10, opacity: 0 }}
                animate={{ x: 10, rotate: -7, opacity: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 260, damping: 20 }}
                className="h-32 w-28 overflow-hidden rounded-3xl border-4 border-white shadow-xl"
              >
                <AvatarImage
                  src={user.photos[0]}
                  name={user.name}
                  fallbackGradient={user.fallbackGradient}
                  className="h-full w-full"
                />
              </motion.div>

              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.25, type: 'spring', stiffness: 360, damping: 18 }}
                className="z-10 -mx-3 flex h-12 w-12 items-center justify-center rounded-full border-4 border-[#FAF6F0] text-white shadow-lg"
                style={{ backgroundColor: modeConfig.accentDeep }}
              >
                <Sparkles className="h-5 w-5" />
              </motion.div>

              <motion.div
                initial={{ x: 30, rotate: 10, opacity: 0 }}
                animate={{ x: -10, rotate: 7, opacity: 1 }}
                transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 20 }}
                className="h-32 w-28 overflow-hidden rounded-3xl border-4 border-white shadow-xl"
              >
                <AvatarImage
                  src={profile.photos[0]}
                  name={profile.name}
                  fallbackGradient={profile.fallbackGradient}
                  className="h-full w-full"
                />
              </motion.div>
            </div>

            {sharedInterests.length > 0 && (
              <div className="mb-4 flex flex-wrap justify-center gap-1.5">
                {sharedInterests.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4A423B] ring-1 ring-black/6"
                  >
                    Both love {tag}
                  </span>
                ))}
              </div>
            )}

            {profile.openingMove && (
              <button
                type="button"
                onClick={() => setMessage(`Re: "${profile.openingMove}" — `)}
                className="mb-4 w-full rounded-2xl bg-white p-3 text-left ring-1 ring-black/6 transition hover:ring-black/15"
              >
                <p
                  className="text-[10px] font-bold tracking-wider uppercase"
                  style={{ color: modeConfig.textAccent }}
                >
                  {profile.name}’s Opening Move · Tap to reply
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#3A332D]">
                  “{profile.openingMove}”
                </p>
              </button>
            )}

            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Send ${profile.name} a thoughtful opener…`}
                className="flex-1 rounded-full bg-white px-4 py-3 text-sm text-[#1F1B18] shadow-inner ring-1 ring-black/10 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!message.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-md transition hover:scale-105 disabled:opacity-40"
                style={{ backgroundColor: modeConfig.accentDeep }}
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs text-[#6E655E]">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                24h window started
              </span>
              <button
                type="button"
                onClick={onClose}
                className="font-semibold text-[#1F1B18] underline decoration-black/20 underline-offset-4 hover:decoration-black/50"
              >
                Keep exploring
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
