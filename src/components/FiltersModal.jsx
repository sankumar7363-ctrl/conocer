import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, Globe, SlidersHorizontal, X } from 'lucide-react'
import {
  ALL_INTERESTS,
  ORIENTATION_OPTIONS,
  RELATIONSHIP_STYLES,
  SHOW_ME_OPTIONS,
} from '../data/profiles'

export default function FiltersModal({
  open,
  filters,
  modeConfig,
  matchCount,
  onChange,
  onReset,
  onClose,
}) {
  const toggleInterest = (tag) => {
    const exists = filters.interests.includes(tag)
    onChange({
      ...filters,
      interests: exists
        ? filters.interests.filter((t) => t !== tag)
        : [...filters.interests, tag],
    })
  }

  const toggleShowMe = (id) => {
    if (id === 'everyone') {
      onChange({ ...filters, showMe: ['everyone'] })
      return
    }
    const current = (filters.showMe || ['everyone']).filter((v) => v !== 'everyone')
    const exists = current.includes(id)
    const next = exists ? current.filter((v) => v !== id) : [...current, id]
    onChange({ ...filters, showMe: next.length === 0 ? ['everyone'] : next })
  }

  const toggleOrientation = (val) => {
    const current = filters.orientations || []
    const exists = current.includes(val)
    onChange({
      ...filters,
      orientations: exists ? current.filter((v) => v !== val) : [...current, val],
    })
  }

  const toggleRelationshipStyle = (val) => {
    const current = filters.relationshipStyles || []
    const exists = current.includes(val)
    onChange({
      ...filters,
      relationshipStyles: exists ? current.filter((v) => v !== val) : [...current, val],
    })
  }

  const showMeList = filters.showMe || ['everyone']
  const orientationsList = filters.orientations || []
  const relationshipStylesList = filters.relationshipStyles || []

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#181310]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[88vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#FAF6F0] p-6 text-[#1F1B18] shadow-2xl ring-1 ring-black/8 sm:rounded-[28px]"
          >
            <div className="mb-4 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5" style={{ color: modeConfig.textAccent }} />
                <h3 className="font-display text-2xl font-semibold">Filters</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#6E655E] ring-1 ring-black/8 hover:text-[#1F1B18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto pr-1">
              {/* Show Me (inclusive gender filter) */}
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-[#6E655E] uppercase">
                  Show Me
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SHOW_ME_OPTIONS.map((opt) => {
                    const active = showMeList.includes(opt.id)
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleShowMe(opt.id)}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          active
                            ? 'text-white shadow-xs'
                            : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:ring-black/20'
                        }`}
                        style={
                          active
                            ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                            : undefined
                        }
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Orientation filter */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold tracking-wider text-[#6E655E] uppercase">
                    Orientation
                  </p>
                  <span className="text-[11px] font-medium text-[#8B8179]">
                    {orientationsList.length === 0 ? 'All welcome' : `${orientationsList.length} selected`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ORIENTATION_OPTIONS.filter((o) => o !== 'Prefer not to say').map((o) => {
                    const active = orientationsList.includes(o)
                    return (
                      <button
                        key={o}
                        type="button"
                        onClick={() => toggleOrientation(o)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'text-white shadow-xs'
                            : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:ring-black/20'
                        }`}
                        style={
                          active
                            ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                            : undefined
                        }
                      >
                        {o}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Relationship Style filter */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold tracking-wider text-[#6E655E] uppercase">
                    Relationship Style
                  </p>
                  <span className="text-[11px] font-medium text-[#8B8179]">
                    {relationshipStylesList.length === 0 ? 'Any style' : `${relationshipStylesList.length} selected`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {RELATIONSHIP_STYLES.filter((r) => r !== 'Prefer not to say').map((r) => {
                    const active = relationshipStylesList.includes(r)
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => toggleRelationshipStyle(r)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'text-white shadow-xs'
                            : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:ring-black/20'
                        }`}
                        style={
                          active
                            ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                            : undefined
                        }
                      >
                        {r}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Online now toggle */}
              <button
                type="button"
                onClick={() => onChange({ ...filters, onlineOnly: !filters.onlineOnly })}
                className="flex w-full items-center justify-between rounded-2xl bg-white p-3.5 ring-1 ring-black/6 transition hover:ring-black/15"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-[#1F1B18]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2F7D63] animate-online" />
                  Online now only
                </span>
                <span
                  className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                    filters.onlineOnly ? 'justify-end' : 'justify-start bg-black/15'
                  }`}
                  style={filters.onlineOnly ? { backgroundColor: modeConfig.accentDeep } : undefined}
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              {/* Worldwide discovery toggle */}
              <button
                type="button"
                onClick={() =>
                  onChange({ ...filters, worldwide: !(filters.worldwide ?? true) })
                }
                className="flex w-full items-center justify-between rounded-2xl bg-white p-3.5 ring-1 ring-black/6 transition hover:ring-black/15"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-[#1F1B18]">
                  <Globe className="h-4.5 w-4.5" style={{ color: modeConfig.textAccent }} />
                  Worldwide (no distance limit)
                </span>
                <span
                  className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                    (filters.worldwide ?? true) ? 'justify-end' : 'justify-start bg-black/15'
                  }`}
                  style={
                    (filters.worldwide ?? true)
                      ? { backgroundColor: modeConfig.accentDeep }
                      : undefined
                  }
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              {/* Max distance */}
              <div className={(filters.worldwide ?? true) ? 'opacity-45' : ''}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-bold text-[#1F1B18]">Maximum distance</span>
                  <span className="font-extrabold" style={{ color: modeConfig.textAccent }}>
                    {(filters.worldwide ?? true) ? 'Worldwide' : `${filters.maxDistance} km`}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={500}
                  step={5}
                  disabled={filters.worldwide ?? true}
                  value={filters.maxDistance}
                  onChange={(e) => onChange({ ...filters, maxDistance: Number(e.target.value) })}
                  className="w-full"
                />
              </div>

              {/* Age range */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#6E655E]">
                    <span>Min age</span>
                    <span className="text-[#1F1B18]">{filters.minAge}</span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={filters.maxAge - 1}
                    value={filters.minAge}
                    onChange={(e) => onChange({ ...filters, minAge: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#6E655E]">
                    <span>Max age</span>
                    <span className="text-[#1F1B18]">{filters.maxAge}</span>
                  </div>
                  <input
                    type="range"
                    min={filters.minAge + 1}
                    max={45}
                    value={filters.maxAge}
                    onChange={(e) => onChange({ ...filters, maxAge: Number(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>

              {/* Verified only */}
              <button
                type="button"
                onClick={() => onChange({ ...filters, verifiedOnly: !filters.verifiedOnly })}
                className="flex w-full items-center justify-between rounded-2xl bg-white p-3.5 ring-1 ring-black/6 transition hover:ring-black/15"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-[#1F1B18]">
                  <BadgeCheck className="h-5 w-5" style={{ color: modeConfig.accentDeep }} />
                  Verified profiles only
                </span>
                <span
                  className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                    filters.verifiedOnly ? 'justify-end' : 'justify-start bg-black/15'
                  }`}
                  style={filters.verifiedOnly ? { backgroundColor: modeConfig.accentDeep } : undefined}
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                </span>
              </button>

              {/* Interest filter */}
              <div>
                <p className="mb-2 text-xs font-bold tracking-wider text-[#6E655E] uppercase">
                  Shared interests
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_INTERESTS.slice(0, 14).map((tag) => {
                    const active = filters.interests.includes(tag)
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'text-white shadow-xs'
                            : 'bg-white text-[#4A423B] ring-1 ring-black/8 hover:ring-black/20'
                        }`}
                        style={
                          active
                            ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                            : undefined
                        }
                      >
                        {tag}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex shrink-0 items-center gap-3 border-t border-black/6 pt-4">
              <button
                type="button"
                onClick={onReset}
                className="rounded-full bg-white px-5 py-3 text-sm font-bold text-[#6E655E] ring-1 ring-black/10 transition hover:text-[#1F1B18]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full py-3 text-sm font-extrabold shadow-md transition hover:opacity-95"
                style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
              >
                Show {matchCount} {matchCount === 1 ? 'profile' : 'profiles'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
