import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText, ShieldCheck, Lock, X } from 'lucide-react'

const TABS = [
  { id: 'privacy', label: 'Privacy', icon: Lock },
  { id: 'terms', label: 'Terms', icon: FileText },
  { id: 'safety', label: 'Safety', icon: ShieldCheck },
]

export default function LegalModal({ initialTab = 'privacy', open, modeConfig, onClose }) {
  const [activeTab, setActiveTab] = useState(initialTab)

  useEffect(() => {
    if (open && initialTab) setActiveTab(initialTab)
  }, [open, initialTab])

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
            className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] bg-[#FAF6F0] text-[#1F1B18] shadow-2xl ring-1 ring-black/8 sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-black/6 bg-white/85 px-6 py-4 backdrop-blur-xs">
              <h3 className="font-display text-2xl font-semibold">Legal &amp; Safety</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close legal dialog"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF6F0] text-[#6E655E] ring-1 ring-black/6 hover:text-[#1F1B18]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex shrink-0 gap-1.5 border-b border-black/6 bg-white/60 px-6 py-3">
              {TABS.map((t) => {
                const Icon = t.icon
                const active = activeTab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-bold transition ${
                      active ? 'shadow-xs' : 'bg-[#FAF6F0] text-[#6E655E] hover:text-[#1F1B18]'
                    }`}
                    style={
                      active
                        ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                        : undefined
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                )
              })}
            </div>

            {/* Content */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-[13.5px] leading-relaxed text-[#3A332D]">
              {activeTab === 'privacy' && (
                <>
                  <p className="text-xs font-semibold text-[#6E655E]">Last updated: December 2026</p>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">1. Local Prototype Storage</h4>
                    <p>
                      In this demo build, your profile, photos, chats, contacts, and preferences are
                      stored exclusively in your browser’s <strong>localStorage</strong> and are not
                      transmitted to external servers.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">2. Inclusive Identity &amp; Controls</h4>
                    <p>
                      Sharing your gender, pronouns, sexual orientation, or relationship style is
                      always optional. You can hide them from your card anytime in{' '}
                      <strong>Your Profile</strong>.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">3. Location &amp; Contact Privacy</h4>
                    <p>
                      Toggle <strong>Hide Exact Distance</strong> to display approximate labels
                      (“Nearby”) instead of exact meters, and use{' '}
                      <strong>Hide from my contacts</strong> once phone-number matching is enabled
                      on a live backend.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">4. Camera &amp; Microphone</h4>
                    <p>
                      Voice and video calls only request camera/microphone access when you tap a
                      call button, and all media tracks stop immediately when the call ends.
                    </p>
                  </section>
                </>
              )}

              {activeTab === 'terms' && (
                <>
                  <p className="text-xs font-semibold text-[#6E655E]">Last updated: December 2026</p>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">1. Eligibility (18+ Only)</h4>
                    <p>
                      Conocer is strictly for adults aged 18 and older. By creating an account, you
                      confirm that you meet the minimum age requirement.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">2. Respectful &amp; Inclusive Community</h4>
                    <p>
                      Harassment, hate speech, discrimination based on gender identity or sexuality,
                      impersonation, and spam are prohibited across Date, Friends, and Network modes.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">3. Your Content</h4>
                    <p>
                      Only upload photos you own or have permission to share. Accounts violating
                      community standards may be blocked or removed once live moderation is enabled.
                    </p>
                  </section>
                  <section className="space-y-1.5">
                    <h4 className="font-bold text-[#1F1B18]">4. Prototype Disclaimer</h4>
                    <p>
                      Before opening Conocer publicly with real user data, replace local browser
                      storage with a production backend, review these terms with legal counsel, and
                      publish your verified contact details.
                    </p>
                  </section>
                </>
              )}

              {activeTab === 'safety' && (
                <>
                  <div className="rounded-2xl bg-[#2F7D63]/12 p-4 text-[#1E5341] ring-1 ring-[#2F7D63]/20">
                    <p className="font-bold">Your safety comes first</p>
                    <p className="mt-1 text-xs">
                      Trust your instincts. You are always free to leave a conversation, block a
                      profile, or end a call at any time.
                    </p>
                  </div>
                  <ul className="list-disc space-y-2 pl-5">
                    <li>
                      <strong>Meet in public places</strong> for first meetups—cafes, parks, or
                      busy venues—and tell a trusted friend your plans.
                    </li>
                    <li>
                      <strong>Protect personal info:</strong> avoid sharing home addresses, IDs, or
                      financial details early on.
                    </li>
                    <li>
                      <strong>Use in-app calls first:</strong> try a quick voice or video call
                      inside Conocer before swapping personal phone numbers.
                    </li>
                    <li>
                      <strong>Block &amp; Report anytime:</strong> every profile drawer includes
                      one-tap <strong>Block</strong> and <strong>Report</strong> controls. Manage
                      blocked accounts in <strong>Your Profile</strong>.
                    </li>
                    <li>
                      <strong>Zero tolerance for hate or pressure:</strong> respect boundaries,
                      pronouns, and consent across every mode.
                    </li>
                  </ul>
                </>
              )}
            </div>

            <div className="shrink-0 border-t border-black/6 bg-white/85 px-6 py-3.5 text-right">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-5 py-2.5 text-xs font-bold shadow-sm transition hover:opacity-95"
                style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
              >
                Got it
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
