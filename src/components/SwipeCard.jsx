import { useState, useEffect } from 'react'
import { motion, useMotionValue, useTransform } from 'framer-motion'
import {
  BadgeCheck,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Heart,
  MapPin,
  MessageCircle,
  Ruler,
  Sparkles,
  X,
} from 'lucide-react'
import { formatDistance } from '../data/profiles'
import AvatarImage from './AvatarImage'

export default function SwipeCard({
  profile,
  userInterests = [],
  hideExactDistance = false,
  modeConfig,
  isTop = false,
  stackIndex = 0,
  exitDirection = null,
  onSwipe,
}) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const [expanded, setExpanded] = useState(false)

  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14])
  const likeOpacity = useTransform(x, [24, 120], [0, 1])
  const nopeOpacity = useTransform(x, [-24, -120], [0, 1])
  const superOpacity = useTransform(y, [-24, -110], [0, 1])

  useEffect(() => {
    setPhotoIdx(0)
    setExpanded(false)
    x.set(0)
    y.set(0)
  }, [profile.id, x, y])

  useEffect(() => {
    if (!isTop) return
    const handleKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.code === 'Space') {
        e.preventDefault()
        setPhotoIdx((prev) => (prev + 1) % profile.photos.length)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isTop, profile.photos.length])

  const sharedInterests = profile.interests.filter((i) => userInterests.includes(i))

  const handleDragEnd = (_, info) => {
    if (expanded) return
    if (info.offset.x > 110 || info.velocity.x > 550) {
      onSwipe('right')
    } else if (info.offset.x < -110 || info.velocity.x < -550) {
      onSwipe('left')
    } else if (info.offset.y < -115 || info.velocity.y < -550) {
      onSwipe('super')
    }
  }

  const handlePhotoTap = (e) => {
    if (profile.photos.length <= 1) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    if (clickX < rect.width * 0.38) {
      setPhotoIdx((p) => (p - 1 + profile.photos.length) % profile.photos.length)
    } else {
      setPhotoIdx((p) => (p + 1) % profile.photos.length)
    }
  }

  const animateExit =
    exitDirection === 'right'
      ? { x: 520, y: -30, rotate: 20, opacity: 0 }
      : exitDirection === 'left'
        ? { x: -520, y: -30, rotate: -20, opacity: 0 }
        : exitDirection === 'super'
          ? { x: 0, y: -560, rotate: 0, opacity: 0, scale: 0.92 }
          : {
              scale: 1 - stackIndex * 0.045,
              y: stackIndex * 12,
              opacity: stackIndex > 2 ? 0 : 1 - stackIndex * 0.14,
              x: 0,
              rotate: 0,
            }

  return (
    <motion.div
      style={{
        x: isTop ? x : 0,
        y: isTop ? y : 0,
        rotate: isTop ? rotate : 0,
        zIndex: 20 - stackIndex,
        transformOrigin: '50% 80%',
      }}
      initial={{ scale: 0.94, opacity: 0, y: 18 }}
      animate={animateExit}
      exit={
        exitDirection === 'left'
          ? { x: -540, rotate: -22, opacity: 0 }
          : exitDirection === 'super'
            ? { y: -560, opacity: 0 }
            : { x: 540, rotate: 22, opacity: 0 }
      }
      transition={{ type: 'spring', stiffness: 280, damping: 24 }}
      drag={isTop && !expanded ? true : false}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      className={`absolute inset-0 flex flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_-20px_rgba(31,27,24,0.28)] ring-1 ring-black/6 ${
        isTop && !expanded ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {profile.photos.length > 1 && (
        <div className="pointer-events-none absolute top-3 right-3 left-3 z-30 flex gap-1.5">
          {profile.photos.map((_, idx) => (
            <div key={idx} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35 backdrop-blur-xs">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: idx <= photoIdx ? '100%' : '0%', opacity: idx === photoIdx ? 1 : 0.45 }}
              />
            </div>
          ))}
        </div>
      )}

      {isTop && (
        <>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="pointer-events-none absolute top-14 left-5 z-30 -rotate-12 rounded-2xl border-4 border-[#2F7D63] bg-white/92 px-4 py-1.5 text-2xl font-extrabold tracking-wider text-[#2F7D63] shadow-lg"
          >
            LIKE
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="pointer-events-none absolute top-14 right-5 z-30 rotate-12 rounded-2xl border-4 border-[#E05A47] bg-white/92 px-4 py-1.5 text-2xl font-extrabold tracking-wider text-[#E05A47] shadow-lg"
          >
            NOPE
          </motion.div>
          <motion.div
            style={{ opacity: superOpacity }}
            className="pointer-events-none absolute bottom-32 left-1/2 z-30 -translate-x-1/2 rounded-2xl border-4 border-[#F4A922] bg-white/95 px-5 py-1.5 text-xl font-extrabold tracking-wider text-[#B87206] shadow-xl"
          >
            SPARK
          </motion.div>
        </>
      )}

      <div className={`relative flex-1 ${expanded ? 'overflow-y-auto' : 'overflow-hidden'}`}>
        <div
          onClick={handlePhotoTap}
          className={`relative w-full overflow-hidden ${expanded ? 'h-[58%] min-h-[290px]' : 'h-full'}`}
        >
          <AvatarImage
            src={profile.photos[photoIdx]}
            name={profile.name}
            fallbackGradient={profile.fallbackGradient}
            className="h-full w-full transition-transform duration-500"
          />

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#16120F]/92 via-[#16120F]/46 to-transparent" />

          <div className="pointer-events-none absolute top-7 left-4 z-20 flex flex-wrap items-center gap-1.5">
            {profile.online && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16120F]/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-online" />
                Online
              </span>
            )}
            {profile.rightNowStatus && (
              <span
                className="rounded-full px-2.5 py-1 text-[11px] font-bold shadow-sm backdrop-blur-md"
                style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
              >
                {profile.rightNowStatus}
              </span>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 p-5 text-white">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-display truncate text-3xl font-semibold tracking-tight">
                    {profile.name}
                    <span className="ml-2 font-sans text-2xl font-normal text-white/90">
                      {profile.age}
                    </span>
                  </h2>
                  {profile.verified && (
                    <BadgeCheck className="h-6 w-6 shrink-0 fill-[#F4A922] text-[#16120F]" />
                  )}
                </div>

                {/* Pronouns & orientation chips */}
                {(profile.pronouns || profile.orientation) && (
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {profile.pronouns && (
                      <span className="rounded-full bg-white/18 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                        {profile.pronouns}
                      </span>
                    )}
                    {profile.orientation && profile.orientation !== 'Prefer not to say' && (
                      <span className="rounded-full bg-[#F4A922]/28 px-2 py-0.5 text-[10px] font-bold text-[#FFE39F] backdrop-blur-md">
                        {profile.orientation}
                      </span>
                    )}
                    {profile.relationshipStyle && profile.relationshipStyle !== 'Prefer not to say' && (
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur-md">
                        {profile.relationshipStyle}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5 opacity-80" />
                    {profile.role}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#F4A922]" />
                    {formatDistance(profile.distanceMeters, profile.distanceKm, hideExactDistance)} away
                  </span>
                </div>

                {!expanded && (
                  <p className="mt-2 line-clamp-2 text-[13.5px] leading-snug text-white/90">
                    {profile.bio}
                  </p>
                )}

                {!expanded && sharedInterests.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sharedInterests.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setExpanded((v) => !v)
                }}
                aria-label={expanded ? 'Collapse profile' : 'View full profile'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-md transition hover:scale-105 hover:bg-white/30"
              >
                {expanded ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {expanded && (
          <div className="space-y-4 bg-[#FAF6F0] p-5 pb-8 text-[#1F1B18]">
            <p className="text-[14px] leading-relaxed text-[#3A332D]">{profile.bio}</p>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#4A423B] ring-1 ring-black/6">
                <Heart className="h-3.5 w-3.5 text-[#E05A47]" />
                {profile.intent}
              </span>
              {profile.height && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-[#4A423B] ring-1 ring-black/6">
                  <Ruler className="h-3.5 w-3.5 text-[#6E655E]" />
                  {profile.height}
                </span>
              )}
            </div>

            {profile.openingMove && (
              <div
                className="rounded-2xl p-4 ring-1 ring-black/6"
                style={{ backgroundColor: modeConfig.accentSoft }}
              >
                <div
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase"
                  style={{ color: modeConfig.textAccent }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Opening Move
                </div>
                <p className="font-display text-base font-medium text-[#1F1B18]">
                  “{profile.openingMove}”
                </p>
              </div>
            )}

            {profile.prompts?.map((prompt, i) => (
              <div key={i} className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-black/6">
                <p className="text-[11px] font-semibold tracking-wider text-[#6E655E] uppercase">
                  {prompt.question}
                </p>
                <p className="font-display mt-1.5 text-[17px] leading-snug text-[#1F1B18]">
                  {prompt.answer}
                </p>
              </div>
            ))}

            <div>
              <p className="mb-2 text-[11px] font-semibold tracking-wider text-[#6E655E] uppercase">
                Interests
              </p>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((tag) => {
                  const isShared = userInterests.includes(tag)
                  return (
                    <span
                      key={tag}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        isShared ? 'text-white shadow-xs' : 'bg-white text-[#4A423B] ring-1 ring-black/8'
                      }`}
                      style={isShared ? { backgroundColor: modeConfig.accentDeep } : undefined}
                    >
                      {tag}
                    </span>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onSwipe('left')}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#E05A47] shadow-md ring-1 ring-black/6 transition hover:scale-105"
                aria-label="Pass"
              >
                <X className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onSwipe('super')}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#DC8E0A] shadow-md ring-1 ring-black/6 transition hover:scale-105"
                aria-label="Super Spark"
              >
                <Sparkles className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onSwipe('right')}
                className="flex h-12 w-12 items-center justify-center rounded-full text-white shadow-md transition hover:scale-105"
                style={{ backgroundColor: modeConfig.accentDeep }}
                aria-label="Like"
              >
                <Heart className="h-5 w-5 fill-current" />
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
