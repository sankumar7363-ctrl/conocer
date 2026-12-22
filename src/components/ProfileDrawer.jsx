import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgeCheck,
  Ban,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Flag,
  Flame,
  MapPin,
  MessageCircle,
  Phone,
  Ruler,
  Share2,
  Star,
  Video,
  Waves,
  X,
} from 'lucide-react'
import { TAP_TYPES, formatDistance } from '../data/profiles'
import AvatarImage from './AvatarImage'

export default function ProfileDrawer({
  profile,
  isFavorite,
  sentTapType,
  superWavesLeft = 3,
  userInterests = [],
  hideExactDistance = false,
  modeConfig,
  onClose,
  onMessage,
  onStartCall,
  onTap,
  onSuperWave,
  onToggleFavorite,
  onBlock,
  onReport,
  onShare,
}) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const [tapPickerOpen, setTapPickerOpen] = useState(false)

  useEffect(() => {
    setPhotoIdx(0)
    setTapPickerOpen(false)
  }, [profile?.id])

  return (
    <AnimatePresence>
      {profile && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#181310]/65 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: 40, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 30, scale: 0.97, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#FAF6F0] text-[#1F1B18] shadow-2xl ring-1 ring-black/10 sm:rounded-[28px]"
          >
            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto">
              <div className="relative aspect-[4/4.4] w-full bg-[#EAE2D6]">
                <AvatarImage
                  src={profile.photos[photoIdx]}
                  name={profile.name}
                  fallbackGradient={profile.fallbackGradient}
                  className="h-full w-full"
                />

                {profile.photos.length > 1 && (
                  <div className="pointer-events-none absolute top-3 right-14 left-3 flex gap-1.5">
                    {profile.photos.map((_, idx) => (
                      <div key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                        <div
                          className="h-full rounded-full bg-white transition-all"
                          style={{ width: idx === photoIdx ? '100%' : '0%' }}
                        />
                      </div>
                    ))}
                  </div>
                )}

                {profile.photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPhotoIdx((p) => (p - 1 + profile.photos.length) % profile.photos.length)
                      }
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#16120F]/55 text-white backdrop-blur-xs hover:bg-[#16120F]/80"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPhotoIdx((p) => (p + 1) % profile.photos.length)}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-[#16120F]/55 text-white backdrop-blur-xs hover:bg-[#16120F]/80"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close profile"
                  className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#16120F]/60 text-white backdrop-blur-md transition hover:bg-[#16120F]"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#16120F]/92 via-[#16120F]/48 to-transparent" />

                <div className="absolute inset-x-0 bottom-0 p-5 pb-4 text-white">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16120F]/60 px-2.5 py-1 text-[11px] font-bold backdrop-blur-md">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          profile.online ? 'bg-emerald-400 animate-online' : 'bg-white/40'
                        }`}
                      />
                      {profile.lastActive}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#16120F]/60 px-2.5 py-1 text-[11px] font-bold backdrop-blur-md">
                      <MapPin className="h-3 w-3 text-[#F4A922]" />
                      {formatDistance(profile.distanceMeters, profile.distanceKm, hideExactDistance)} away
                    </span>
                    {profile.rightNowStatus && (
                      <span
                        className="rounded-full px-2.5 py-1 text-[11px] font-extrabold shadow-xs"
                        style={{
                          backgroundColor: modeConfig.accentDeep,
                          color: modeConfig.accentInk,
                        }}
                      >
                        {profile.rightNowStatus}
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-3xl font-semibold tracking-tight">
                      {profile.name}
                      <span className="ml-2 font-sans text-2xl font-normal text-white/85">
                        {profile.age}
                      </span>
                    </h2>
                    {profile.verified && (
                      <BadgeCheck className="h-6 w-6 fill-[#F4A922] text-[#16120F]" />
                    )}
                  </div>

                  {/* Inclusive Pronouns & Orientation */}
                  {(profile.pronouns || profile.orientation) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {profile.pronouns && (
                        <span className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-bold text-white backdrop-blur-md">
                          {profile.pronouns}
                        </span>
                      )}
                      {profile.gender && profile.gender !== 'Prefer not to say' && (
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/90 backdrop-blur-md">
                          {profile.gender}
                        </span>
                      )}
                      {profile.orientation && profile.orientation !== 'Prefer not to say' && (
                        <span className="rounded-full bg-[#F4A922]/28 px-2.5 py-0.5 text-[11px] font-bold text-[#FFE39F] backdrop-blur-md">
                          {profile.orientation}
                        </span>
                      )}
                      {profile.relationshipStyle && profile.relationshipStyle !== 'Prefer not to say' && (
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-white/95 backdrop-blur-md">
                          {profile.relationshipStyle}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Profile content */}
              <div className="space-y-4 p-5">
                <p className="text-[14px] leading-relaxed text-[#3A332D]">{profile.bio}</p>

                <div className="flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#4A423B] ring-1 ring-black/6">
                    <Briefcase className="h-3.5 w-3.5 text-[#6E655E]" />
                    {profile.role}
                  </span>
                  {profile.height && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#4A423B] ring-1 ring-black/6">
                      <Ruler className="h-3.5 w-3.5 text-[#6E655E]" />
                      {profile.height}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#4A423B] ring-1 ring-black/6">
                    <MapPin className="h-3.5 w-3.5 text-[#6E655E]" />
                    {profile.city}
                  </span>
                </div>

                {profile.lookingFor?.length > 0 && (
                  <div>
                    <p className="mb-2 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                      Looking for
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {profile.lookingFor.map((item) => (
                        <span
                          key={item}
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: modeConfig.accentSoft,
                            color: modeConfig.textAccent,
                          }}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {profile.openingMove && (
                  <div
                    className="rounded-2xl p-4 ring-1 ring-black/6"
                    style={{ backgroundColor: modeConfig.accentSoft }}
                  >
                    <p
                      className="text-[10px] font-bold tracking-widest uppercase"
                      style={{ color: modeConfig.textAccent }}
                    >
                      Opening Move
                    </p>
                    <p className="font-display mt-1 text-base font-medium text-[#1F1B18]">
                      “{profile.openingMove}”
                    </p>
                  </div>
                )}

                {profile.prompts?.map((p, i) => (
                  <div key={i} className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-black/6">
                    <p className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                      {p.question}
                    </p>
                    <p className="font-display mt-1 text-[16px] leading-snug text-[#1F1B18]">
                      {p.answer}
                    </p>
                  </div>
                ))}

                <div>
                  <p className="mb-2 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                    Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.interests.map((tag) => {
                      const shared = userInterests.includes(tag)
                      return (
                        <span
                          key={tag}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            shared ? '' : 'bg-white text-[#4A423B] ring-1 ring-black/8'
                          }`}
                          style={
                            shared
                              ? {
                                  backgroundColor: modeConfig.accentDeep,
                                  color: modeConfig.accentInk,
                                }
                              : undefined
                          }
                        >
                          {tag}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {/* SuperWave priority button */}
                {onSuperWave && (
                  <button
                    type="button"
                    onClick={() => onSuperWave(profile)}
                    disabled={sentTapType === 'superwave' || superWavesLeft <= 0}
                    className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left shadow-sm ring-1 transition hover:opacity-95 disabled:opacity-55"
                    style={{
                      background:
                        sentTapType === 'superwave'
                          ? 'rgba(47, 125, 99, 0.14)'
                          : 'linear-gradient(135deg, #F4A922 0%, #E05A47 100%)',
                      color: sentTapType === 'superwave' ? '#1E5341' : '#FFFFFF',
                      borderColor: 'transparent',
                    }}
                  >
                    <span className="flex items-center gap-2.5">
                      <Waves className="h-5 w-5" />
                      <span>
                        <span className="block text-sm font-extrabold">
                          {sentTapType === 'superwave'
                            ? 'SuperWave Sent!'
                            : 'Send a SuperWave'}
                        </span>
                        <span className="block text-[11px] opacity-90">
                          {sentTapType === 'superwave'
                            ? `${profile.name} will see you at the top`
                            : 'Stand out instantly with a priority wave'}
                        </span>
                      </span>
                    </span>
                    <span className="rounded-full bg-white/25 px-2.5 py-1 text-[10px] font-black backdrop-blur-xs">
                      {superWavesLeft} left
                    </span>
                  </button>
                )}

                <div className="flex items-center justify-between gap-4 border-t border-black/8 pt-3 text-xs font-semibold text-[#6E655E]">
                  {onShare ? (
                    <button
                      type="button"
                      onClick={() => onShare(profile)}
                      className="inline-flex items-center gap-1.5 text-[#1F1B18] transition hover:opacity-75"
                    >
                      <Share2 className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
                      Share profile
                    </button>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onReport(profile)}
                      className="inline-flex items-center gap-1.5 transition hover:text-[#1F1B18]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                    <button
                      type="button"
                      onClick={() => onBlock(profile)}
                      className="inline-flex items-center gap-1.5 text-[#E05A47] transition hover:text-red-700"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Block
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky bottom action bar */}
            <div className="relative border-t border-black/8 bg-white/95 p-3 backdrop-blur-md">
              <AnimatePresence>
                {tapPickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.94 }}
                    className="absolute right-4 bottom-[72px] left-4 flex items-center justify-around rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/10"
                  >
                    {TAP_TYPES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onTap(profile, t.id)
                          setTapPickerOpen(false)
                        }}
                        className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-bold text-[#1F1B18] transition hover:bg-[#FAF6F0] ${
                          sentTapType === t.id ? 'bg-[#F4A922]/18 ring-1 ring-[#F4A922]' : ''
                        }`}
                      >
                        <span className="text-xl">{t.emoji}</span>
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(profile.id)}
                  aria-label="Toggle favorite"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 transition ${
                    isFavorite
                      ? 'bg-[#F4A922]/20 text-[#B87206] ring-[#F4A922]'
                      : 'bg-[#FAF6F0] text-[#6E655E] ring-black/8 hover:text-[#1F1B18]'
                  }`}
                >
                  <Star className={`h-4.5 w-4.5 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onTap(profile, 'flame')}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    setTapPickerOpen((v) => !v)
                  }}
                  aria-label="Send tap"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-1 transition ${
                    sentTapType
                      ? 'bg-[#F4A922]/20 text-[#B87206] ring-[#F4A922]'
                      : 'bg-[#FAF6F0] text-[#1F1B18] ring-black/8 hover:bg-[#F3EDE2]'
                  }`}
                >
                  <Flame className={`h-4.5 w-4.5 ${sentTapType ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => onStartCall?.(profile, 'audio')}
                  aria-label="Voice call"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] text-[#2F7D63] ring-1 ring-black/8 transition hover:bg-[#F3EDE2]"
                >
                  <Phone className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onStartCall?.(profile, 'video')}
                  aria-label="Video call"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FAF6F0] text-[#DC8E0A] ring-1 ring-black/8 transition hover:bg-[#F3EDE2]"
                >
                  <Video className="h-4.5 w-4.5" />
                </button>

                <button
                  type="button"
                  onClick={() => onMessage(profile)}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-sm font-bold shadow-md transition hover:opacity-95 active:scale-[0.98]"
                  style={{
                    backgroundColor: modeConfig.accentDeep,
                    color: modeConfig.accentInk,
                  }}
                >
                  <MessageCircle className="h-4 w-4 fill-current" />
                  Chat
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
