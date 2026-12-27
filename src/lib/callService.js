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

  let isReady = false
  let resolveReady
  const ready = new Promise((resolve) => {
    resolveReady = resolve
  })

  const channel = supabase
    .channel(`call:${roomId}`, {
      config: { broadcast: { self: false, ack: true } },
    })
    .on('broadcast', { event: 'signal' }, ({ payload }) => {
      onSignal?.(payload)
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        isReady = true
        resolveReady(true)
      }
    })

  return {
    ready,
    async sendSignal(payload) {
      if (!isReady) {
        await Promise.race([ready, new Promise((r) => setTimeout(r, 3000))])
      }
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
 * Keep this mounted for the entire logged-in session (do NOT tear down on call state changes).
 */
export function subscribeIncomingCalls(userId, onEvent) {
  if (!supabase || !isSupabaseConfigured || !userId) return () => {}

  const topic = `user-call:${userId}`
  const channel = supabase
    .channel(topic, {
      config: { broadcast: { self: false, ack: true } },
    })
    .on('broadcast', { event: 'call-event' }, ({ payload }) => {
      onEvent?.(payload)
    })
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}

// Persistent outbound channels cache so rapid invites/retries never collide with removeChannel()
const outboundChannels = new Map()

function getOrCreateOutboundChannel(targetUserId) {
  const key = String(targetUserId)
  const existing = outboundChannels.get(key)
  if (existing && existing.channel.state !== 'closed' && existing.channel.state !== 'errored') {
    return existing
  }

  let isReady = false
  let resolveReady
  const ready = new Promise((resolve) => {
    resolveReady = resolve
  })

  // Use a separate sender-only topic alias? No — receivers listen on `user-call:${targetUserId}`.
  // Reuse the same topic instance safely without tearing it down after 800ms.
  const channel = supabase
    .channel(`user-call:${key}`, {
      config: { broadcast: { self: false, ack: true } },
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        isReady = true
        resolveReady(true)
      }
    })

  const entry = {
    channel,
    ready,
    get isReady() {
      return isReady || channel.state === 'joined'
    },
  }
  outboundChannels.set(key, entry)
  return entry
}

/**
 * Send a ring / cancel / decline event to a specific user's personal channel.
 * Reuses a persistent channel so invites never get dropped by premature teardown.
 */
export async function sendUserCallEvent(targetUserId, payload) {
  if (!supabase || !isSupabaseConfigured || !targetUserId) return false
  try {
    const entry = getOrCreateOutboundChannel(targetUserId)
    if (!entry.isReady) {
      await Promise.race([entry.ready, new Promise((r) => setTimeout(r, 3500))])
    }
    const res = await entry.channel.send({
      type: 'broadcast',
      event: 'call-event',
      payload,
    })
    if (res !== 'ok') {
      // Retry once by resetting the cached channel in case it went stale
      try {
        supabase.removeChannel(entry.channel)
      } catch {
        // ignore
      }
      outboundChannels.delete(String(targetUserId))
      const retryEntry = getOrCreateOutboundChannel(targetUserId)
      await Promise.race([retryEntry.ready, new Promise((r) => setTimeout(r, 3500))])
      const retryRes = await retryEntry.channel.send({
        type: 'broadcast',
        event: 'call-event',
        payload,
      })
      return retryRes === 'ok'
    }
    return true
  } catch {
    return false
  }
}

/**
 * Clean up cached outbound channels on logout.
 */
export function cleanupOutboundCallChannels() {
  if (!supabase) return
  outboundChannels.forEach((entry) => {
    try {
      supabase.removeChannel(entry.channel)
    } catch {
      // ignore
    }
  })
  outboundChannels.clear()
}
