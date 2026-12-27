import { motion } from 'framer-motion'
import {
  BadgeCheck,
  Flame,
  LocateFixed,
  MapPin,
  RefreshCw,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react'
import { formatDistance } from '../data/profiles'
import AvatarImage from './AvatarImage'

const QUICK_FILTERS = [
  { id: 'all', label: 'Nearby' },
  { id: 'online', label: 'Online', dot: true },
  { id: 'fresh', label: 'Fresh' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'tapped', label: 'Tapped You' },
]

export default function NearbyGrid({
  profiles,
  quickFilter,
  favorites,
  sentTaps,
  receivedTapMap,
  hideExactDistance = false,
  userLocation,
  locating = false,
  refreshing = false,
  isLiveUser = false,
  modeConfig,
  onQuickFilterChange,
  onEnableLocation,
  onRefreshProfiles,
  onShareApp,
  onOpenProfile,
  onQuickTap,
  onToggleFavorite,
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Quick proximity filter chips */}
      <div className="no-scrollbar mb-3 flex shrink-0 items-center gap-2 overflow-x-auto pb-1">
        {QUICK_FILTERS.map((chip) => {
          const active = quickFilter === chip.id
          return (
            <button
              key={chip.id}
              type="button"
              onClick={() => onQuickFilterChange(chip.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide transition ${
                active
                  ? 'shadow-sm'
                  : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:bg-[#F3EDE2] hover:text-[#1F1B18]'
              }`}
              style={
                active
                  ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                  : undefined
              }
            >
              {chip.dot && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    active ? 'bg-white' : 'bg-[#2F7D63] animate-online'
                  }`}
                />
              )}
              {chip.id === 'fresh' && <Sparkles className="h-3 w-3" />}
              {chip.id === 'favorites' && <Star className="h-3 w-3" />}
              {chip.id === 'tapped' && <Flame className="h-3 w-3" />}
              {chip.label}
            </button>
          )
        })}

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          {onRefreshProfiles && (
            <button
              type="button"
              onClick={onRefreshProfiles}
              disabled={refreshing}
              aria-label="Refresh profiles"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4A423B] ring-1 ring-black/8 transition hover:bg-[#F3EDE2] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          )}
          {onEnableLocation && (
            <button
              type="button"
              onClick={onEnableLocation}
              disabled={locating}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                userLocation?.source === 'gps'
                  ? 'bg-[#2F7D63]/14 text-[#2F7D63] ring-1 ring-[#2F7D63]/25'
                  : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:bg-[#F3EDE2]'
              }`}
            >
              <LocateFixed className={`h-3.5 w-3.5 ${locating ? 'animate-spin' : ''}`} />
              {locating
                ? 'Locating…'
                : userLocation?.source === 'gps'
                  ? `GPS Active · ${profiles.length}`
                  : 'Use Live GPS'}
            </button>
          )}
        </div>
      </div>

      {/* Dense warm photo tile grid */}
      <div className="flex-1 overflow-y-auto pr-0.5 pb-6">
        {profiles.length === 0 ? (
          <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-[28px] bg-white/85 p-8 text-center ring-1 ring-black/6">
            <Zap className="mb-3 h-8 w-8" style={{ color: modeConfig.textAccent }} />
            <h3 className="font-display text-xl font-semibold text-[#1F1B18]">
              {isLiveUser && quickFilter === 'all'
                ? 'You’re one of the first nearby'
                : 'No profiles match this filter'}
            </h3>
            <p className="mt-1 max-w-xs text-xs text-[#6E655E]">
              {isLiveUser && quickFilter === 'all'
                ? 'As more people join Conocer in your area, their profiles will appear here automatically.'
                : 'Switch back to Nearby or widen your filters to see everyone around you.'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {quickFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => onQuickFilterChange('all')}
                  className="rounded-full px-5 py-2 text-xs font-extrabold shadow-sm transition hover:opacity-92"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  Show everyone nearby
                </button>
              )}
              {isLiveUser && onShareApp && (
                <button
                  type="button"
                  onClick={onShareApp}
                  className="rounded-full px-5 py-2 text-xs font-extrabold shadow-sm transition hover:opacity-92"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  Invite friends
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 md:grid-cols-4 md:gap-2.5 lg:grid-cols-5">
            {profiles.map((profile, idx) => {
              const isFav = favorites.includes(profile.id)
              const hasSentTap = sentTaps.includes(profile.id)
              const receivedTap = receivedTapMap[profile.id]

              return (
                <motion.div
                  key={profile.id}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: Math.min(idx * 0.025, 0.2), duration: 0.2 }}
                  onClick={() => onOpenProfile(profile)}
                  className="group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-2xl bg-[#EAE2D6] shadow-[0_8px_24px_-14px_rgba(31,27,24,0.32)] ring-1 ring-black/6 transition hover:-translate-y-0.5 hover:shadow-lg"
                >
                  <AvatarImage
                    src={profile.photos[0]}
                    name={profile.name}
                    fallbackGradient={profile.fallbackGradient}
                    className="h-full w-full transition duration-500 group-hover:scale-105"
                  />

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#16120F]/92 via-[#16120F]/42 to-transparent" />

                  {/* Top-left badges */}
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    {profile.isFresh && (
                      <span
                        className="rounded-md px-1.5 py-0.5 text-[9px] font-black tracking-wider uppercase shadow-sm"
                        style={{
                          backgroundColor: modeConfig.accentDeep,
                          color: modeConfig.accentInk,
                        }}
                      >
                        NEW
                      </span>
                    )}
                    {receivedTap && !profile.isFresh && (
                      <span className="rounded-md bg-[#16120F]/70 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-xs">
                        {receivedTap === 'flame'
                          ? '🔥'
                          : receivedTap === 'wave'
                            ? '👋'
                            : receivedTap === 'superwave'
                              ? '🌊'
                              : '⚡'}
                      </span>
                    )}
                  </div>

                  {/* Top-right favorite star toggle */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleFavorite(profile.id)
                    }}
                    aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                    className={`absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full backdrop-blur-md transition ${
                      isFav
                        ? 'bg-[#F4A922] text-[#1F1B18] shadow-xs'
                        : 'bg-[#16120F]/45 text-white/85 opacity-0 group-hover:opacity-100 sm:opacity-80'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {/* Bottom identity + distance + quick tap */}
                  <div className="absolute inset-x-0 bottom-0 p-2.5 text-white">
                    <div className="flex min-w-0 items-center gap-1.5">
                      {profile.online && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                      )}
                      <span className="truncate text-[12px] font-extrabold sm:text-[13px]">
                        {profile.name}
                      </span>
                      {profile.verified && (
                        <BadgeCheck className="hidden h-3.5 w-3.5 shrink-0 fill-[#F4A922] text-[#16120F] sm:block" />
                      )}
                    </div>

                    <div className="mt-0.5 flex items-center justify-between gap-1">
                      <span className="truncate text-[10px] font-semibold text-white/80">
                        {profile.age} · {formatDistance(profile.distanceMeters, profile.distanceKm, hideExactDistance)}
                      </span>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onQuickTap(profile, 'flame')
                        }}
                        aria-label={`Tap ${profile.name}`}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full backdrop-blur-xs transition ${
                          hasSentTap
                            ? 'bg-[#F4A922] text-[#1F1B18]'
                            : 'bg-white/20 text-white hover:bg-[#F4A922] hover:text-[#1F1B18]'
                        }`}
                      >
                        <Flame className={`h-3 w-3 ${hasSentTap ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
