import { supabase, isSupabaseConfigured } from './supabase'

const dailyRoomUrl = import.meta.env.VITE_DAILY_ROOM_URL?.trim() || ''
const dailyDomain = import.meta.env.VITE_DAILY_DOMAIN?.trim() || ''

export const isDailyConfigured = Boolean(
  (dailyRoomUrl && !dailyRoomUrl.includes('your-domain')) ||
    (dailyDomain && !dailyDomain.includes('your-domain')),
)

export const isWebRTCSupported = Boolean(
  typeof window !== 'undefined' &&
    typeof RTCPeerConnection !== 'undefined' &&
    isSupabaseConfigured,
)

/**
 * ICE servers configuration: free Google STUN servers by default,
 * plus optional TURN credentials via environment variables if added later.
 */
export function getIceServers() {
  const servers = [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
      ],
    },
  ]

  const turnUrl = import.meta.env.VITE_TURN_URL?.trim()
  const turnUsername = import.meta.env.VITE_TURN_USERNAME?.trim()
  const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL?.trim()
  if (turnUrl && turnUsername && turnCredential) {
    servers.push({
      urls: turnUrl,
      username: turnUsername,
      credential: turnCredential,
    })
  }
  return servers
}

export function makeCallRoomId(userA, userB) {
  return [String(userA || ''), String(userB || '')].sort().join('--')
}

export function getDailyCallUrl({ peerId, type = 'video', userName = 'Guest' }) {
  const base = dailyRoomUrl || (dailyDomain ? `https://${dailyDomain}/conocer-${peerId}` : '')
  if (!base) return null
  const params = new URLSearchParams({
    userName,
    startVideoOff: type === 'audio' ? 'true' : 'false',
  })
  return `${base}${base.includes('?') ? '&' : '?'}${params.toString()}`
}

/**
 * Creates a Supabase Realtime Broadcast signaling channel for a 1-on-1 call room.
 * Resolves `ready` once subscribed so initial offers/answers are never dropped.
 */
export function createWebRTCSignalingChannel(roomId, onSignal) {
  if (!supabase || !isSupabaseConfigured || !roomId) return null

  let resolveReady
  const ready = new Promise((resolve) => {
    resolveReady = resolve
  })

  const channel = supabase
    .channel(`call:${roomId}`, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'signal' }, ({ payload }) => {
      onSignal?.(payload)
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') resolveReady(true)
    })

  return {
    ready,
    async sendSignal(payload) {
      await Promise.race([ready, new Promise((r) => setTimeout(r, 2500))])
      return channel.send({
        type: 'broadcast',
        event: 'signal',
        payload,
      })
    },
    close() {
      supabase.removeChannel(channel)
    },
  }
}

/**
 * Subscribe to incoming call invites sent directly to `userId`.
 */
export function subscribeIncomingCalls(userId, onEvent) {
  if (!supabase || !isSupabaseConfigured || !userId) return () => {}

  const channel = supabase
    .channel(`user-call:${userId}`, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'call-event' }, ({ payload }) => {
      onEvent?.(payload)
    })
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

/**
 * Send a one-off ring / cancel / decline event to a specific user's personal channel.
 */
export async function sendUserCallEvent(targetUserId, payload) {
  if (!supabase || !isSupabaseConfigured || !targetUserId) return false
  const channel = supabase.channel(`user-call:${targetUserId}`, {
    config: { broadcast: { self: false } },
  })
  try {
    await new Promise((resolve) => {
      const timer = setTimeout(resolve, 2500)
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timer)
          resolve()
        }
      })
    })
    await channel.send({
      type: 'broadcast',
      event: 'call-event',
      payload,
    })
    return true
  } catch {
    return false
  } finally {
    setTimeout(() => {
      supabase.removeChannel(channel)
    }, 800)
  }
}
