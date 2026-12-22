import { useState, useRef } from 'react'
import {
  BadgeCheck,
  Ban,
  Briefcase,
  Check,
  EyeOff,
  ImagePlus,
  LogOut,
  MapPin,
  MessageCircle,
  Radio,
  RotateCcw,
  Share2,
  Shield,
  Sparkles,
  Star,
  Trash2,
  UserX,
} from 'lucide-react'
import {
  ALL_INTERESTS,
  GENDER_OPTIONS,
  OPENING_MOVES,
  ORIENTATION_OPTIONS,
  PRONOUN_OPTIONS,
  RELATIONSHIP_STYLES,
  RIGHT_NOW_OPTIONS,
} from '../data/profiles'
import AvatarImage from './AvatarImage'
import { compressImageFile } from '../utils/compressImage'
import { isSupabaseConfigured } from '../lib/supabase'
import { isDailyConfigured } from '../lib/callService'

export default function ProfileView({
  user,
  blockedProfiles = [],
  modeConfig,
  onUpdateUser,
  onUnblock,
  onShareApp,
  onShareProfile,
  onOpenLegal,
  onResetDemo,
  onLogout,
}) {
  const [savedToast, setSavedToast] = useState(false)
  const [photoUrlInput, setPhotoUrlInput] = useState('')
  const fileInputRef = useRef(null)

  const handleField = (key, value) => {
    onUpdateUser({ ...user, [key]: value })
    setSavedToast(true)
    setTimeout(() => setSavedToast(false), 1200)
  }

  const toggleInterest = (tag) => {
    const exists = user.interests.includes(tag)
    if (!exists && user.interests.length >= 6) return
    const next = exists
      ? user.interests.filter((t) => t !== tag)
      : [...user.interests, tag]
    handleField('interests', next)
  }

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (user.photos.length >= 6) return
    try {
      const compressed = await compressImageFile(file, { maxWidth: 900, quality: 0.78 })
      handleField('photos', [...user.photos, compressed])
    } catch {
      // ignore unsupported files
    }
    e.target.value = ''
  }

  const handleAddPhotoUrl = () => {
    const url = photoUrlInput.trim()
    if (!url || user.photos.length >= 6) return
    handleField('photos', [...user.photos, url])
    setPhotoUrlInput('')
  }

  const handleMakePrimary = (idx) => {
    if (idx === 0) return
    const copy = [...user.photos]
    const [picked] = copy.splice(idx, 1)
    copy.unshift(picked)
    handleField('photos', copy)
  }

  const handleRemovePhoto = (idx) => {
    if (user.photos.length <= 1) return
    handleField(
      'photos',
      user.photos.filter((_, i) => i !== idx),
    )
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-6 overflow-y-auto pb-10 text-[#1F1B18] lg:grid-cols-[1.15fr_0.85fr]">
      {/* Editor */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Your Profile</h2>
            <p className="mt-0.5 text-sm text-[#6E655E]">
              Changes save automatically to your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {savedToast && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#2F7D63]/14 px-3 py-1 text-xs font-bold text-[#2F7D63]">
                <Check className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
            {onShareApp && (
              <button
                type="button"
                onClick={onShareApp}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#1F1B18] ring-1 ring-black/8 transition hover:bg-[#F3EDE2]"
              >
                <Share2 className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
                Share app
              </button>
            )}
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-[#6E655E] ring-1 ring-black/8 transition hover:text-[#1F1B18]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset demo
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E05A47]/12 px-3.5 py-2 text-xs font-bold text-[#B43B2A] ring-1 ring-[#E05A47]/25 transition hover:bg-[#E05A47]/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            )}
          </div>
        </div>

        {/* Photo Upload & Gallery Manager */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                Photos
              </h3>
              <p className="mt-0.5 text-xs text-[#6E655E]">
                Tap the star on any photo to make it your main cover.
              </p>
            </div>
            <span className="text-xs font-bold text-[#6E655E]">{user.photos.length}/6</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {user.photos.map((src, idx) => (
              <div
                key={`${idx}-${src.slice(0, 24)}`}
                className={`group relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#FAF6F0] ring-1 ${
                  idx === 0 ? 'ring-2 ring-[#F4A922]' : 'ring-black/8'
                }`}
              >
                <AvatarImage
                  src={src}
                  name={user.name}
                  fallbackGradient={user.fallbackGradient}
                  className="h-full w-full"
                />
                {idx === 0 && (
                  <span
                    className="absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[9px] font-extrabold text-white shadow-sm"
                    style={{ backgroundColor: modeConfig.accentDeep }}
                  >
                    Cover
                  </span>
                )}
                <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-95 sm:opacity-0 sm:transition sm:group-hover:opacity-100">
                  {idx !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleMakePrimary(idx)}
                      aria-label="Set as cover"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#B87206] shadow-sm hover:bg-white"
                    >
                      <Star className="h-3 w-3" />
                    </button>
                  )}
                  {user.photos.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(idx)}
                      aria-label="Remove photo"
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-white/90 text-[#E05A47] shadow-sm hover:bg-white"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {user.photos.length < 6 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-[4/5] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-black/15 bg-[#FAF6F0] text-[#6E655E] transition hover:border-[#F4A922] hover:text-[#1F1B18]"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="text-[11px] font-bold">Upload</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {user.photos.length < 6 && (
            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="Or paste an image URL…"
                className="flex-1 rounded-full bg-[#FAF6F0] px-3.5 py-2 text-xs text-[#1F1B18] ring-1 ring-black/6 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                disabled={!photoUrlInput.trim()}
                className="rounded-full bg-[#1F1B18] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-35"
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* Presence, Right Now & Privacy Controls */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <h3 className="mb-3 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
            Presence &amp; Privacy
          </h3>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Radio
                  className={`h-4.5 w-4.5 ${user.online ? 'text-[#2F7D63]' : 'text-[#9A9189]'}`}
                />
                <div>
                  <p className="text-sm font-bold">Show as Online Now</p>
                  <p className="text-xs text-[#6E655E]">
                    Display a live green dot on the Nearby Grid.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleField('online', !user.online)}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                  user.online ? 'justify-end bg-[#2F7D63]' : 'justify-start bg-black/15'
                }`}
                aria-label="Toggle online status"
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/6 pt-3">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-4.5 w-4.5 text-[#DC8E0A]" />
                <div>
                  <p className="text-sm font-bold">Hide Exact Distance</p>
                  <p className="text-xs text-[#6E655E]">
                    Show “Nearby” instead of exact meters across the app.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleField('hideExactDistance', !user.hideExactDistance)}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                  user.hideExactDistance ? 'justify-end bg-[#DC8E0A]' : 'justify-start bg-black/15'
                }`}
                aria-label="Toggle hide exact distance"
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/6 pt-3">
              <div className="flex items-center gap-2.5">
                <EyeOff className="h-4.5 w-4.5 text-[#6E655E]" />
                <div>
                  <p className="text-sm font-bold">Incognito Mode</p>
                  <p className="text-xs text-[#6E655E]">
                    Only people you like or message can discover your card.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleField('incognito', !user.incognito)}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                  user.incognito ? 'justify-end bg-[#1F1B18]' : 'justify-start bg-black/15'
                }`}
                aria-label="Toggle incognito mode"
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-black/6 pt-3">
              <div className="flex items-center gap-2.5">
                <UserX className="h-4.5 w-4.5 text-[#6E655E]" />
                <div>
                  <p className="text-sm font-bold">Hide from My Contacts</p>
                  <p className="text-xs text-[#6E655E]">
                    Prevent people in your contact list from discovering you on Conocer.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleField('hideFromContacts', !user.hideFromContacts)}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                  user.hideFromContacts ? 'justify-end bg-[#2F7D63]' : 'justify-start bg-black/15'
                }`}
                aria-label="Toggle hide from contacts"
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
              </button>
            </div>
          </div>

          <p className="mt-4 mb-2 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
            Right Now Status
          </p>
          <div className="flex flex-wrap gap-2">
            {RIGHT_NOW_OPTIONS.map((opt) => {
              const active = user.rightNowStatus === opt
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleField('rightNowStatus', opt)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active ? 'shadow-xs' : 'bg-[#FAF6F0] text-[#4A423B] hover:bg-[#F3EDE2]'
                  }`}
                  style={
                    active
                      ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                      : undefined
                  }
                >
                  {opt}
                </button>
              )
            })}
          </div>
        </div>

        {/* Identity, Orientation & Relationship Style */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                Identity, Orientation &amp; Relationship Style
              </h3>
              <p className="mt-0.5 text-xs text-[#6E655E]">
                Flexible for every gender, pronoun, sexuality, and relationship goal.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleField('showIdentityOnProfile', !(user.showIdentityOnProfile ?? true))
              }
              className="rounded-full bg-[#FAF6F0] px-3 py-1 text-[11px] font-bold text-[#1F1B18] ring-1 ring-black/8 hover:bg-[#F3EDE2]"
            >
              {(user.showIdentityOnProfile ?? true) ? 'Visible on card' : 'Hidden on card'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Gender</span>
              <select
                value={user.gender || 'Prefer not to say'}
                onChange={(e) => handleField('gender', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#1F1B18] ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              >
                {GENDER_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Pronouns</span>
              <select
                value={user.pronouns || 'they/them'}
                onChange={(e) => handleField('pronouns', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#1F1B18] ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              >
                {PRONOUN_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Orientation</span>
              <select
                value={user.orientation || 'Prefer not to say'}
                onChange={(e) => handleField('orientation', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#1F1B18] ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              >
                {ORIENTATION_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">
                Relationship style
              </span>
              <select
                value={user.relationshipStyle || 'Prefer not to say'}
                onChange={(e) => handleField('relationshipStyle', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-sm text-[#1F1B18] ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              >
                {RELATIONSHIP_STYLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Essentials */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <h3 className="mb-3 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
            Essentials
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">First name</span>
              <input
                type="text"
                value={user.name}
                onChange={(e) => handleField('name', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-sm ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Age</span>
              <input
                type="number"
                min={18}
                max={99}
                value={user.age}
                onChange={(e) => handleField('age', Number(e.target.value) || 26)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-sm ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Role / craft</span>
              <input
                type="text"
                value={user.role}
                onChange={(e) => handleField('role', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-sm ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#4A423B]">Neighborhood</span>
              <input
                type="text"
                value={user.city}
                onChange={(e) => handleField('city', e.target.value)}
                className="w-full rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-sm ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
            </label>
          </div>

          <label className="mt-3 block">
            <span className="mb-1 block text-xs font-semibold text-[#4A423B]">About you</span>
            <textarea
              rows={3}
              value={user.bio}
              onChange={(e) => handleField('bio', e.target.value)}
              className="w-full resize-none rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-sm ring-1 ring-black/6 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
            />
          </label>
        </div>

        {/* Opening Move */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <div className="mb-3 flex items-center gap-2">
            <MessageCircle className="h-4 w-4" style={{ color: modeConfig.textAccent }} />
            <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
              Signature Opening Move
            </h3>
          </div>
          <div className="space-y-2">
            {OPENING_MOVES.map((move) => {
              const selected = user.openingMove === move
              return (
                <button
                  key={move}
                  type="button"
                  onClick={() => handleField('openingMove', move)}
                  className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-xs font-medium transition ${
                    selected ? 'ring-2' : 'bg-[#FAF6F0] hover:bg-[#F3EDE2]'
                  }`}
                  style={
                    selected
                      ? {
                          backgroundColor: modeConfig.accentSoft,
                          borderColor: modeConfig.accent,
                          boxShadow: `inset 0 0 0 1.5px ${modeConfig.accent}`,
                        }
                      : undefined
                  }
                >
                  <span>“{move}”</span>
                  {selected && (
                    <Check className="h-4 w-4 shrink-0" style={{ color: modeConfig.textAccent }} />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Interests */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
              Interests
            </h3>
            <span className="text-xs font-semibold text-[#6E655E]">
              {user.interests.length}/6 selected
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_INTERESTS.map((tag) => {
              const active = user.interests.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    active ? 'shadow-xs' : 'bg-[#FAF6F0] text-[#4A423B] hover:bg-[#F3EDE2]'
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

        {/* Blocked Users Manager */}
        <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
          <div className="mb-3 flex items-center gap-2">
            <Shield className="h-4 w-4 text-[#6E655E]" />
            <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
              Blocked Profiles ({blockedProfiles.length})
            </h3>
          </div>
          {blockedProfiles.length === 0 ? (
            <p className="text-xs text-[#8B8179]">
              No blocked profiles. Anyone you block from their card can be unblocked here.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedProfiles.map((bp) => (
                <div
                  key={bp.id}
                  className="flex items-center justify-between rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 ring-1 ring-black/6"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 overflow-hidden rounded-full ring-1 ring-black/8">
                      <AvatarImage
                        src={bp.photos[0]}
                        name={bp.name}
                        fallbackGradient={bp.fallbackGradient}
                        className="h-full w-full"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#1F1B18]">
                        {bp.name}, {bp.age}
                      </p>
                      <p className="text-[10px] text-[#6E655E]">{bp.city}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUnblock?.(bp.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#1F1B18] ring-1 ring-black/10 hover:bg-[#F3EDE2]"
                  >
                    <Ban className="h-3 w-3 text-[#2F7D63]" />
                    Unblock
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Backend & Live Calling Status */}
        <div className="rounded-[24px] bg-white p-4 shadow-2xs ring-1 ring-black/6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#6E655E]">Backend &amp; Calling</span>
            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  isSupabaseConfigured
                    ? 'bg-[#2F7D63]/14 text-[#2F7D63]'
                    : 'bg-[#F4A922]/16 text-[#8C5604]'
                }`}
              >
                Supabase: {isSupabaseConfigured ? 'Connected' : 'Local Demo'}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  isDailyConfigured
                    ? 'bg-[#2F7D63]/14 text-[#2F7D63]'
                    : 'bg-[#FAF6F0] text-[#6E655E] ring-1 ring-black/6'
                }`}
              >
                Calls: {isDailyConfigured ? 'Daily.co Live' : 'Local Preview'}
              </span>
            </div>
          </div>
        </div>

        {/* Legal & Safety Links */}
        {onOpenLegal && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[24px] bg-white p-4 shadow-2xs ring-1 ring-black/6">
            <span className="text-xs font-bold text-[#6E655E]">Legal &amp; Safety</span>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms' },
                { id: 'safety', label: 'Safety Guide' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenLegal(item.id)}
                  className="rounded-full bg-[#FAF6F0] px-3 py-1.5 text-[11px] font-bold text-[#1F1B18] ring-1 ring-black/6 transition hover:bg-[#F3EDE2]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Live Preview */}
      <div className="lg:sticky lg:top-0 lg:self-start">
        <div className="mb-2.5 flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
          <Sparkles className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
          Live Preview
        </div>
        <div className="overflow-hidden rounded-[28px] bg-white shadow-[0_24px_55px_-24px_rgba(31,27,24,0.28)] ring-1 ring-black/6">
          <div className="relative aspect-[4/5] w-full overflow-hidden">
            <AvatarImage
              src={user.photos[0]}
              name={user.name}
              fallbackGradient={user.fallbackGradient}
              className="h-full w-full"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#16120F]/92 via-[#16120F]/45 to-transparent" />

            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
              {user.incognito && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#16120F]/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                  <EyeOff className="h-3 w-3" />
                  Incognito
                </span>
              )}
              {user.online && !user.incognito && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#16120F]/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-online" />
                  Online
                </span>
              )}
              {user.rightNowStatus && (
                <span
                  className="rounded-full px-2.5 py-1 text-[10px] font-bold shadow-xs"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  {user.rightNowStatus}
                </span>
              )}
            </div>

            <div className="absolute inset-x-0 bottom-0 p-5 text-white">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="font-display text-3xl font-semibold">
                  {user.name || 'You'}
                  <span className="ml-2 font-sans text-xl font-normal text-white/90">
                    {user.age}
                  </span>
                </h3>
                <BadgeCheck className="h-5 w-5 fill-[#F4A922] text-[#16120F]" />
              </div>

              {(user.showIdentityOnProfile ?? true) && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {user.pronouns && (
                    <span className="rounded-full bg-white/18 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      {user.pronouns}
                    </span>
                  )}
                  {user.orientation && user.orientation !== 'Prefer not to say' && (
                    <span className="rounded-full bg-[#F4A922]/28 px-2 py-0.5 text-[10px] font-bold text-[#FFE39F] backdrop-blur-xs">
                      {user.orientation}
                    </span>
                  )}
                  {user.relationshipStyle && user.relationshipStyle !== 'Prefer not to say' && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-white/95 backdrop-blur-xs">
                      {user.relationshipStyle}
                    </span>
                  )}
                </div>
              )}

              <div className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-white/85">
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="h-3.5 w-3.5" />
                  {user.role}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#F4A922]" />
                  {user.hideExactDistance ? 'Nearby' : user.city}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-[13px] text-white/90">{user.bio}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF6F0] p-4">
            <div className="flex flex-wrap gap-1.5">
              {user.interests.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4A423B] ring-1 ring-black/6"
                >
                  {tag}
                </span>
              ))}
            </div>
            {onShareProfile && (
              <button
                type="button"
                onClick={onShareProfile}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#1F1B18] ring-1 ring-black/8 transition hover:bg-[#F3EDE2]"
              >
                <Share2 className="h-3 w-3" style={{ color: modeConfig.textAccent }} />
                Share card
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
