import { supabase, isSupabaseConfigured } from './supabase'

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
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(session)
    })
    return () => data.subscription.unsubscribe()
  },

  async signUpWithEmail({ email, password, metadata }) {
    if (!supabase) return { demo: true }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: metadata },
    })
    if (error) throw error
    return { data, demo: false }
  },

  async signInWithEmail({ email, password }) {
    if (!supabase) return { demo: true }
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    return { data, demo: false }
  },

  async sendPhoneOtp(phone) {
    if (!supabase) return { demo: true }
    const { error } = await supabase.auth.signInWithOtp({ phone })
    if (error) throw error
    return { demo: false }
  },

  async verifyPhoneOtp({ phone, token }) {
    if (!supabase) {
      if (token !== '123456') {
        throw new Error('Invalid verification code. Please check the 6-digit code and try again.')
      }
      return { demo: true }
    }
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: 'sms',
    })
    if (error) throw error
    return { data, demo: false }
  },

  async signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
  },
}
