import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  RefreshCw,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react'
import AvatarImage from './AvatarImage'
import {
  createWebRTCSignalingChannel,
  getDailyCallUrl,
  getIceServers,
  isDailyConfigured,
  sendUserCallEvent,
} from '../lib/callService'

function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function CallModal({
  call, // { profile, type: 'audio' | 'video', role: 'caller' | 'callee', roomId, callId } | null
  user,
  myUserId,
  modeConfig,
  onEndCall,
}) {
  const [status, setStatus] = useState('calling') // 'calling' | 'connecting' | 'connected' | 'declined' | 'no-answer' | 'ended'
  const [duration, setDuration] = useState(0)
  const [muted, setMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [facingMode, setFacingMode] = useState('user')
  const [localReady, setLocalReady] = useState(false)
  const [remoteVideoReady, setRemoteVideoReady] = useState(false)
  const [remoteAudioBlocked, setRemoteAudioBlocked] = useState(false)
  const [mediaNote, setMediaNote] = useState('')
  const [burstEmoji, setBurstEmoji] = useState(null)

  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const localStreamRef = useRef(null)
  const remoteStreamRef = useRef(null)
  const pcRef = useRef(null)
  const signalRef = useRef(null)
  const pendingIceRef = useRef([])
  const durationRef = useRef(0)
  const statusRef = useRef('calling')
  const endingRef = useRef(false)
  const ringTimerRef = useRef(null)
  const acceptRetryRef = useRef(null)
  const noAnswerTimerRef = useRef(null)

  const isVideo = call?.type === 'video'
  const isCaller = (call?.role || 'caller') === 'caller'
  const dailyUrl =
    call && isDailyConfigured
      ? getDailyCallUrl({
          peerId: call.profile.id,
          type: call.type,
          userName: user?.name || 'Guest',
        })
      : null

  useEffect(() => {
    statusRef.current = status
  }, [status])

  const cleanupMediaAndRtc = useCallback(() => {
    if (ringTimerRef.current) {
      clearInterval(ringTimerRef.current)
      ringTimerRef.current = null
    }
    if (acceptRetryRef.current) {
      clearInterval(acceptRetryRef.current)
      acceptRetryRef.current = null
    }
    if (noAnswerTimerRef.current) {
      clearTimeout(noAnswerTimerRef.current)
      noAnswerTimerRef.current = null
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop())
      localStreamRef.current = null
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((t) => t.stop())
      remoteStreamRef.current = null
    }
    if (pcRef.current) {
      pcRef.current.ontrack = null
      pcRef.current.onicecandidate = null
      pcRef.current.onconnectionstatechange = null
      pcRef.current.close()
      pcRef.current = null
    }
    if (signalRef.current) {
      signalRef.current.close()
      signalRef.current = null
    }
    pendingIceRef.current = []
    setLocalReady(false)
    setRemoteVideoReady(false)
    setRemoteAudioBlocked(false)
  }, [])

  const finishCall = useCallback(
    (reason = 'ended', { notifyPeer = false } = {}) => {
      if (endingRef.current) return
      endingRef.current = true
      const activeCall = call
      const finalSeconds = durationRef.current
      const wasConnected = statusRef.current === 'connected'

      if (notifyPeer && activeCall) {
        if (wasConnected || statusRef.current === 'connecting') {
          signalRef.current
            ?.sendSignal({
              kind: 'call-end',
              callId: activeCall.callId,
              fromId: myUserId,
            })
            .catch(() => {})
        } else if ((activeCall.role || 'caller') === 'caller') {
          sendUserCallEvent(activeCall.profile.id, {
            kind: 'call-cancel',
            callId: activeCall.callId,
            fromId: myUserId,
          }).catch(() => {})
        }
      }

      cleanupMediaAndRtc()
      if (activeCall) {
        onEndCall(activeCall, finalSeconds, wasConnected, reason)
      }
    },
    [call, myUserId, cleanupMediaAndRtc, onEndCall],
  )

  // Keep local <video> attached whenever camera turns on/off or stream updates
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current && isVideo && !camOff) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current
      }
    }
  }, [localReady, camOff, isVideo, status])

  // Main WebRTC setup effect
  useEffect(() => {
    if (!call) return undefined
    endingRef.current = false
    durationRef.current = 0
    setDuration(0)
    setMuted(false)
    setCamOff(call.type !== 'video')
    setFacingMode('user')
    setMediaNote('')
    setBurstEmoji(null)
    setRemoteVideoReady(false)
    setRemoteAudioBlocked(false)

    if (dailyUrl) {
      setStatus('connected')
      return undefined
    }

    const canUseLiveWebRTC = Boolean(myUserId && call.roomId && call.profile?.id)
    setStatus(isCaller ? 'calling' : 'connecting')

    let cancelled = false

    const setupCall = async () => {
      // 0. If caller, send ring invite IMMEDIATELY (do NOT block behind camera/mic init!)
      // NOTE: Never include base64 data URLs in Realtime broadcast payloads — Supabase drops
      // oversized messages! The receiver enriches the real photo from its loaded profile list.
      if (canUseLiveWebRTC && isCaller) {
        const rawPhoto = (user?.photos || []).filter(Boolean)[0] || ''
        const safeCallerPhoto =
          rawPhoto && !rawPhoto.startsWith('data:') && rawPhoto.length < 500 ? rawPhoto : ''
        const invitePayload = {
          kind: 'call-invite',
          callId: call.callId,
          roomId: call.roomId,
          fromId: myUserId,
          callerName: (user?.name || 'Member').slice(0, 60),
          callerAge: user?.age || '',
          callerPhoto: safeCallerPhoto,
          type: call.type,
        }
        sendUserCallEvent(call.profile.id, invitePayload).then((ok) => {
          if (!ok && !cancelled) {
            setMediaNote('Trying to reach them… check your internet connection.')
          }
        })
        ringTimerRef.current = setInterval(() => {
          if (!cancelled && statusRef.current === 'calling') {
            sendUserCallEvent(call.profile.id, invitePayload).catch(() => {})
          }
        }, 2500)

        noAnswerTimerRef.current = setTimeout(() => {
          if (!cancelled && statusRef.current === 'calling') {
            sendUserCallEvent(call.profile.id, {
              kind: 'call-cancel',
              callId: call.callId,
              fromId: myUserId,
            }).catch(() => {})
            setStatus('no-answer')
            setTimeout(() => finishCall('no-answer'), 1200)
          }
        }, 40000)
      }

      // 1. Capture local microphone (+ camera for video calls)
      let localStream = null
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          localStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true },
            video: call.type === 'video' ? { facingMode: 'user' } : false,
          })
          if (cancelled) {
            localStream.getTracks().forEach((t) => t.stop())
            return
          }
          localStreamRef.current = localStream
          setLocalReady(true)
          if (localVideoRef.current && call.type === 'video') {
            localVideoRef.current.srcObject = localStream
          }
        } catch {
          if (!cancelled) {
            setMediaNote(
              call.type === 'video'
                ? 'Camera/microphone permission is off — allow access in your browser.'
                : 'Microphone permission is off — allow access in your browser.',
            )
          }
        }
      } else {
        setMediaNote('Camera and microphone are unavailable on this browser.')
      }

      if (!canUseLiveWebRTC || cancelled) return

      // 2. Create RTCPeerConnection with free Google STUN (+ optional TURN)
      const pc = new RTCPeerConnection({ iceServers: getIceServers() })
      pcRef.current = pc

      const remoteStream = new MediaStream()
      remoteStreamRef.current = remoteStream

      if (localStream) {
        localStream.getTracks().forEach((track) => {
          pc.addTrack(track, localStream)
        })
      } else {
        // Ensure SDP negotiation still succeeds even if caller/callee has no local device
        pc.addTransceiver('audio', { direction: 'recvonly' })
        if (call.type === 'video') {
          pc.addTransceiver('video', { direction: 'recvonly' })
        }
      }

      pc.ontrack = (event) => {
        if (cancelled) return
        event.streams?.[0]?.getTracks().forEach((t) => {
          if (!remoteStream.getTracks().some((x) => x.id === t.id)) {
            remoteStream.addTrack(t)
          }
        })
        if (!event.streams?.length && event.track) {
          if (!remoteStream.getTracks().some((x) => x.id === event.track.id)) {
            remoteStream.addTrack(event.track)
          }
        }
        if (event.track.kind === 'video') {
          setRemoteVideoReady(true)
        }
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream
          remoteVideoRef.current.play().catch(() => {
            setRemoteAudioBlocked(true)
          })
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream
          remoteAudioRef.current.play().catch(() => {
            setRemoteAudioBlocked(true)
          })
        }
      }

      pc.onconnectionstatechange = () => {
        if (cancelled) return
        const state = pc.connectionState
        if (state === 'connected') {
          if (ringTimerRef.current) {
            clearInterval(ringTimerRef.current)
            ringTimerRef.current = null
          }
          if (noAnswerTimerRef.current) {
            clearTimeout(noAnswerTimerRef.current)
            noAnswerTimerRef.current = null
          }
          setStatus('connected')
        } else if (state === 'failed') {
          setMediaNote('Could not establish peer connection (strict network firewall/NAT).')
        } else if (state === 'closed') {
          finishCall('ended')
        }
      }

      const flushPendingIce = async () => {
        const queued = [...pendingIceRef.current]
        pendingIceRef.current = []
        for (const candidate of queued) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate))
          } catch {
            // ignore stale candidate
          }
        }
      }

      // 3. Join Supabase Realtime Broadcast signaling room
      const channel = createWebRTCSignalingChannel(call.roomId, async (payload) => {
        if (cancelled || !payload || payload.callId !== call.callId || payload.fromId === myUserId) {
          return
        }

        if (payload.kind === 'call-accept' && isCaller) {
          if (ringTimerRef.current) {
            clearInterval(ringTimerRef.current)
            ringTimerRef.current = null
          }
          if (noAnswerTimerRef.current) {
            clearTimeout(noAnswerTimerRef.current)
            noAnswerTimerRef.current = null
          }
          setStatus('connecting')
          try {
            const offer = await pc.createOffer()
            await pc.setLocalDescription(offer)
            await channel.sendSignal({
              kind: 'offer',
              callId: call.callId,
              fromId: myUserId,
              sdp: offer,
            })
          } catch {
            setMediaNote('Failed to start call handshake.')
          }
          return
        }

        if (payload.kind === 'offer' && !isCaller && payload.sdp) {
          if (acceptRetryRef.current) {
            clearInterval(acceptRetryRef.current)
            acceptRetryRef.current = null
          }
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
            await flushPendingIce()
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            await channel.sendSignal({
              kind: 'answer',
              callId: call.callId,
              fromId: myUserId,
              sdp: answer,
            })
          } catch {
            setMediaNote('Failed to answer call handshake.')
          }
          return
        }

        if (payload.kind === 'answer' && isCaller && payload.sdp) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp))
            await flushPendingIce()
          } catch {
            // ignore duplicate answer
          }
          return
        }

        if (payload.kind === 'ice-candidate' && payload.candidate) {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(payload.candidate))
            } catch {
              // ignore stale candidate
            }
          } else {
            pendingIceRef.current.push(payload.candidate)
          }
          return
        }

        if (payload.kind === 'call-decline') {
          setStatus('declined')
          setTimeout(() => finishCall('declined'), 1000)
          return
        }

        if (payload.kind === 'call-end') {
          setStatus('ended')
          finishCall('ended')
          return
        }

        if (payload.kind === 'reaction' && payload.emoji) {
          setBurstEmoji(payload.emoji)
          setTimeout(() => setBurstEmoji((cur) => (cur === payload.emoji ? null : cur)), 1100)
        }
      })

      signalRef.current = channel

      pc.onicecandidate = (event) => {
        if (event.candidate && channel) {
          channel
            .sendSignal({
              kind: 'ice-candidate',
              callId: call.callId,
              fromId: myUserId,
              candidate: event.candidate.toJSON(),
            })
            .catch(() => {})
        }
      }

      if (channel) {
        await Promise.race([channel.ready, new Promise((r) => setTimeout(r, 2500))])
      }
      if (cancelled) return

      // 4. Callee signals accept (with retry until caller's SDP offer arrives)
      if (!isCaller && channel) {
        const acceptPayload = {
          kind: 'call-accept',
          callId: call.callId,
          fromId: myUserId,
        }
        await channel.sendSignal(acceptPayload).catch(() => {})
        acceptRetryRef.current = setInterval(() => {
          if (!cancelled && statusRef.current === 'connecting' && !pc.remoteDescription) {
            channel.sendSignal(acceptPayload).catch(() => {})
          } else if (acceptRetryRef.current) {
            clearInterval(acceptRetryRef.current)
            acceptRetryRef.current = null
          }
        }, 1800)
      }
    }

    setupCall()

    return () => {
      cancelled = true
      cleanupMediaAndRtc()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call?.callId, dailyUrl])

  // Live timer while connected
  useEffect(() => {
    if (!call || status !== 'connected') return undefined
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
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next
    })
  }

  const toggleCamera = () => {
    const next = !camOff
    setCamOff(next)
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next
    })
  }

  const handleFlipCamera = async () => {
    if (!isVideo || !navigator.mediaDevices?.getUserMedia || !pcRef.current) return
    const nextFacing = facingMode === 'user' ? 'environment' : 'user'
    try {
      const nextStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: nextFacing },
        audio: false,
      })
      const newTrack = nextStream.getVideoTracks()[0]
      if (!newTrack) return
      const sender = pcRef.current.getSenders().find((s) => s.track?.kind === 'video')
      if (sender) await sender.replaceTrack(newTrack)
      localStreamRef.current?.getVideoTracks().forEach((t) => {
        t.stop()
        localStreamRef.current?.removeTrack(t)
      })
      localStreamRef.current?.addTrack(newTrack)
      if (localVideoRef.current) localVideoRef.current.srcObject = localStreamRef.current
      setFacingMode(nextFacing)
      setCamOff(false)
    } catch {
      setMediaNote('Could not switch camera on this device.')
    }
  }

  const handleUnblockAudio = () => {
    remoteVideoRef.current?.play().catch(() => {})
    remoteAudioRef.current?.play().catch(() => {})
    setRemoteAudioBlocked(false)
  }

  const triggerReaction = (emoji) => {
    setBurstEmoji(emoji)
    setTimeout(() => setBurstEmoji((cur) => (cur === emoji ? null : cur)), 1100)
    if (call) {
      signalRef.current
        ?.sendSignal({
          kind: 'reaction',
          callId: call.callId,
          fromId: myUserId,
          emoji,
        })
        .catch(() => {})
    }
  }

  const statusLabel =
    status === 'calling'
      ? isVideo
        ? 'Ringing…'
        : 'Calling…'
      : status === 'connecting'
        ? 'Connecting…'
        : status === 'declined'
          ? 'Call declined'
          : status === 'no-answer'
            ? 'No answer'
            : status === 'ended'
              ? 'Call ended'
              : formatDuration(duration)

  return (
    <AnimatePresence>
      {call && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#181310]/88 p-0 backdrop-blur-md sm:p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 20, opacity: 0 }}
            className="relative flex h-[100dvh] w-full flex-col overflow-hidden bg-[#16120F] text-white shadow-2xl sm:h-[680px] sm:max-w-[420px] sm:rounded-[32px] sm:ring-1 sm:ring-white/15"
          >
            {/* Hidden audio element for reliable remote voice playback */}
            <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

            {/* Remote Video / Background Avatar */}
            <div className="absolute inset-0 bg-[#16120F]">
              {isVideo && (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className={`h-full w-full object-cover transition-opacity duration-500 ${
                    remoteVideoReady && status === 'connected' ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              )}
              {(!isVideo || !remoteVideoReady || status !== 'connected') && (
                <AvatarImage
                  src={call.profile.photos?.[0]}
                  name={call.profile.name}
                  fallbackGradient={call.profile.fallbackGradient}
                  className={`h-full w-full transition duration-700 ${
                    isVideo && status === 'connected' ? 'scale-105 opacity-70 blur-sm' : 'scale-110 opacity-45 blur-xl'
                  }`}
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />
            </div>

            {/* Top bar */}
            <div className="relative z-20 flex items-center justify-between p-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3.5 py-1.5 text-xs font-bold ring-1 ring-white/10 backdrop-blur-md">
                {isVideo ? (
                  <Video className="h-3.5 w-3.5 text-[#F4A922]" />
                ) : (
                  <Phone className="h-3.5 w-3.5 text-[#2F7D63]" />
                )}
                <span>{statusLabel}</span>
              </div>

              <div className="flex items-center gap-2">
                {isVideo && localReady && (
                  <button
                    type="button"
                    onClick={handleFlipCamera}
                    aria-label="Flip camera"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 ring-1 ring-white/10 backdrop-blur-md hover:bg-black/70 hover:text-white"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => finishCall('ended', { notifyPeer: true })}
                  aria-label="Close call"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 ring-1 ring-white/10 backdrop-blur-md hover:bg-black/70 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Optional Daily.co iframe if explicitly configured */}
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
                  {(!isVideo || !remoteVideoReady || status !== 'connected') && (
                    <>
                      <div className="relative mb-5">
                        {(status === 'calling' || status === 'connecting') && (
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
                            src={call.profile.photos?.[0]}
                            name={call.profile.name}
                            fallbackGradient={call.profile.fallbackGradient}
                            className="h-full w-full"
                          />
                        </div>
                      </div>

                      <h2 className="font-display text-3xl font-semibold tracking-tight">
                        {call.profile.name}
                      </h2>
                      <p className="mt-1 text-sm font-medium text-white/75">
                        {status === 'calling'
                          ? `Waiting for ${call.profile.name} to answer…`
                          : status === 'connecting'
                            ? 'Connecting securely…'
                            : status === 'declined'
                              ? `${call.profile.name} declined the call`
                              : status === 'no-answer'
                                ? `${call.profile.name} didn't answer`
                                : status === 'connected'
                                  ? `${isVideo ? 'Video' : 'Voice'} call connected`
                                  : 'Call ended'}
                      </p>
                    </>
                  )}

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

                  {remoteAudioBlocked && (
                    <button
                      type="button"
                      onClick={handleUnblockAudio}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F4A922] px-4 py-2 text-xs font-extrabold text-[#1F1B18] shadow-lg"
                    >
                      <Volume2 className="h-4 w-4" />
                      Tap to enable audio
                    </button>
                  )}

                  {mediaNote && (
                    <p className="mt-4 max-w-xs rounded-2xl bg-black/55 px-3.5 py-2 text-[11px] font-medium text-white/85 backdrop-blur-md">
                      {mediaNote}
                    </p>
                  )}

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
                    {localReady && !camOff ? (
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className={`h-full w-full object-cover ${
                          facingMode === 'user' ? '-scale-x-100' : ''
                        }`}
                      />
                    ) : (
                      <div className="relative flex h-full w-full items-center justify-center">
                        <AvatarImage
                          src={user?.photos?.[0]}
                          name={user?.name}
                          fallbackGradient={user?.fallbackGradient}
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
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-base ring-1 ring-white/15 backdrop-blur-md transition hover:scale-110"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                {/* Bottom Call Controls */}
                <div className="relative z-20 flex items-center justify-center gap-4 px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
                    className={`flex h-13 w-13 items-center justify-center rounded-full ring-1 backdrop-blur-md transition hover:scale-105 ${
                      muted
                        ? 'bg-white text-[#1F1B18] ring-white'
                        : 'bg-white/18 text-white ring-white/20'
                    }`}
                  >
                    {muted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </button>

                  {isVideo && (
                    <button
                      type="button"
                      onClick={toggleCamera}
                      aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
                      className={`flex h-13 w-13 items-center justify-center rounded-full ring-1 backdrop-blur-md transition hover:scale-105 ${
                        camOff
                          ? 'bg-white text-[#1F1B18] ring-white'
                          : 'bg-white/18 text-white ring-white/20'
                      }`}
                    >
                      {camOff ? <VideoOff className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => finishCall('ended', { notifyPeer: true })}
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
