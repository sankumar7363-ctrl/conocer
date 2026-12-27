import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCheck,
  Clock,
  Download,
  Forward,
  Heart,
  ImagePlus,
  MapPin,
  Maximize2,
  MoreVertical,
  Phone,
  Search,
  Send,
  ShieldAlert,
  Smile,
  Sparkles,
  UserX,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { MEETUP_SPOTS, formatDistance } from '../data/profiles'
import AvatarImage from './AvatarImage'
import { compressImageFile } from '../utils/compressImage'

const QUICK_EMOJIS = ['😊', '☕', '🔥', '👋', '✨', '😂', '💛', '🍷', '🎶', '🙌', '🌿', '💫']
const REACTION_CHOICES = ['❤️', '🔥', '😂', '😮', '👍']

function formatTimeLeft(expiresAt) {
  const diff = Math.max(0, expiresAt - Date.now())
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  if (hours > 0) return `${hours}h left`
  return `${minutes}m left`
}

function formatMessageTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export default function ChatView({
  matches,
  profiles,
  activeMatchId,
  typingId,
  hideExactDistance = false,
  modeConfig,
  onSelectMatch,
  onSendMessage,
  onForwardMessage,
  onToggleReaction,
  onStartCall,
  onExtendMatch,
  onUnmatch,
}) {
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [spotOpen, setSpotOpen] = useState(false)
  const [lightboxMsg, setLightboxMsg] = useState(null)
  const [lightboxZoomed, setLightboxZoomed] = useState(false)
  const [forwardMsg, setForwardMsg] = useState(null)
  const [forwardSearch, setForwardSearch] = useState('')
  const [forwardTargets, setForwardTargets] = useState([])
  const [reactionPickerId, setReactionPickerId] = useState(null)
  const messagesEndRef = useRef(null)
  const imageInputRef = useRef(null)

  const getProfile = (profileId) => profiles.find((p) => p.id === profileId)

  const enriched = matches
    .map((m) => ({ ...m, profile: getProfile(m.profileId) }))
    .filter((m) => Boolean(m.profile))
    .filter((m) =>
      search.trim()
        ? m.profile.name.toLowerCase().includes(search.toLowerCase()) ||
          m.profile.role.toLowerCase().includes(search.toLowerCase())
        : true,
    )

  const matchQueue = enriched.filter((m) => m.messages.length === 0)
  const conversations = enriched
    .filter((m) => m.messages.length > 0)
    .sort((a, b) => {
      const aLast = a.messages[a.messages.length - 1]?.timestamp || a.matchedAt
      const bLast = b.messages[b.messages.length - 1]?.timestamp || b.matchedAt
      return bLast - aLast
    })

  const activeMatch = enriched.find((m) => m.profileId === activeMatchId) || null

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeMatch?.messages.length, typingId])

  useEffect(() => {
    setMenuOpen(false)
    setEmojiOpen(false)
    setSpotOpen(false)
    setReactionPickerId(null)
  }, [activeMatchId])

  useEffect(() => {
    if (!lightboxMsg && !forwardMsg) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setLightboxMsg(null)
        setLightboxZoomed(false)
        setForwardMsg(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxMsg, forwardMsg])

  // Keep lightbox message reaction state synced with latest match messages
  const liveLightboxMsg =
    lightboxMsg && activeMatch
      ? activeMatch.messages.find((m) => m.id === lightboxMsg.id) || lightboxMsg
      : lightboxMsg

  const openForwardModal = (msg) => {
    setForwardMsg(msg)
    setForwardSearch('')
    setForwardTargets([])
    setReactionPickerId(null)
  }

  const toggleForwardTarget = (profileId) => {
    setForwardTargets((prev) =>
      prev.includes(profileId) ? prev.filter((id) => id !== profileId) : [...prev, profileId],
    )
  }

  const handleConfirmForward = () => {
    if (!forwardMsg || forwardTargets.length === 0) return
    onForwardMessage?.(forwardMsg, forwardTargets)
    setForwardMsg(null)
    setForwardTargets([])
  }

  const forwardCandidates = profiles.filter((p) => {
    if (!forwardSearch.trim()) return true
    const q = forwardSearch.toLowerCase()
    return (
      (p.name || '').toLowerCase().includes(q) ||
      (p.city || '').toLowerCase().includes(q) ||
      (p.role || '').toLowerCase().includes(q)
    )
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!activeMatch || !draft.trim()) return
    onSendMessage(activeMatch.profileId, draft.trim())
    setDraft('')
    setEmojiOpen(false)
  }

  const handleImageSend = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !activeMatch) return
    try {
      const compressed = await compressImageFile(file, { maxWidth: 800, quality: 0.74 })
      onSendMessage(activeMatch.profileId, 'Shared a photo', { image: compressed })
    } catch {
      // ignore unsupported files
    }
    e.target.value = ''
  }

  const handleSendSpot = (spot) => {
    if (!activeMatch) return
    onSendMessage(activeMatch.profileId, `Want to meet at ${spot.name}?`, { spot })
    setSpotOpen(false)
  }

  return (
    <div className="flex h-full min-h-0 overflow-hidden rounded-none bg-white/95 text-[#1F1B18] md:rounded-[28px] md:bg-white/92 md:shadow-[0_20px_50px_-24px_rgba(31,27,24,0.18)] md:ring-1 md:ring-black/6 md:backdrop-blur-xs">
      {/* Left rail */}
      <div
        className={`flex w-full flex-col border-r border-black/6 md:w-[330px] lg:w-[360px] ${
          activeMatch ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-4 pb-3">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-semibold">Inbox</h2>
            <span className="text-xs font-semibold text-[#6E655E]">
              {enriched.length} threads
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats…"
              className="w-full rounded-full bg-[#FAF6F0] py-2 pr-4 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/6 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
            />
          </div>
        </div>

        {matchQueue.length > 0 && (
          <div className="border-b border-black/6 px-4 pb-4">
            <p className="mb-2.5 text-[11px] font-bold tracking-wider text-[#6E655E] uppercase">
              New Matches · 24h Queue
            </p>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
              {matchQueue.map((m) => {
                const isSelected = m.profileId === activeMatchId
                const hoursPct = Math.max(
                  8,
                  Math.min(100, ((m.expiresAt - Date.now()) / (1000 * 60 * 60 * 24)) * 100),
                )
                return (
                  <button
                    key={m.profileId}
                    type="button"
                    onClick={() => onSelectMatch(m.profileId)}
                    className={`group flex shrink-0 flex-col items-center gap-1.5 transition ${
                      isSelected ? 'scale-[1.03]' : ''
                    }`}
                  >
                    <div
                      className="relative rounded-full p-[3px]"
                      style={{
                        background: `conic-gradient(${modeConfig.accent} ${hoursPct}%, rgba(31,27,24,0.12) ${hoursPct}%)`,
                      }}
                    >
                      <div className="h-14 w-14 overflow-hidden rounded-full border-2 border-white">
                        <AvatarImage
                          src={m.profile.photos[0]}
                          name={m.profile.name}
                          fallbackGradient={m.profile.fallbackGradient}
                          className="h-full w-full transition duration-300 group-hover:scale-105"
                        />
                      </div>
                      {m.profile.online && (
                        <span className="absolute right-0.5 bottom-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#2F7D63]" />
                      )}
                    </div>
                    <span className="max-w-[64px] truncate text-xs font-semibold text-[#1F1B18]">
                      {m.profile.name}
                    </span>
                    <span
                      className="-mt-1 text-[10px] font-medium"
                      style={{ color: modeConfig.textAccent }}
                    >
                      {formatTimeLeft(m.expiresAt)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-2 py-2">
          <p className="px-2 pb-1.5 text-[11px] font-bold tracking-wider text-[#6E655E] uppercase">
            Messages
          </p>
          {conversations.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#6E655E]">No messages yet.</p>
              <p className="mt-1 text-xs text-[#9A9189]">
                Tap anyone on the Nearby Grid to start chatting.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((m) => {
                const last = m.messages[m.messages.length - 1]
                const active = m.profileId === activeMatchId
                return (
                  <button
                    key={m.profileId}
                    type="button"
                    onClick={() => onSelectMatch(m.profileId)}
                    className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition ${
                      active ? 'bg-[#FAF6F0] ring-1 ring-black/8' : 'hover:bg-[#FAF6F0]/70'
                    }`}
                  >
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full ring-1 ring-black/8">
                      <AvatarImage
                        src={m.profile.photos[0]}
                        name={m.profile.name}
                        fallbackGradient={m.profile.fallbackGradient}
                        className="h-full w-full"
                      />
                      {m.profile.online && (
                        <span className="absolute right-0 bottom-0 h-3 w-3 rounded-full border-2 border-white bg-[#2F7D63]" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 truncate text-sm font-bold text-[#1F1B18]">
                          {m.profile.name}
                          {m.profile.verified && (
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 fill-[#F4A922] text-[#1F1B18]" />
                          )}
                        </span>
                        <span className="shrink-0 text-[10px] font-medium text-[#9A9189]">
                          {formatMessageTime(last.timestamp)}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          m.unread ? 'font-semibold text-[#1F1B18]' : 'text-[#6E655E]'
                        }`}
                      >
                        {last.callLog
                          ? last.text
                          : `${last.sender === 'me' ? 'You: ' : ''}${
                              last.spot ? `📍 ${last.spot.name}` : last.image ? '📷 Photo' : last.text
                            }`}
                      </p>
                    </div>
                    {m.unread && (
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: modeConfig.accentDeep }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Thread pane — full-width & full-height on mobile when a conversation is open */}
      <div
        className={`relative min-h-0 flex-1 flex-col bg-[#FAF6F0] md:bg-[#FAF6F0]/55 ${
          activeMatch ? 'flex h-full w-full' : 'hidden md:flex'
        }`}
      >
        {!activeMatch ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div
              className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl"
              style={{ backgroundColor: modeConfig.accentSoft, color: modeConfig.textAccent }}
            >
              <Sparkles className="h-7 w-7" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#1F1B18]">
              Pick someone to get to know
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-[#6E655E]">
              Send emojis, photos, or suggest a coffee spot nearby right inside chat.
            </p>
          </div>
        ) : (
          <>
            <div className="relative flex items-center justify-between border-b border-black/6 bg-white/85 px-4 py-3 backdrop-blur-xs">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectMatch(null)}
                  aria-label="Back to inbox"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#1F1B18] hover:bg-black/5 md:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-black/8">
                  <AvatarImage
                    src={activeMatch.profile.photos[0]}
                    name={activeMatch.profile.name}
                    fallbackGradient={activeMatch.profile.fallbackGradient}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-sm font-bold text-[#1F1B18]">
                      {activeMatch.profile.name}, {activeMatch.profile.age}
                    </h3>
                    {activeMatch.profile.verified && (
                      <BadgeCheck className="h-4 w-4 shrink-0 fill-[#F4A922] text-[#1F1B18]" />
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[#6E655E]">
                    {typingId === activeMatch.profileId
                      ? 'Typing…'
                      : `${formatDistance(activeMatch.profile.distanceMeters, activeMatch.profile.distanceKm, hideExactDistance)} away · ${activeMatch.profile.pronouns || activeMatch.profile.lastActive}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onStartCall?.(activeMatch.profile, 'audio')}
                  aria-label="Start voice call"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F0] text-[#1F1B18] ring-1 ring-black/6 transition hover:bg-[#F3EDE2]"
                >
                  <Phone className="h-4 w-4" style={{ color: modeConfig.textAccent }} />
                </button>
                <button
                  type="button"
                  onClick={() => onStartCall?.(activeMatch.profile, 'video')}
                  aria-label="Start video call"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F0] text-[#1F1B18] ring-1 ring-black/6 transition hover:bg-[#F3EDE2]"
                >
                  <Video className="h-4 w-4" style={{ color: modeConfig.textAccent }} />
                </button>

                {activeMatch.messages.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onExtendMatch(activeMatch.profileId)}
                    disabled={activeMatch.extended}
                    className="hidden items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition sm:inline-flex disabled:opacity-50"
                    style={{
                      backgroundColor: modeConfig.accentSoft,
                      color: modeConfig.textAccent,
                    }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {activeMatch.extended ? 'Extended +24h' : `Extend · ${formatTimeLeft(activeMatch.expiresAt)}`}
                  </button>
                )}

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E655E] transition hover:bg-black/5 hover:text-[#1F1B18]"
                    aria-label="Conversation options"
                  >
                    <MoreVertical className="h-4 w-4" />
                  </button>
                  <AnimatePresence>
                    {menuOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: -4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -4 }}
                        className="absolute right-0 z-20 mt-1.5 w-48 overflow-hidden rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-black/8"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onExtendMatch(activeMatch.profileId)
                            setMenuOpen(false)
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#1F1B18] hover:bg-[#FAF6F0]"
                        >
                          <Clock className="h-3.5 w-3.5 text-[#DC8E0A]" />
                          Extend timer (+24h)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false)
                            onUnmatch(activeMatch.profileId)
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#E05A47] hover:bg-[#E05A47]/8"
                        >
                          <UserX className="h-3.5 w-3.5" />
                          Delete &amp; unmatch
                        </button>
                        <div className="my-1 border-t border-black/6" />
                        <div className="flex items-center gap-2 px-3 py-1.5 text-[10px] text-[#9A9189]">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          Safe &amp; inclusive space
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {activeMatch.messages.length === 0 && (
                <div className="mx-auto my-6 max-w-md rounded-3xl bg-white p-5 text-center shadow-xs ring-1 ring-black/6">
                  <div
                    className="mx-auto mb-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase"
                    style={{ backgroundColor: modeConfig.accentSoft, color: modeConfig.textAccent }}
                  >
                    <Clock className="h-3 w-3" />
                    Quick openers
                  </div>
                  <p className="font-display text-lg font-medium text-[#1F1B18]">
                    Break the ice with {activeMatch.profile.name}
                  </p>
                  {activeMatch.profile.openingMove && (
                    <p className="mt-1.5 text-xs text-[#6E655E]">
                      Their Opening Move: “{activeMatch.profile.openingMove}”
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2">
                    {[
                      `Hey ${activeMatch.profile.name}, looks like you're nearby — up for coffee?`,
                      `Loved your vibe! What's been the highlight of your week?`,
                      `Quick call: slow morning walk or evening street food?`,
                    ].map((starter, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onSendMessage(activeMatch.profileId, starter)}
                        className="rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-left text-xs font-medium text-[#3A332D] ring-1 ring-black/6 transition hover:bg-[#F3EDE2]"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {activeMatch.messages.map((msg) => {
                if (msg.callLog) {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#6E655E] shadow-2xs ring-1 ring-black/6">
                        {msg.callLog === 'video' ? (
                          <Video className="h-3.5 w-3.5 text-[#DC8E0A]" />
                        ) : (
                          <Phone className="h-3.5 w-3.5 text-[#2F7D63]" />
                        )}
                        {msg.text} · {formatMessageTime(msg.timestamp)}
                      </span>
                    </div>
                  )
                }
                const mine = msg.sender === 'me'
                const liked = msg.reaction === '❤️'
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`group relative flex items-end gap-1.5 ${
                      mine ? 'flex-row-reverse justify-start' : 'flex-row justify-start'
                    } ${msg.reaction ? 'mb-3' : ''}`}
                  >
                    <div className="relative max-w-[78%]">
                      <div
                        onDoubleClick={() => onToggleReaction?.(activeMatch.profileId, msg.id, '❤️')}
                        className={`overflow-hidden rounded-2xl text-[13.5px] leading-relaxed shadow-2xs select-text ${
                          mine
                            ? 'rounded-br-md text-white'
                            : 'rounded-bl-md bg-white text-[#1F1B18] ring-1 ring-black/6'
                        }`}
                        style={
                          mine
                            ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                            : undefined
                        }
                      >
                        {msg.forwarded && (
                          <div
                            className={`flex items-center gap-1 px-3.5 pt-2 text-[10px] font-semibold italic ${
                              mine ? 'text-white/80' : 'text-[#8B8179]'
                            }`}
                          >
                            <Forward className="h-3 w-3" />
                            Forwarded
                          </div>
                        )}

                        {msg.image && (
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxZoomed(false)
                              setLightboxMsg(msg)
                            }}
                            aria-label="Open photo preview"
                            className="group/img relative block w-full cursor-zoom-in overflow-hidden bg-black/5 text-left"
                          >
                            <img
                              src={msg.image}
                              alt="Shared in chat"
                              className="max-h-60 w-full object-cover transition duration-300 group-hover/img:scale-[1.02]"
                            />
                            <span className="pointer-events-none absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#16120F]/55 text-white opacity-90 backdrop-blur-xs transition group-hover/img:bg-[#16120F]/80 sm:opacity-0 sm:group-hover/img:opacity-100">
                              <Maximize2 className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        )}

                        {msg.spot ? (
                          <div className="p-3">
                            <div
                              className={`rounded-xl p-3 ${
                                mine ? 'bg-white/18 text-white' : 'bg-[#FAF6F0] text-[#1F1B18]'
                              }`}
                            >
                              <p className="flex items-center gap-1.5 text-xs font-extrabold">
                                <MapPin className="h-3.5 w-3.5" />
                                {msg.spot.name}
                              </p>
                              <p className={`mt-0.5 text-[11px] ${mine ? 'text-white/85' : 'text-[#6E655E]'}`}>
                                {msg.spot.area} · {msg.spot.note}
                              </p>
                            </div>
                            <p className="mt-2 px-0.5 text-xs font-medium">{msg.text}</p>
                          </div>
                        ) : (
                          <div className="px-4 py-2.5">
                            <p>{msg.text}</p>
                          </div>
                        )}

                        <div
                          className={`flex items-center gap-1 px-4 pb-2 text-[10px] ${
                            mine ? 'justify-end text-white/80' : 'text-[#9A9189]'
                          }`}
                        >
                          <span>{formatMessageTime(msg.timestamp)}</span>
                          {mine && <CheckCheck className="h-3.5 w-3.5" />}
                        </div>
                      </div>

                      {/* Reaction badge */}
                      {msg.reaction && (
                        <button
                          type="button"
                          onClick={() => onToggleReaction?.(activeMatch.profileId, msg.id, msg.reaction)}
                          aria-label="Remove reaction"
                          className={`absolute -bottom-3 ${
                            mine ? 'left-2' : 'right-2'
                          } inline-flex items-center justify-center rounded-full bg-white px-2 py-0.5 text-xs shadow-md ring-1 ring-black/10 transition hover:scale-110`}
                        >
                          {msg.reaction}
                        </button>
                      )}

                      {/* Reaction emoji popover */}
                      <AnimatePresence>
                        {reactionPickerId === msg.id && (
                          <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.92 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 4, scale: 0.92 }}
                            className={`absolute -top-10 z-20 flex items-center gap-0.5 rounded-full bg-white px-1.5 py-1 shadow-xl ring-1 ring-black/10 ${
                              mine ? 'right-0' : 'left-0'
                            }`}
                          >
                            {REACTION_CHOICES.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => {
                                  onToggleReaction?.(activeMatch.profileId, msg.id, em)
                                  setReactionPickerId(null)
                                }}
                                className={`flex h-7 w-7 items-center justify-center rounded-full text-sm transition hover:scale-125 hover:bg-[#FAF6F0] ${
                                  msg.reaction === em ? 'bg-[#F4A922]/20' : ''
                                }`}
                              >
                                {em}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Message action buttons (Like / React / Forward) */}
                    <div className="mb-1 flex shrink-0 items-center gap-1 opacity-85 transition sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => onToggleReaction?.(activeMatch.profileId, msg.id, '❤️')}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          setReactionPickerId((cur) => (cur === msg.id ? null : msg.id))
                        }}
                        aria-label={liked ? 'Unlike message' : 'Like message'}
                        title="Like (double-tap message)"
                        className={`flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-2xs ring-1 ring-black/8 transition hover:scale-110 ${
                          liked ? 'text-[#E05A47]' : 'text-[#8B8179] hover:text-[#E05A47]'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setReactionPickerId((cur) => (cur === msg.id ? null : msg.id))
                        }
                        aria-label="React to message"
                        title="React"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#8B8179] shadow-2xs ring-1 ring-black/8 transition hover:scale-110 hover:text-[#1F1B18]"
                      >
                        <Smile className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => openForwardModal(msg)}
                        aria-label="Forward message"
                        title="Forward"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#8B8179] shadow-2xs ring-1 ring-black/8 transition hover:scale-110 hover:text-[#1F1B18]"
                      >
                        <Forward className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )
              })}

              {typingId === activeMatch.profileId && (
                <div className="flex justify-start">
                  <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-2xs ring-1 ring-black/6">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#9A9189] [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#9A9189] [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-[#9A9189]" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Emoji Picker Popover */}
            <AnimatePresence>
              {emojiOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="mx-3 mb-2 flex flex-wrap gap-1.5 rounded-2xl bg-white p-2.5 shadow-xl ring-1 ring-black/10"
                >
                  {QUICK_EMOJIS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setDraft((d) => d + em)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-lg transition hover:bg-[#FAF6F0]"
                    >
                      {em}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Meetup Spot Picker Popover */}
            <AnimatePresence>
              {spotOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  className="mx-3 mb-2 space-y-1.5 rounded-2xl bg-white p-3 shadow-xl ring-1 ring-black/10"
                >
                  <p className="px-1 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                    Suggest a meetup spot
                  </p>
                  {MEETUP_SPOTS.map((spot) => (
                    <button
                      key={spot.name}
                      type="button"
                      onClick={() => handleSendSpot(spot)}
                      className="flex w-full items-center justify-between rounded-xl bg-[#FAF6F0] px-3 py-2 text-left transition hover:bg-[#F3EDE2]"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#1F1B18]">{spot.name}</p>
                        <p className="text-[10px] text-[#6E655E]">
                          {spot.area} · {spot.note}
                        </p>
                      </div>
                      <MapPin className="h-4 w-4 shrink-0 text-[#DC8E0A]" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="flex shrink-0 items-center gap-1.5 border-t border-black/6 bg-white/95 px-2.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-xs md:p-3"
            >
              <button
                type="button"
                onClick={() => {
                  setEmojiOpen((v) => !v)
                  setSpotOpen(false)
                }}
                aria-label="Emoji picker"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                  emojiOpen ? 'bg-[#F4A922]/20 text-[#B87206]' : 'text-[#6E655E] hover:bg-[#FAF6F0]'
                }`}
              >
                <Smile className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSpotOpen((v) => !v)
                  setEmojiOpen(false)
                }}
                aria-label="Share meetup spot"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                  spotOpen ? 'bg-[#F4A922]/20 text-[#B87206]' : 'text-[#6E655E] hover:bg-[#FAF6F0]'
                }`}
              >
                <MapPin className="h-4.5 w-4.5" />
              </button>

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Send photo"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6E655E] transition hover:bg-[#FAF6F0]"
              >
                <ImagePlus className="h-4.5 w-4.5" />
              </button>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageSend}
                className="hidden"
              />

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Write to ${activeMatch.profile.name}…`}
                className="min-w-0 flex-1 rounded-full bg-[#FAF6F0] px-4 py-2.5 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md transition hover:scale-105 disabled:opacity-40"
                style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
      </div>

      {/* Fullscreen Photo Lightbox Modal */}
      <AnimatePresence>
        {liveLightboxMsg?.image && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setLightboxMsg(null)
              setLightboxZoomed(false)
            }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#120F0C]/92 p-4 backdrop-blur-md"
          >
            {/* Lightbox top bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-4xl items-center justify-between gap-2 text-white"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">
                  {liveLightboxMsg.sender === 'me'
                    ? 'You'
                    : activeMatch?.profile?.name || 'Photo'}
                </p>
                <p className="text-[11px] text-white/65">
                  {formatMessageTime(liveLightboxMsg.timestamp)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLightboxZoomed((z) => !z)}
                  aria-label={lightboxZoomed ? 'Zoom out' : 'Zoom in'}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/14 text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  {lightboxZoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
                </button>
                <a
                  href={liveLightboxMsg.image}
                  download={`conocer-photo-${liveLightboxMsg.id}.jpg`}
                  aria-label="Download photo"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/14 text-white backdrop-blur-xs transition hover:bg-white/25"
                >
                  <Download className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxMsg(null)
                    setLightboxZoomed(false)
                  }}
                  aria-label="Close photo preview"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white backdrop-blur-xs transition hover:bg-white/30"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Image container */}
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto py-4">
              <motion.img
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: lightboxZoomed ? 1.6 : 1, opacity: 1 }}
                exit={{ scale: 0.94, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                onClick={(e) => {
                  e.stopPropagation()
                  setLightboxZoomed((z) => !z)
                }}
                src={liveLightboxMsg.image}
                alt="Expanded chat photo"
                className={`max-h-[76vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl ${
                  lightboxZoomed ? 'cursor-zoom-out' : 'cursor-zoom-in'
                }`}
              />
            </div>

            {/* Bottom actions: Like + Forward */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-3 rounded-full bg-white/12 px-4 py-2 text-white backdrop-blur-md"
            >
              {activeMatch && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleReaction?.(activeMatch.profileId, liveLightboxMsg.id, '❤️')
                  }
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    liveLightboxMsg.reaction === '❤️'
                      ? 'bg-[#E05A47] text-white'
                      : 'bg-white/12 text-white hover:bg-white/22'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${
                      liveLightboxMsg.reaction === '❤️' ? 'fill-current' : ''
                    }`}
                  />
                  {liveLightboxMsg.reaction === '❤️' ? 'Liked' : 'Like photo'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = liveLightboxMsg
                  setLightboxMsg(null)
                  setLightboxZoomed(false)
                  openForwardModal(target)
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/22"
              >
                <Forward className="h-3.5 w-3.5" />
                Forward
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Forward Message Modal */}
      <AnimatePresence>
        {forwardMsg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setForwardMsg(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#181310]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-[#FAF6F0] text-[#1F1B18] shadow-2xl ring-1 ring-black/8 sm:rounded-[28px]"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-black/6 bg-white/85 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Forward className="h-4.5 w-4.5" style={{ color: modeConfig.textAccent }} />
                  <h3 className="font-display text-xl font-semibold">Forward Message</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setForwardMsg(null)}
                  aria-label="Close forward dialog"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF6F0] text-[#6E655E] ring-1 ring-black/8"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Message preview */}
              <div className="shrink-0 border-b border-black/6 bg-white/60 px-5 py-3">
                <div className="flex items-center gap-3 rounded-2xl bg-[#FAF6F0] p-2.5 ring-1 ring-black/6">
                  {forwardMsg.image && (
                    <img
                      src={forwardMsg.image}
                      alt="Preview"
                      className="h-11 w-11 shrink-0 rounded-xl object-cover"
                    />
                  )}
                  <p className="line-clamp-2 text-xs font-medium text-[#3A332D]">
                    {forwardMsg.spot
                      ? `📍 ${forwardMsg.spot.name} — ${forwardMsg.text}`
                      : forwardMsg.text || 'Shared photo'}
                  </p>
                </div>

                <div className="relative mt-3">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9189]" />
                  <input
                    type="text"
                    value={forwardSearch}
                    onChange={(e) => setForwardSearch(e.target.value)}
                    placeholder="Search people to forward to…"
                    className="w-full rounded-full bg-white py-2 pr-4 pl-9 text-xs text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                  />
                </div>
              </div>

              {/* Recipient list */}
              <div className="flex-1 space-y-1.5 overflow-y-auto px-4 py-3">
                {forwardCandidates.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#8B8179]">
                    No members available to forward this message to yet.
                  </p>
                ) : (
                  forwardCandidates.map((person) => {
                    const selected = forwardTargets.includes(person.id)
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => toggleForwardTarget(person.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-2xl p-2.5 text-left transition ${
                          selected
                            ? 'bg-white shadow-xs ring-2 ring-[#F4A922]'
                            : 'bg-white/75 ring-1 ring-black/6 hover:bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full ring-1 ring-black/8">
                            <AvatarImage
                              src={person.photos[0]}
                              name={person.name}
                              fallbackGradient={person.fallbackGradient}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#1F1B18]">
                              {person.name}, {person.age}
                            </p>
                            <p className="truncate text-[10px] text-[#6E655E]">
                              {person.city || 'Member'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ring-1 transition ${
                            selected ? 'border-transparent text-white' : 'border-black/15 bg-[#FAF6F0]'
                          }`}
                          style={selected ? { backgroundColor: modeConfig.accentDeep } : undefined}
                        >
                          {selected && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </button>
                    )
                  })
                )}
              </div>

              <div className="shrink-0 border-t border-black/6 bg-white/85 px-5 py-3.5">
                <button
                  type="button"
                  disabled={forwardTargets.length === 0}
                  onClick={handleConfirmForward}
                  className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-xs font-extrabold shadow-md transition hover:opacity-95 disabled:opacity-40"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  <Forward className="h-4 w-4" />
                  {forwardTargets.length === 0
                    ? 'Select at least 1 person'
                    : `Forward to ${forwardTargets.length} ${
                        forwardTargets.length === 1 ? 'person' : 'people'
                      }`}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
