import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check,
  Copy,
  Mail,
  MessageSquare,
  Plus,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { shareLink } from '../utils/shareApp'

export default function ShareModal({
  open,
  contacts,
  modeConfig,
  onAddContact,
  onRemoveContact,
  onNotify,
  onClose,
}) {
  const [name, setName] = useState('')
  const [detail, setDetail] = useState('') // phone or email
  const [copied, setCopied] = useState(false)
  const [pickerNote, setPickerNote] = useState('')

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://conocer.app'
  const shareText = 'Join me on Conocer — a warm, inclusive dating app for real connections nearby and worldwide!'
  const fullMessage = `${shareText} ${appUrl}`

  const handleNativeShare = async () => {
    const res = await shareLink({
      title: 'Conocer — Meet with Intention',
      text: shareText,
      url: appUrl,
    })
    if (res.status === 'shared') onNotify('Thanks for sharing Conocer!')
    else if (res.status === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
      onNotify('Invite link copied!')
    }
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(appUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
      onNotify('Invite link copied to clipboard!')
    } catch {
      onNotify('Could not copy link.')
    }
  }

  const handlePickDeviceContacts = async () => {
    setPickerNote('')
    if (
      typeof navigator !== 'undefined' &&
      'contacts' in navigator &&
      typeof navigator.contacts?.select === 'function'
    ) {
      try {
        const picked = await navigator.contacts.select(['name', 'email', 'tel'], {
          multiple: true,
        })
        let added = 0
        picked.forEach((c) => {
          const contactName = c.name?.[0] || 'Friend'
          const contactDetail = c.tel?.[0] || c.email?.[0] || ''
          if (contactDetail) {
            onAddContact({
              id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: contactName,
              detail: contactDetail,
            })
            added++
          }
        })
        if (added > 0) onNotify(`Added ${added} ${added === 1 ? 'contact' : 'contacts'}`)
      } catch {
        setPickerNote('Contact selection was cancelled or unavailable.')
      }
      return
    }
    setPickerNote(
      'Phone Contact Picker is supported on Chrome/Edge for Android. On desktop, add contacts below.',
    )
  }

  const handleAddManual = (e) => {
    e.preventDefault()
    if (!name.trim() || !detail.trim()) return
    onAddContact({
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      detail: detail.trim(),
    })
    onNotify(`Saved ${name.trim()} to your invite list`)
    setName('')
    setDetail('')
  }

  const getInviteHref = (contact) => {
    const val = contact.detail.trim()
    if (val.includes('@')) {
      return {
        label: 'Email',
        icon: Mail,
        href: `mailto:${encodeURIComponent(val)}?subject=${encodeURIComponent('Join me on Conocer')}&body=${encodeURIComponent(fullMessage)}`,
      }
    }
    const digits = val.replace(/[^\d+]/g, '')
    return {
      label: 'SMS',
      icon: MessageSquare,
      href: `sms:${digits}?body=${encodeURIComponent(fullMessage)}`,
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#181310]/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[28px] bg-[#FAF6F0] p-6 text-[#1F1B18] shadow-2xl ring-1 ring-black/8 sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="mb-4 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="h-5 w-5" style={{ color: modeConfig.textAccent }} />
                <h3 className="font-display text-2xl font-semibold">Share &amp; Invite</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close share dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#6E655E] ring-1 ring-black/8 hover:text-[#1F1B18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-0.5">
              {/* Quick share actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold shadow-md transition hover:opacity-95"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  <Share2 className="h-4 w-4" />
                  Share App
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-white py-3 text-xs font-bold text-[#1F1B18] ring-1 ring-black/10 transition hover:bg-[#F3EDE2]"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-[#2F7D63]" />
                  ) : (
                    <Copy className="h-4 w-4 text-[#6E655E]" />
                  )}
                  {copied ? 'Copied!' : 'Copy Link'}
                </button>
              </div>

              {/* Add from Phone Contacts */}
              <div className="rounded-2xl bg-white p-4 shadow-2xs ring-1 ring-black/6">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" style={{ color: modeConfig.textAccent }} />
                    <p className="text-xs font-bold tracking-wider text-[#6E655E] uppercase">
                      Invite Contacts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePickDeviceContacts}
                    className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-3 py-1 text-[11px] font-bold text-[#1F1B18] ring-1 ring-black/8 hover:bg-[#F3EDE2]"
                  >
                    <UserPlus className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
                    Pick from phone
                  </button>
                </div>

                {pickerNote && (
                  <p className="mt-2 rounded-xl bg-[#F4A922]/14 px-3 py-2 text-[11px] font-medium text-[#8C5604]">
                    {pickerNote}
                  </p>
                )}

                {/* Manual add contact form */}
                <form onSubmit={handleAddManual} className="mt-3 space-y-2">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Friend's name"
                      className="rounded-xl bg-[#FAF6F0] px-3 py-2 text-xs text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={detail}
                      onChange={(e) => setDetail(e.target.value)}
                      placeholder="Phone or email"
                      className="rounded-xl bg-[#FAF6F0] px-3 py-2 text-xs text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!name.trim() || !detail.trim()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F1B18] py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-35"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add contact person
                  </button>
                </form>

                {/* Saved Contacts list */}
                <div className="mt-4 space-y-2">
                  {contacts.length === 0 ? (
                    <p className="py-3 text-center text-xs text-[#8B8179]">
                      No saved contacts yet — add friends to send quick invites.
                    </p>
                  ) : (
                    contacts.map((c) => {
                      const action = getInviteHref(c)
                      const ActionIcon = action.icon
                      const isPhone = !c.detail.includes('@')
                      const waHref = isPhone
                        ? `https://wa.me/${c.detail.replace(/[^\d]/g, '')}?text=${encodeURIComponent(fullMessage)}`
                        : null

                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F0] p-2.5 ring-1 ring-black/6"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[#1F1B18]">{c.name}</p>
                            <p className="truncate text-[10px] text-[#6E655E]">{c.detail}</p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded-full bg-[#2F7D63] px-2.5 py-1 text-[10px] font-bold text-white transition hover:opacity-90"
                              >
                                WhatsApp
                              </a>
                            )}
                            <a
                              href={action.href}
                              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#1F1B18] ring-1 ring-black/8 hover:bg-[#F3EDE2]"
                            >
                              <ActionIcon className="h-3 w-3" />
                              {action.label}
                            </a>
                            <button
                              type="button"
                              onClick={() => onRemoveContact(c.id)}
                              aria-label={`Remove ${c.name}`}
                              className="flex h-6 w-6 items-center justify-center rounded-full text-[#9A9189] hover:bg-black/5 hover:text-[#E05A47]"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
