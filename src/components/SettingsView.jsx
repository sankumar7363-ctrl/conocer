import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Ban,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  PauseCircle,
  Radio,
  Shield,
  Trash2,
  UserX,
  X,
} from 'lucide-react'
import AvatarImage from './AvatarImage'
import { authService } from '../lib/authService'
import { isSupabaseConfigured } from '../lib/supabase'
import { isDailyConfigured } from '../lib/callService'

export default function SettingsView({
  user,
  account,
  blockedProfiles = [],
  modeConfig,
  onUpdateUser,
  onUnblock,
  onOpenLegal,
  onLogout,
  onDeactivateAccount,
  onDeleteAccount,
}) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [pwdLoading, setPwdLoading] = useState(false)
  const [pwdMessage, setPwdMessage] = useState({ type: '', text: '' })

  const [confirmModal, setConfirmModal] = useState(null) // 'deactivate' | 'delete' | null
  const [deleteText, setDeleteText] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const handleToggle = (key) => {
    onUpdateUser({ ...user, [key]: !user[key] })
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPwdMessage({ type: '', text: '' })
    if (newPassword.length < 6) {
      setPwdMessage({ type: 'error', text: 'New password must be at least 6 characters.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setPwdMessage({ type: 'error', text: 'Passwords do not match.' })
      return
    }
    setPwdLoading(true)
    try {
      await authService.updatePassword(newPassword)
      setNewPassword('')
      setConfirmPassword('')
      setPwdMessage({ type: 'success', text: 'Password updated successfully.' })
    } catch (err) {
      setPwdMessage({ type: 'error', text: err.message || 'Could not update password.' })
    } finally {
      setPwdLoading(false)
    }
  }

  const openModal = (type) => {
    setActionError('')
    setDeleteText('')
    setConfirmModal(type)
  }

  const handleConfirmAction = async () => {
    setActionError('')
    if (confirmModal === 'delete' && deleteText.trim().toUpperCase() !== 'DELETE') {
      setActionError('Type DELETE to permanently delete your account.')
      return
    }
    setActionBusy(true)
    try {
      if (confirmModal === 'deactivate') {
        await onDeactivateAccount?.()
      } else if (confirmModal === 'delete') {
        await onDeleteAccount?.()
      }
      setConfirmModal(null)
    } catch (err) {
      setActionError(err?.message || 'Action failed. Please try again.')
    } finally {
      setActionBusy(false)
    }
  }

  const privacyToggles = [
    {
      key: 'online',
      icon: Radio,
      iconClass: user.online ? 'text-[#2F7D63]' : 'text-[#9A9189]',
      title: 'Show as Online Now',
      desc: 'Display a live green dot when you are active.',
      activeColor: '#2F7D63',
    },
    {
      key: 'hideExactDistance',
      icon: MapPin,
      iconClass: 'text-[#DC8E0A]',
      title: 'Hide Exact Distance',
      desc: 'Show “Nearby” or “Worldwide” instead of exact distance.',
      activeColor: '#DC8E0A',
    },
    {
      key: 'incognito',
      icon: EyeOff,
      iconClass: 'text-[#6E655E]',
      title: 'Incognito Mode',
      desc: 'Temporarily hide your profile from discovery feeds.',
      activeColor: '#1F1B18',
    },
    {
      key: 'hideFromContacts',
      icon: UserX,
      iconClass: 'text-[#6E655E]',
      title: 'Hide from My Contacts',
      desc: 'Keep your profile hidden from matched contacts.',
      activeColor: '#2F7D63',
    },
    {
      key: 'showIdentityOnProfile',
      icon: Eye,
      iconClass: 'text-[#6E655E]',
      title: 'Show Identity Details on Card',
      desc: 'Display your pronouns, orientation, and relationship style publicly.',
      activeColor: modeConfig.accentDeep,
      defaultValue: true,
    },
  ]

  return (
    <div className="mx-auto h-full min-h-0 max-w-3xl space-y-4 overflow-y-auto pb-12 text-[#1F1B18]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Settings</h2>
          <p className="mt-0.5 text-sm text-[#6E655E]">
            Manage your account, privacy, security, and safety.
          </p>
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-full bg-[#1F1B18] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-90"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out
          </button>
        )}
      </div>

      {/* Account & Sign Out */}
      <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
        <h3 className="mb-3 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
          Account
        </h3>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF6F0] px-4 py-3 ring-1 ring-black/6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#6E655E] ring-1 ring-black/8">
              <Mail className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider text-[#8B8179] uppercase">
                Signed in email
              </p>
              <p className="truncate text-sm font-bold text-[#1F1B18]">
                {account?.email || 'Your account'}
              </p>
            </div>
          </div>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#1F1B18] ring-1 ring-black/10 transition hover:bg-[#F3EDE2]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#E05A47]" />
              Sign out
            </button>
          )}
        </div>

        {/* Change Password */}
        <form onSubmit={handlePasswordChange} className="mt-4 border-t border-black/6 pt-4">
          <div className="mb-2.5 flex items-center gap-2">
            <KeyRound className="h-4 w-4" style={{ color: modeConfig.textAccent }} />
            <p className="text-xs font-bold text-[#1F1B18]">Change Password</p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label className="relative block">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9189]" />
              <input
                type={showPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min. 6)"
                autoComplete="new-password"
                className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-9 pl-9 text-xs text-[#1F1B18] ring-1 ring-black/6 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9A9189] hover:text-[#1F1B18]"
              >
                {showPwd ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </label>
            <input
              type={showPwd ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              autoComplete="new-password"
              className="w-full rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 text-xs text-[#1F1B18] ring-1 ring-black/6 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
            />
          </div>

          {pwdMessage.text && (
            <p
              className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                pwdMessage.type === 'success'
                  ? 'bg-[#2F7D63]/14 text-[#1E5341]'
                  : 'bg-[#E05A47]/12 text-[#B43B2A]'
              }`}
            >
              {pwdMessage.type === 'success' && <Check className="mr-1 inline h-3.5 w-3.5" />}
              {pwdMessage.text}
            </p>
          )}

          <button
            type="submit"
            disabled={pwdLoading || !newPassword || !confirmPassword}
            className="mt-3 rounded-full px-4 py-2 text-xs font-bold shadow-xs transition hover:opacity-95 disabled:opacity-40"
            style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
          >
            {pwdLoading ? 'Updating…' : 'Update password'}
          </button>
        </form>
      </div>

      {/* Privacy & Discovery Controls */}
      <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
        <h3 className="mb-3 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
          Privacy &amp; Discovery
        </h3>
        <div className="divide-y divide-black/6">
          {privacyToggles.map((item) => {
            const Icon = item.icon
            const checked = Boolean(user[item.key] ?? item.defaultValue ?? false)
            return (
              <div key={item.key} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-4.5 w-4.5 shrink-0 ${item.iconClass}`} />
                  <div>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p className="text-xs text-[#6E655E]">{item.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(item.key)}
                  aria-label={`Toggle ${item.title}`}
                  className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                    checked ? 'justify-end' : 'justify-start bg-black/15'
                  }`}
                  style={checked ? { backgroundColor: item.activeColor } : undefined}
                >
                  <span className="h-5 w-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {/* Blocked Profiles */}
      <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-black/6">
        <div className="mb-3 flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#6E655E]" />
          <h3 className="text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
            Blocked Profiles ({blockedProfiles.length})
          </h3>
        </div>
        {blockedProfiles.length === 0 ? (
          <p className="text-xs text-[#8B8179]">
            No blocked profiles. Anyone you block from their profile can be unblocked here.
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
                    <p className="text-[10px] text-[#6E655E]">{bp.city || 'Member'}</p>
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

      {/* Service Status & Legal */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[24px] bg-white p-4 shadow-2xs ring-1 ring-black/6">
          <p className="mb-2.5 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
            Connection Status
          </p>
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                isSupabaseConfigured
                  ? 'bg-[#2F7D63]/14 text-[#2F7D63]'
                  : 'bg-[#F4A922]/16 text-[#8C5604]'
              }`}
            >
              Account Sync: {isSupabaseConfigured ? 'Active' : 'Ready'}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                isDailyConfigured
                  ? 'bg-[#2F7D63]/14 text-[#2F7D63]'
                  : 'bg-[#FAF6F0] text-[#6E655E] ring-1 ring-black/6'
              }`}
            >
              Voice &amp; Video: {isDailyConfigured ? 'HD Live' : 'Ready'}
            </span>
          </div>
        </div>

        {onOpenLegal && (
          <div className="rounded-[24px] bg-white p-4 shadow-2xs ring-1 ring-black/6">
            <p className="mb-2.5 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
              Legal &amp; Safety
            </p>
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

      {/* Danger Zone: Deactivate & Delete */}
      <div className="rounded-[24px] bg-white p-5 shadow-2xs ring-1 ring-[#E05A47]/25">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-[#E05A47]" />
          <h3 className="text-[10px] font-bold tracking-widest text-[#B43B2A] uppercase">
            Account Actions
          </h3>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FAF6F0] p-3.5 ring-1 ring-black/6">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#1F1B18]">Deactivate Account</p>
              <p className="mt-0.5 text-xs text-[#6E655E]">
                Hide your profile from everyone and sign out. Log back in anytime to reactivate.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModal('deactivate')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#B43B2A] ring-1 ring-[#E05A47]/35 transition hover:bg-[#E05A47]/8"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              Deactivate
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#E05A47]/6 p-3.5 ring-1 ring-[#E05A47]/20">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#B43B2A]">Delete Account Permanently</p>
              <p className="mt-0.5 text-xs text-[#6E655E]">
                Remove your profile, matches, taps, and data permanently. This cannot be undone.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModal('delete')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#E05A47] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#c84a38]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {confirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !actionBusy && setConfirmModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181310]/60 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[28px] bg-[#FAF6F0] p-6 text-[#1F1B18] shadow-2xl ring-1 ring-black/10"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E05A47]/14 text-[#B43B2A]">
                  {confirmModal === 'deactivate' ? (
                    <PauseCircle className="h-5 w-5" />
                  ) : (
                    <Trash2 className="h-5 w-5" />
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => !actionBusy && setConfirmModal(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6E655E] ring-1 ring-black/8"
                  aria-label="Close confirmation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <h3 className="font-display mt-4 text-2xl font-semibold">
                {confirmModal === 'deactivate' ? 'Deactivate your account?' : 'Delete your account?'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5E554E]">
                {confirmModal === 'deactivate'
                  ? 'Your profile will be hidden from discovery and marked offline immediately. You will be signed out and can return anytime by logging back in.'
                  : 'This will permanently remove your profile, photos, matches, taps, and messages from Conocer. This action cannot be undone.'}
              </p>

              {confirmModal === 'delete' && (
                <div className="mt-4">
                  <label className="mb-1.5 block text-[11px] font-bold text-[#4A423B]">
                    Type <span className="text-[#B43B2A]">DELETE</span> to confirm
                  </label>
                  <input
                    type="text"
                    value={deleteText}
                    onChange={(e) => setDeleteText(e.target.value)}
                    placeholder="DELETE"
                    className="w-full rounded-2xl bg-white px-3.5 py-2.5 text-sm font-bold tracking-wider text-[#1F1B18] ring-1 ring-black/10 focus:ring-2 focus:ring-[#E05A47] focus:outline-none"
                  />
                </div>
              )}

              {actionError && (
                <p className="mt-3 rounded-xl bg-[#E05A47]/12 px-3 py-2 text-xs font-semibold text-[#B43B2A]">
                  {actionError}
                </p>
              )}

              <div className="mt-5 flex gap-2.5">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => setConfirmModal(null)}
                  className="flex-1 rounded-full bg-white py-2.5 text-xs font-bold text-[#1F1B18] ring-1 ring-black/10 hover:bg-[#F3EDE2] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    actionBusy ||
                    (confirmModal === 'delete' && deleteText.trim().toUpperCase() !== 'DELETE')
                  }
                  onClick={handleConfirmAction}
                  className="flex-1 rounded-full bg-[#E05A47] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#c84a38] disabled:opacity-45"
                >
                  {actionBusy
                    ? 'Processing…'
                    : confirmModal === 'deactivate'
                      ? 'Yes, Deactivate'
                      : 'Permanently Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
