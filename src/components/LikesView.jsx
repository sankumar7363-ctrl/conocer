import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  BadgeCheck,
  Eye,
  EyeOff,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react'
import { TAP_TYPES, formatDistance } from '../data/profiles'
import AvatarImage from './AvatarImage'

function formatAgo(ts) {
  const mins = Math.max(1, Math.floor((Date.now() - ts) / 60000))
  if (mins < 60) return `${mins}m ago`
  return `${Math.floor(mins / 60)}h ago`
}

export default function LikesView({
  admirers,
  taps,
  profiles,
  hideExactDistance = false,
  modeConfig,
  onLikeBack,
  onPass,
  onMessage,
  onOpenProfile,
}) {
  const [subTab, setSubTab] = useState('taps')
  const [revealed, setRevealed] = useState(true)

  const receivedTaps = taps
    .filter((t) => t.direction === 'received')
    .sort((a, b) => {
      if (a.type === 'superwave' && b.type !== 'superwave') return -1
      if (b.type === 'superwave' && a.type !== 'superwave') return 1
      return b.timestamp - a.timestamp
    })
    .map((t) => ({ ...t, profile: profiles.find((p) => p.id === t.profileId) }))
    .filter((t) => Boolean(t.profile))

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto pb-8 text-[#1F1B18]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Taps &amp; Likes</h2>
          <p className="mt-0.5 text-sm text-[#6E655E]">
            People who tapped you or liked your profile in {modeConfig.label} mode.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-white p-1 shadow-2xs ring-1 ring-black/8">
          <button
            type="button"
            onClick={() => setSubTab('taps')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              subTab === 'taps' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
            }`}
            style={
              subTab === 'taps'
                ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                : undefined
            }
          >
            <Flame className="h-3.5 w-3.5" />
            Taps ({receivedTaps.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('likes')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              subTab === 'likes' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
            }`}
            style={
              subTab === 'likes'
                ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                : undefined
            }
          >
            <Heart className="h-3.5 w-3.5" />
            Likes ({admirers.length})
          </button>
        </div>
      </div>

      {subTab === 'taps' ? (
        receivedTaps.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-[28px] bg-white/85 p-10 text-center ring-1 ring-black/6">
            <Flame className="mb-3 h-10 w-10" style={{ color: modeConfig.textAccent }} />
            <h3 className="font-display text-2xl font-semibold">No taps yet</h3>
            <p className="mt-1 max-w-xs text-sm text-[#6E655E]">
              Send a 🔥 or 👋 tap from the Nearby Grid to break the ice.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {receivedTaps.map((tap, idx) => {
              const meta = TAP_TYPES.find((t) => t.id === tap.type) || TAP_TYPES[0]
              const isSuper = tap.type === 'superwave'
              return (
                <motion.div
                  key={tap.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 shadow-2xs transition ${
                    isSuper
                      ? 'bg-gradient-to-r from-[#F4A922]/18 via-white to-[#E05A47]/10 ring-2 ring-[#F4A922]'
                      : 'bg-white ring-1 ring-black/6 hover:ring-black/15'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenProfile(tap.profile)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl ring-1 ring-black/8">
                      <AvatarImage
                        src={tap.profile.photos[0]}
                        name={tap.profile.name}
                        fallbackGradient={tap.profile.fallbackGradient}
                        className="h-full w-full"
                      />
                      <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs shadow-sm ring-1 ring-black/8">
                        {meta.emoji}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-[#1F1B18]">
                          {tap.profile.name}, {tap.profile.age}
                        </span>
                        {tap.profile.verified && (
                          <BadgeCheck className="h-4 w-4 shrink-0 fill-[#F4A922] text-[#1F1B18]" />
                        )}
                        {isSuper && (
                          <span className="rounded-full bg-[#F4A922] px-2 py-0.5 text-[9px] font-black tracking-wider text-white uppercase">
                            SuperWave
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#6E655E]">
                        Sent you a <strong className="text-[#1F1B18]">{meta.label}</strong> tap ·{' '}
                        {formatAgo(tap.timestamp)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-[#8B8179]">
                        <MapPin className="h-3 w-3" style={{ color: modeConfig.textAccent }} />
                        {formatDistance(tap.profile.distanceMeters, tap.profile.distanceKm, hideExactDistance)} away
                        {tap.profile.pronouns ? ` · ${tap.profile.pronouns}` : ''}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onMessage(tap.profile)}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-xs font-bold shadow-sm transition hover:opacity-95"
                    style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                  >
                    <MessageCircle className="h-3.5 w-3.5 fill-current" />
                    Reply
                  </button>
                </motion.div>
              )
            })}
          </div>
        )
      ) : (
        <>
          {admirers.length > 0 && (
            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setRevealed((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#1F1B18] shadow-2xs ring-1 ring-black/8 hover:bg-[#F3EDE2]"
              >
                {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {revealed ? 'Blur preview' : 'Reveal all'}
              </button>
            </div>
          )}

          {admirers.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-[28px] bg-white/85 p-10 text-center ring-1 ring-black/6">
              <Sparkles className="mb-3 h-10 w-10" style={{ color: modeConfig.textAccent }} />
              <h3 className="font-display text-2xl font-semibold">All caught up!</h3>
              <p className="mt-1 max-w-xs text-sm text-[#6E655E]">
                Check the Nearby Grid to connect directly with people around you.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {admirers.map((profile, idx) => (
                <motion.div
                  key={profile.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="group relative overflow-hidden rounded-[24px] bg-white shadow-[0_14px_34px_-20px_rgba(31,27,24,0.28)] ring-1 ring-black/6"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden">
                    <AvatarImage
                      src={profile.photos[0]}
                      name={profile.name}
                      fallbackGradient={profile.fallbackGradient}
                      className={`h-full w-full transition duration-500 ${
                        revealed ? 'group-hover:scale-105' : 'scale-110 blur-xl'
                      }`}
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#16120F]/92 via-[#16120F]/40 to-transparent" />

                    <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                      <div className="flex items-center gap-1">
                        <h3 className="font-display truncate text-lg font-semibold">
                          {revealed ? profile.name : 'Someone'}, {profile.age}
                        </h3>
                        {profile.verified && revealed && (
                          <BadgeCheck className="h-4 w-4 shrink-0 fill-[#F4A922] text-[#16120F]" />
                        )}
                      </div>
                      <p className="text-[11px] text-white/80">
                        {formatDistance(profile.distanceMeters, profile.distanceKm, hideExactDistance)} away
                      </p>

                      <div className="mt-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPass(profile.id)}
                          className="flex h-8 flex-1 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md hover:bg-white/30"
                          aria-label="Pass"
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLikeBack(profile.id)}
                          className="flex h-8 flex-[1.6] items-center justify-center gap-1 rounded-full text-xs font-bold shadow-sm transition hover:opacity-95"
                          style={{
                            backgroundColor: modeConfig.accentDeep,
                            color: modeConfig.accentInk,
                          }}
                        >
                          <Heart className="h-3 w-3 fill-current" />
                          Match
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
