import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react'
import AvatarImage from './AvatarImage'
import { getDailyCallUrl, isDailyConfigured } from '../lib/callService'

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function CallModal({
  call, // { profile, type: 'audio' | 'video' } | null
  user,
  modeConfig,
  onEndCall,
}) {
  const [status, setStatus] = useState('calling') // 'calling' | 'connected'
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [speakerOn, setSpeakerOn] = useState(true)
  const [mediaActive, setMediaActive] = useState(false)
  const [mediaNote, setMediaNote] = useState('')
  const [burstEmoji, setBurstEmoji] = useState(null)

  const localVideoRef = useRef(null)
  const streamRef = useRef(null)
  const durationRef = useRef(0)

  const isVideo = call?.type === 'video'
  const dailyUrl =
    call && isDailyConfigured
      ? getDailyCallUrl({
          peerId: call.profile.id,
          type: call.type,
          userName: user?.name || 'Guest',
        })
      : null

  const stopTracks = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setMediaActive(false)
  }

  useEffect(() => {
    if (!call) return
    if (dailyUrl) {
      setStatus('connected')
      return undefined
    }
    setStatus('calling')
    setDuration(0)
    durationRef.current = 0
    setMuted(false)
    setCamOff(call.type !== 'video')
    setMediaNote('')
    setBurstEmoji(null)

    let cancelled = false

    // Try real browser camera/mic preview gracefully
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          audio: true,
          video: call.type === 'video' ? { facingMode: 'user' } : false,
        })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop())
            return
          }
          streamRef.current = stream
          setMediaActive(true)
          if (localVideoRef.current && call.type === 'video') {
            localVideoRef.current.srcObject = stream
          }
        })
        .catch(() => {
          if (!cancelled) {
            setMediaNote('Camera or microphone permission is currently turned off')
          }
        })
    } else {
      setMediaNote('Camera/mic unavailable on this device')
    }

    // Simulated ringing -> connected transition
    const connectTimer = setTimeout(() => {
      if (!cancelled) setStatus('connected')
    }, 2200)

    return () => {
      cancelled = true
      clearTimeout(connectTimer)
      stopTracks()
    }
  }, [call, dailyUrl])

  // Live timer while connected
  useEffect(() => {
    if (!call || status !== 'connected') return
    const timer = setInterval(() => {
      setDuration((prev) => {
        durationRef.current = prev + 1
        return prev + 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [call, status])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !next
      })
    }
  }

  const toggleCamera = () => {
    const next = !camOff
    setCamOff(next)
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = !next
      })
    }
  }

  const handleHangUp = () => {
    const finalSeconds = durationRef.current
    const endedCall = call
    stopTracks()
    if (endedCall) {
      onEndCall(endedCall, finalSeconds, status === 'connected')
    }
  }

  const triggerReaction = (emoji) => {
    setBurstEmoji(emoji)
    setTimeout(() => setBurstEmoji((cur) => (cur === emoji ? null : cur)), 1100)
  }

  return (
    <AnimatePresence>
      {call && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181310]/85 p-0 backdrop-blur-md sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 20, opacity: 0 }}
            className="relative flex h-full w-full flex-col overflow-hidden bg-[#16120F] text-white shadow-2xl sm:h-[680px] sm:max-w-[420px] sm:rounded-[32px] sm:ring-1 sm:ring-white/15"
          >
            {/* Remote profile background / simulated video feed */}
            <div className="absolute inset-0">
              <AvatarImage
                src={call.profile.photos[0]}
                name={call.profile.name}
                fallbackGradient={call.profile.fallbackGradient}
                className={`h-full w-full transition duration-700 ${
                  isVideo && status === 'connected' ? 'scale-105 opacity-90' : 'scale-110 opacity-45 blur-xl'
                }`}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-black/25 to-black/85" />
            </div>

            {/* Top bar */}
            <div className="relative z-20 flex items-center justify-between p-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-xs font-bold backdrop-blur-md ring-1 ring-white/10">
                {isVideo ? (
                  <Video className="h-3.5 w-3.5 text-[#F4A922]" />
                ) : (
                  <Phone className="h-3.5 w-3.5 text-[#2F7D63]" />
                )}
                <span>
                  {status === 'calling'
                    ? isVideo
                      ? 'Video calling…'
                      : 'Calling…'
                    : formatDuration(duration)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleHangUp}
                aria-label="Minimize or close call"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 backdrop-blur-md ring-1 ring-white/10 hover:bg-black/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Daily.co WebRTC Room when configured */}
            {dailyUrl ? (
              <div className="relative z-10 flex flex-1 flex-col">
                <iframe
                  src={dailyUrl}
                  title={`Live ${call.type} call with ${call.profile.name}`}
                  allow="camera; microphone; fullscreen; display-capture; autoplay"
                  className="h-full w-full flex-1 border-0 bg-[#16120F]"
                />
              </div>
            ) : (
              <>
            {/* Center identity / ringing ring */}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
              {(!isVideo || status === 'calling') && (
                <div className="relative mb-5">
                  {status === 'calling' && (
                    <>
                      <span
                        className="absolute -inset-4 animate-ping rounded-full opacity-25"
                        style={{ backgroundColor: modeConfig.accent }}
                      />
                      <span
                        className="absolute -inset-2 animate-pulse rounded-full opacity-35"
                        style={{ backgroundColor: modeConfig.accent }}
                      />
                    </>
                  )}
                  <div className="relative h-28 w-28 overflow-hidden rounded-full border-4 border-white/85 shadow-2xl">
                    <AvatarImage
                      src={call.profile.photos[0]}
                      name={call.profile.name}
                      fallbackGradient={call.profile.fallbackGradient}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              )}

              {(!isVideo || status === 'calling') && (
                <>
                  <h2 className="font-display text-3xl font-semibold tracking-tight">
                    {call.profile.name}
                  </h2>
                  <p className="mt-1 text-sm font-medium text-white/75">
                    {status === 'calling'
                      ? 'Ringing…'
                      : `${isVideo ? 'Video' : 'Voice'} call connected`}
                  </p>
                </>
              )}

              {/* Subtle audio wave indicator when connected on audio */}
              {!isVideo && status === 'connected' && (
                <div className="mt-6 flex items-end gap-1.5" aria-hidden="true">
                  {[14, 26, 20, 32, 18, 28, 12].map((h, idx) => (
                    <span
                      key={idx}
                      className="w-1.5 animate-pulse rounded-full bg-[#F4A922]"
                      style={{
                        height: `${h}px`,
                        animationDelay: `${idx * 120}ms`,
                      }}
                    />
                  ))}
                </div>
              )}

              {mediaNote && (
                <p className="mt-4 rounded-full bg-black/50 px-3 py-1 text-[11px] font-medium text-white/80 backdrop-blur-md">
                  {mediaNote}
                </p>
              )}

              {/* Emoji reaction burst */}
              <AnimatePresence>
                {burstEmoji && (
                  <motion.div
                    initial={{ scale: 0.4, y: 20, opacity: 0 }}
                    animate={{ scale: 1.5, y: -30, opacity: 1 }}
                    exit={{ scale: 1.8, y: -90, opacity: 0 }}
                    className="pointer-events-none absolute bottom-20 text-5xl"
                  >
                    {burstEmoji}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Local PiP Camera Preview (video mode) */}
            {isVideo && (
              <div className="absolute right-4 bottom-36 z-20 h-36 w-26 overflow-hidden rounded-2xl border-2 border-white/50 bg-[#1F1B18] shadow-2xl">
                {mediaActive && !camOff ? (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full -scale-x-100 object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full items-center justify-center">
                    <AvatarImage
                      src={user.photos[0]}
                      name={user.name}
                      fallbackGradient={user.fallbackGradient}
                      className={`h-full w-full ${camOff ? 'opacity-40 blur-xs' : ''}`}
                    />
                    {camOff && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <CameraOff className="h-5 w-5 text-white" />
                      </div>
                    )}
                  </div>
                )}
                <span className="absolute bottom-1 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[9px] font-bold">
                  You
                </span>
              </div>
            )}

            {/* Quick reaction strip */}
            {status === 'connected' && (
              <div className="relative z-20 mb-3 flex items-center justify-center gap-2">
                {['👋', '❤️', '🔥', '😄'].map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => triggerReaction(emoji)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-base backdrop-blur-md ring-1 ring-white/15 transition hover:scale-110"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Call Controls */}
            <div className="relative z-20 flex items-center justify-center gap-4 px-6 pb-8">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`flex h-13 w-13 items-center justify-center rounded-full backdrop-blur-md ring-1 transition hover:scale-105 ${
                  muted
                    ? 'bg-white text-[#1F1B18] ring-white'
                    : 'bg-white/18 text-white ring-white/20'
                }`}
              >
                {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              {isVideo ? (
                <button
                  type="button"
                  onClick={toggleCamera}
                  aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
                  className={`flex h-13 w-13 items-center justify-center rounded-full backdrop-blur-md ring-1 transition hover:scale-105 ${
                    camOff
                      ? 'bg-white text-[#1F1B18] ring-white'
                      : 'bg-white/18 text-white ring-white/20'
                  }`}
                >
                  {camOff ? <VideoOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setSpeakerOn((v) => !v)}
                  aria-label="Toggle speaker"
                  className={`flex h-13 w-13 items-center justify-center rounded-full backdrop-blur-md ring-1 transition hover:scale-105 ${
                    speakerOn
                      ? 'bg-white/18 text-white ring-white/20'
                      : 'bg-white text-[#1F1B18] ring-white'
                  }`}
                >
                  <Volume2 className="h-5 w-5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleHangUp}
                aria-label="End call"
                className="flex h-15 w-15 items-center justify-center rounded-full bg-[#E05A47] text-white shadow-xl transition hover:scale-105 active:scale-95"
              >
                <PhoneOff className="h-6 w-6" />
              </button>
            </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
