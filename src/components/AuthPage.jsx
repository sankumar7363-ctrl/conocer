import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowRight,
  Briefcase,
  Eye,
  EyeOff,
  Flame,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import {
  GENDER_OPTIONS,
  MODES,
  ORIENTATION_OPTIONS,
  PRONOUN_OPTIONS,
} from '../data/profiles'
import { authService } from '../lib/authService'

const MODE_OPTIONS = [
  { id: 'date', label: 'Date', icon: Flame },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'network', label: 'Network', icon: Briefcase },
]

export default function AuthPage({
  savedAccount,
  onAuthSuccess,
  onDemoContinue,
  onOpenLegal,
}) {
  const [view, setView] = useState('login')
  const [authMethod, setAuthMethod] = useState('email') // 'email' | 'phone'
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [infoMsg, setInfoMsg] = useState('')
  const [loading, setLoading] = useState(false)

  // Phone OTP fields
  const [phone, setPhone] = useState('+91')
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpNotice, setOtpNotice] = useState('')

  const [name, setName] = useState('')
  const [age, setAge] = useState('25')
  const [city, setCity] = useState('Indiranagar, Bengaluru')
  const [selectedMode, setSelectedMode] = useState('date')
  const [gender, setGender] = useState('Prefer not to say')
  const [pronouns, setPronouns] = useState('they/them')
  const [orientation, setOrientation] = useState('Prefer not to say')
  const [email, setEmail] = useState(savedAccount?.email || '')
  const [password, setPassword] = useState('')

  const activeMode = MODES[selectedMode]

  const switchView = (next) => {
    setView(next)
    setError('')
    setInfoMsg('')
    setOtpNotice('')
    setOtpSent(false)
    setOtpCode('')
  }

  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)
  const isValidPhone = (val) => /^\+[1-9]\d{9,14}$/.test(val)

  const handleForgotPassword = async () => {
    setError('')
    setInfoMsg('')
    const cleanEmail = email.trim().toLowerCase()
    if (!isValidEmail(cleanEmail)) {
      setError('Enter your registered email address first, then click Forgot password.')
      return
    }
    setLoading(true)
    try {
      await authService.resetPassword(cleanEmail)
      setInfoMsg(`Password reset link sent to ${cleanEmail}. Check your inbox and spam folder.`)
    } catch (err) {
      setError(err.message || 'Could not send reset email.')
    } finally {
      setLoading(false)
    }
  }

  const handleSendOtp = async () => {
    setError('')
    setInfoMsg('')
    setOtpNotice('')
    const cleaned = phone.trim().replace(/[\s\-()]/g, '')
    if (!isValidPhone(cleaned)) {
      setError('Enter a valid phone number with country code (e.g. +919876543210).')
      return
    }
    setLoading(true)
    try {
      const res = await authService.sendPhoneOtp(cleaned, { isSignup: view === 'signup' })
      setOtpSent(true)
      setOtpNotice(
        res.demo
          ? 'Enter your 6-digit verification code to continue.'
          : `OTP sent to ${cleaned}. Check your SMS inbox.`,
      )
    } catch (err) {
      setOtpSent(false)
      setError(err.message || 'Could not send OTP.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setInfoMsg('')

    // Phone OTP flow
    if (authMethod === 'phone') {
      if (!otpSent) {
        await handleSendOtp()
        return
      }
      const cleaned = phone.trim().replace(/[\s\-()]/g, '')
      const cleanOtp = otpCode.trim()
      if (!/^\d{6}$/.test(cleanOtp)) {
        setError('Please enter the 6-digit OTP code.')
        return
      }
      if (view === 'signup') {
        if (!name.trim()) {
          setError('Please enter your first name.')
          return
        }
        const parsedAge = Number(age)
        if (!parsedAge || parsedAge < 18 || parsedAge > 99) {
          setError('You must be 18 or older to join Conocer.')
          return
        }
      }
      setLoading(true)
      try {
        const res = await authService.verifyPhoneOtp({ phone: cleaned, token: cleanOtp })
        onAuthSuccess({
          type: view === 'signup' ? 'signup' : 'login',
          account: { phone: cleaned, userId: res.data?.user?.id || null },
          profileUpdates:
            view === 'signup'
              ? {
                  name: name.trim(),
                  age: Number(age),
                  city: city.trim() || 'Indiranagar, Bengaluru',
                  gender,
                  pronouns,
                  orientation,
                }
              : undefined,
          mode: selectedMode,
        })
      } catch (err) {
        setError(err.message || 'Invalid OTP code.')
      } finally {
        setLoading(false)
      }
      return
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!isValidEmail(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setLoading(true)
    try {
      if (view === 'signup') {
        if (!name.trim()) {
          setError('Please enter your first name.')
          return
        }
        const parsedAge = Number(age)
        if (!parsedAge || parsedAge < 18 || parsedAge > 99) {
          setError('You must be 18 or older to join Conocer.')
          return
        }
        const res = await authService.signUpWithEmail({
          email: cleanEmail,
          password,
          metadata: {
            name: name.trim(),
            age: parsedAge,
            city: city.trim() || 'Indiranagar, Bengaluru',
          },
        })
        if (res.needsEmailConfirm) {
          setInfoMsg(
            `Account created! We sent a verification link to ${cleanEmail}. Please confirm your email, then log in.`,
          )
          setView('login')
          setPassword('')
          return
        }
        // Never persist plaintext passwords in client storage
        onAuthSuccess({
          type: 'signup',
          account: { email: cleanEmail, userId: res.data?.user?.id || null },
          profileUpdates: {
            name: name.trim(),
            age: parsedAge,
            city: city.trim() || 'Indiranagar, Bengaluru',
            gender,
            pronouns,
            orientation,
          },
          mode: selectedMode,
        })
        return
      }

      if (!authService.isLive) {
        if (!savedAccount?.email || savedAccount.email !== cleanEmail) {
          setError('No account found with this email. Please create an account first.')
          return
        }
      }

      const res = await authService.signInWithEmail({ email: cleanEmail, password })
      // Never persist plaintext passwords in client storage
      onAuthSuccess({
        type: 'login',
        account: { email: cleanEmail, userId: res.data?.user?.id || null },
        mode: selectedMode,
      })
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-grid-dark flex min-h-screen w-full items-center justify-center p-4 text-[#1F1B18]">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-[32px] bg-white shadow-[0_30px_80px_-28px_rgba(31,27,24,0.22)] ring-1 ring-black/6 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Brand Showcase */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-[#F3EDE2] p-9 lg:flex">
          <div
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-25 blur-3xl transition-colors duration-500"
            style={{ backgroundColor: activeMode.accent }}
          />
          <div className="pointer-events-none absolute -right-24 -bottom-24 h-64 w-64 rounded-full bg-[#E05A47]/15 blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-md"
              style={{ backgroundColor: activeMode.accentDeep }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl leading-none font-semibold tracking-tight">
                Conocer
              </h1>
              <p className="mt-1 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                Meet with intention
              </p>
            </div>
          </div>

          <div className="relative z-10 my-10">
            <p
              className="mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-widest uppercase"
              style={{ backgroundColor: activeMode.accentSoft, color: activeMode.textAccent }}
            >
              <span className="h-2 w-2 rounded-full bg-[#2F7D63] animate-online" />
              Inclusive for every orientation
            </p>
            <h2 className="font-display text-4xl leading-[1.1] font-semibold tracking-tight text-[#1F1B18]">
              Meet people{' '}
              <span style={{ color: activeMode.textAccent }}>your way</span>—warm, open, and direct.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#5E554E]">
              Explore the Nearby Grid, send quick taps, switch between Date, Friends, and Network, or swipe the deck. Every gender, pronoun, and sexuality belongs here.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              {[
                { label: 'Modes', val: '3-in-1' },
                { label: 'Inclusive', val: 'All IDs' },
                { label: 'Taps', val: '🔥 👋 ⚡' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-white/80 p-3 shadow-2xs ring-1 ring-black/6"
                >
                  <p className="text-[10px] font-bold tracking-wider text-[#6E655E] uppercase">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-[#1F1B18]">{stat.val}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 text-xs text-[#6E655E]">
            <ShieldCheck className="h-4 w-4 text-[#2F7D63]" />
            <span>18+ community · Private, encrypted &amp; inclusive</span>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="flex flex-col justify-center p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                style={{ backgroundColor: activeMode.accentDeep }}
              >
                <Sparkles className="h-4.5 w-4.5" />
              </div>
              <span className="font-display text-xl font-semibold">Conocer</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-[10px] font-bold text-[#6E655E] ring-1 ring-black/6">
              18+ · Inclusive
            </span>
          </div>

          {/* Toggle Pills */}
          <div className="mb-6 flex rounded-full bg-[#FAF6F0] p-1 ring-1 ring-black/6">
            <button
              type="button"
              onClick={() => switchView('login')}
              className={`flex-1 rounded-full py-2 text-xs font-bold transition ${
                view === 'login' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
              }`}
              style={
                view === 'login'
                  ? { backgroundColor: activeMode.accentDeep, color: activeMode.accentInk }
                  : undefined
              }
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => switchView('signup')}
              className={`flex-1 rounded-full py-2 text-xs font-bold transition ${
                view === 'signup' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
              }`}
              style={
                view === 'signup'
                  ? { backgroundColor: activeMode.accentDeep, color: activeMode.accentInk }
                  : undefined
              }
            >
              Create Account
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleSubmit}
              className="space-y-3"
            >
              <div>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1F1B18]">
                  {view === 'login' ? 'Welcome back' : 'Join Conocer'}
                </h2>
                <p className="mt-1 text-xs text-[#6E655E]">
                  {authMethod === 'phone'
                    ? 'Sign in quickly with your mobile number via SMS OTP.'
                    : view === 'login'
                      ? 'Sign in to check your nearby grid, taps, and messages.'
                      : 'Set up your profile in seconds—optional identity & pronouns.'}
                </p>
              </div>

              {/* Email vs Phone OTP Switcher */}
              <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FAF6F0] p-1 ring-1 ring-black/6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('email')
                    setError('')
                    setOtpNotice('')
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
                    authMethod === 'email' ? 'bg-white text-[#1F1B18] shadow-xs' : 'text-[#6E655E]'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod('phone')
                    setError('')
                    setInfoMsg('')
                    setOtpSent(false)
                    setOtpCode('')
                    setOtpNotice('')
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-bold transition ${
                    authMethod === 'phone' ? 'bg-white text-[#1F1B18] shadow-xs' : 'text-[#6E655E]'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  Phone OTP
                </button>
              </div>

              {authMethod === 'phone' ? (
                <div className="space-y-3">
                  <label className="relative block">
                    <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value)
                        if (otpSent) {
                          setOtpSent(false)
                          setOtpCode('')
                          setOtpNotice('')
                        }
                      }}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-3 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                  </label>

                  {otpSent && (
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      className="w-full rounded-2xl bg-[#FAF6F0] px-4 py-2.5 text-center font-mono text-sm font-bold tracking-[0.35em] text-[#1F1B18] ring-1 ring-black/8 placeholder:tracking-normal placeholder:font-sans placeholder:font-normal placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                  )}

                  {otpNotice && (
                    <div className="rounded-xl bg-[#2F7D63]/12 px-3.5 py-2.5 text-xs font-medium text-[#1E5341] ring-1 ring-[#2F7D63]/20">
                      {otpNotice}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {view === 'signup' && (
                <>
                  <div className="grid grid-cols-[1fr_84px] gap-2.5">
                    <label className="relative block">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="First name"
                        className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-3 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                      />
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="Age"
                      aria-label="Age"
                      className="w-full rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-center text-sm font-bold text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                  </div>

                  <label className="relative block">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Neighborhood or city"
                      className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-3 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    />
                  </label>

                  {/* Optional Inclusive Identity & Orientation */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      aria-label="Gender identity"
                      className="w-full rounded-2xl bg-[#FAF6F0] px-2.5 py-2.5 text-xs font-semibold text-[#1F1B18] ring-1 ring-black/8 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    >
                      <option value="Prefer not to say">Gender (opt.)</option>
                      {GENDER_OPTIONS.filter((g) => g !== 'Prefer not to say').map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>

                    <select
                      value={pronouns}
                      onChange={(e) => setPronouns(e.target.value)}
                      aria-label="Pronouns"
                      className="w-full rounded-2xl bg-[#FAF6F0] px-2.5 py-2.5 text-xs font-semibold text-[#1F1B18] ring-1 ring-black/8 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    >
                      {PRONOUN_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>

                    <select
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value)}
                      aria-label="Sexual orientation"
                      className="w-full rounded-2xl bg-[#FAF6F0] px-2.5 py-2.5 text-xs font-semibold text-[#1F1B18] ring-1 ring-black/8 focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                    >
                      <option value="Prefer not to say">Orientation (opt.)</option>
                      {ORIENTATION_OPTIONS.filter((o) => o !== 'Prefer not to say').map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                      Start in mode
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {MODE_OPTIONS.map((opt) => {
                        const Icon = opt.icon
                        const active = selectedMode === opt.id
                        const cfg = MODES[opt.id]
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedMode(opt.id)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold ring-1 transition ${
                              active ? '' : 'bg-[#FAF6F0] text-[#6E655E] ring-black/6 hover:text-[#1F1B18]'
                            }`}
                            style={
                              active
                                ? {
                                    backgroundColor: cfg.accentSoft,
                                    color: cfg.textAccent,
                                    borderColor: cfg.accent,
                                  }
                                : undefined
                            }
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {opt.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </>
              )}

              <label className="relative block">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  autoComplete="email"
                  className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-3 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                />
              </label>

              <label className="relative block">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9A9189]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 6 chars)"
                  autoComplete={view === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-2xl bg-[#FAF6F0] py-2.5 pr-11 pl-10 text-sm text-[#1F1B18] ring-1 ring-black/8 placeholder:text-[#9A9189] focus:ring-2 focus:ring-[#F4A922] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#9A9189] hover:text-[#1F1B18]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </label>

              {view === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={loading}
                    className="text-[11px] font-semibold text-[#6E655E] hover:text-[#1F1B18] disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
                </>
              )}

              {infoMsg && (
                <div className="rounded-xl bg-[#2F7D63]/12 px-3.5 py-2.5 text-xs font-medium text-[#1E5341] ring-1 ring-[#2F7D63]/20">
                  {infoMsg}
                </div>
              )}

              {error && (
                <div className="rounded-xl bg-[#E05A47]/12 px-3.5 py-2.5 text-xs font-semibold text-[#B43B2A] ring-1 ring-[#E05A47]/25">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-bold shadow-md transition hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
                style={{ backgroundColor: activeMode.accentDeep, color: activeMode.accentInk }}
              >
                {loading
                  ? 'Please wait…'
                  : authMethod === 'phone'
                    ? otpSent
                      ? 'Verify OTP & Sign In'
                      : 'Send OTP Code'
                    : view === 'login'
                      ? 'Log In'
                      : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.form>
          </AnimatePresence>

          <div className="my-5 flex items-center gap-3 text-[10px] font-bold tracking-widest text-[#9A9189] uppercase">
            <span className="h-px flex-1 bg-black/8" />
            or
            <span className="h-px flex-1 bg-black/8" />
          </div>

          <button
            type="button"
            onClick={onDemoContinue}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FAF6F0] py-3 text-xs font-bold text-[#1F1B18] ring-1 ring-black/10 transition hover:bg-[#F3EDE2]"
          >
            <Sparkles className="h-4 w-4 text-[#DC8E0A]" />
            Continue as Demo (Rohan)
          </button>

          <p className="mt-4 text-center text-[11px] text-[#8B8179]">
            By continuing, you agree to our{' '}
            <button
              type="button"
              onClick={() => onOpenLegal?.('terms')}
              className="font-semibold text-[#1F1B18] underline decoration-black/25 underline-offset-2 hover:decoration-black/60"
            >
              Terms
            </button>
            ,{' '}
            <button
              type="button"
              onClick={() => onOpenLegal?.('privacy')}
              className="font-semibold text-[#1F1B18] underline decoration-black/25 underline-offset-2 hover:decoration-black/60"
            >
              Privacy
            </button>
            {' '}&amp;{' '}
            <button
              type="button"
              onClick={() => onOpenLegal?.('safety')}
              className="font-semibold text-[#1F1B18] underline decoration-black/25 underline-offset-2 hover:decoration-black/60"
            >
              Safety
            </button>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
