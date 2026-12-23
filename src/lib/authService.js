import { supabase, isSupabaseConfigured } from './supabase'

function mapAuthError(error) {
  const raw = error?.message || ''
  const lower = raw.toLowerCase()

  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password, or this account is not registered yet.'
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email address first — check your inbox for the confirmation link.'
  }
  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email already exists. Please log in instead.'
  }
  if (lower.includes('rate limit') || lower.includes('over_email_send_rate_limit')) {
    return 'Too many attempts. Please wait a minute before trying again.'
  }
  if (lower.includes('user not found')) {
    return 'No account found with this email. Please create an account first.'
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
    if (!supabase) {
      throw new Error('Authentication service is not configured yet.')
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata,
        emailRedirectTo: window.location.origin,
      },
    })
    if (error) throw new Error(mapAuthError(error))
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Please log in instead.')
    }
    return {
      data,
      needsEmailConfirm: Boolean(data?.user && !data?.session),
    }
  },

  async signInWithEmail({ email, password }) {
    if (!supabase) {
      throw new Error('Authentication service is not configured yet.')
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw new Error(mapAuthError(error))
    return { data }
  },

  async resetPassword(email) {
    if (!supabase) {
      throw new Error('Authentication service is not configured yet.')
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin,
    })
    if (error) throw new Error(mapAuthError(error))
    return true
  },

  async signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
  },
}
