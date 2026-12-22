import { supabase, isSupabaseConfigured } from './supabase'

function mapAuthError(error, context = 'auth') {
  const raw = error?.message || ''
  const code = error?.code || ''
  const lower = raw.toLowerCase()

  if (
    code === 'otp_disabled' ||
    lower.includes('phone provider') ||
    lower.includes('unsupported phone') ||
    lower.includes('sms') && lower.includes('disabled')
  ) {
    return 'Phone OTP login is not enabled yet. Please sign in with Email or enable Phone + Twilio in Supabase Auth settings.'
  }
  if (
    code === 'user_not_found' ||
    lower.includes('signups not allowed') ||
    lower.includes('user not found')
  ) {
    return context === 'phone'
      ? 'This phone number is not registered. Please switch to Create Account first.'
      : 'No account found with these details. Please create an account first.'
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password, or this account is not registered yet.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address first — check your inbox for the confirmation link.'
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email or phone already exists. Please log in instead.'
  }
  if (lower.includes('rate limit') || lower.includes('over_sms_send_rate_limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Too many attempts. Please wait a minute before trying again.'
  }
  if (lower.includes('token has expired') || lower.includes('invalid') && lower.includes('otp')) {
    return 'Invalid or expired OTP code. Request a new code and try again.'
  }
  return raw || 'Authentication failed. Please try again.'
}

export const authService = {
  isLive: isSupabaseConfigured,

  async getSession() {
    if (!supabase) return null
    const { data, error } = await supabase.auth.getSession()
    if (error) return null
    return data.session
  },

  onAuthStateChange(callback) {
    if (!supabase) return () => {}
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session)
    })
    return () => data.subscription.unsubscribe()
  },

  async signUpWithEmail({ email, password, metadata }) {
    if (!supabase) return { demo: true, needsEmailConfirm: false }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: window.location.origin,
      },
    })
    if (error) throw new Error(mapAuthError(error, 'email'))
    // Supabase returns an empty identities array when email is already registered (anti-enumeration)
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Please log in instead.')
    }
    return {
      data,
      demo: false,
      needsEmailConfirm: Boolean(data?.user && !data?.session),
    }
  },

  async signInWithEmail({ email, password }) {
    if (!supabase) return { demo: true }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw new Error(mapAuthError(error, 'email'))
    return { data, demo: false }
  },

  async resetPassword(email) {
    if (!supabase) return { demo: true }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    if (error) throw new Error(mapAuthError(error, 'email'))
    return { demo: false }
  },

  async sendPhoneOtp(phone, { isSignup = false } = {}) {
    if (!supabase) {
      if (!isSignup) {
        throw new Error('This phone number is not registered. Please create an account first.')
      }
      return { demo: true }
    }
    const { error } = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: isSignup },
    })
    if (error) throw new Error(mapAuthError(error, 'phone'))
    return { demo: false }
  },

  async verifyPhoneOtp({ phone, token }) {
    if (!supabase) {
      if (!/^\d{6}$/.test(token)) {
        throw new Error('Please enter a valid 6-digit verification code.')
      }
      return { demo: true }
    }
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    })
    if (error) throw new Error(mapAuthError(error, 'phone'))
    return { data, demo: false }
  },

  async signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
  },
}
