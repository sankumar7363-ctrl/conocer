import { AnimatePresence, motion } from 'framer-motion'
import { Phone, PhoneOff, Video } from 'lucide-react'
import AvatarImage from './AvatarImage'

export default function IncomingCallModal({ incomingCall, modeConfig, onAccept, onDecline }) {
  const isVideo = incomingCall?.type === 'video'

  return (
    <AnimatePresence>
      {incomingCall && (
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -30 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="fixed top-4 right-4 left-4 z-[60] mx-auto max-w-sm overflow-hidden rounded-[28px] bg-[#16120F]/95 p-5 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur-md"
        >
          <div className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <span
                className="absolute -inset-1.5 animate-ping rounded-full opacity-40"
                style={{ backgroundColor: modeConfig.accent }}
              />
              <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white/80">
                <AvatarImage
                  src={incomingCall.callerPhoto}
                  name={incomingCall.callerName}
                  fallbackGradient="from-amber-400 via-orange-400 to-rose-400"
                  className="h-full w-full"
                />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest text-[#F4A922] uppercase">
                {isVideo ? <Video className="h-3 w-3" /> : <Phone className="h-3 w-3" />}
                Incoming {isVideo ? 'video' : 'voice'} call
              </p>
              <h3 className="font-display truncate text-xl font-semibold">
                {incomingCall.callerName}
                {incomingCall.callerAge ? `, ${incomingCall.callerAge}` : ''}
              </h3>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onDecline}
              className="flex items-center justify-center gap-2 rounded-full bg-[#E05A47] py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#c84a38]"
            >
              <PhoneOff className="h-4 w-4" />
              Decline
            </button>
            <button
              type="button"
              onClick={onAccept}
              className="flex items-center justify-center gap-2 rounded-full bg-[#2F7D63] py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-[#256650]"
            >
              {isVideo ? <Video className="h-4 w-4" /> : <Phone className="h-4 w-4" />}
              Accept
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
