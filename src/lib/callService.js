import { supabase, isSupabaseConfigured } from './supabase'

const dailyRoomUrl = import.meta.env.VITE_DAILY_ROOM_URL?.trim() || ''
const dailyDomain = import.meta.env.VITE_DAILY_DOMAIN?.trim() || ''

export const isDailyConfigured = Boolean(
  (dailyRoomUrl && !dailyRoomUrl.includes('your-domain')) ||
    (dailyDomain && !dailyDomain.includes('your-domain')),
)

/**
 * Returns a Daily.co room URL when configured.
 * Note: For production per-call rooms, mint rooms & meeting tokens from a
 * Supabase Edge Function using your private DAILY_API_KEY (never in frontend code).
 */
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
 * Lightweight WebRTC signaling channel over Supabase Realtime Broadcast.
 * Lets two online peers exchange SDP offers/answers and ICE candidates
 * without exposing a dedicated signaling server.
 */
export function createWebRTCSignalingChannel(roomId, onSignal) {
  if (!supabase || !isSupabaseConfigured) return null

  const channel = supabase
    .channel(`call:${roomId}`, {
      config: { broadcast: { self: false } },
    })
    .on('broadcast', { event: 'signal' }, ({ payload }) => {
      onSignal(payload)
    })
    .subscribe()

  return {
    sendSignal(payload) {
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
