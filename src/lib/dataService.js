import { supabase, isSupabaseConfigured } from './supabase'

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/:(.*?);/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg'
  const binary = atob(base64)
  const arr = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i)
  return new Blob([arr], { type: mime })
}

export const dataService = {
  isLive: isSupabaseConfigured,

  async fetchMyProfile(userId) {
    if (!supabase || !userId) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return data
  },

  async upsertProfile(userId, profile, { mode = 'date', location = null } = {}) {
    if (!supabase || !userId) return null
    const safeAge = Math.min(99, Math.max(18, Number(profile.age) || 25))
    const payload = {
      id: userId,
      name: (profile.name || '').trim() || 'Member',
      age: safeAge,
      city: profile.city || '',
      role: profile.role || '',
      company: profile.company || '',
      bio: profile.bio || '',
      intent: profile.intent || 'Dates & Chat',
      mode: mode === 'date' ? 'date' : 'date',
      gender: profile.gender || 'Prefer not to say',
      pronouns: profile.pronouns || 'they/them',
      orientation: profile.orientation || 'Prefer not to say',
      relationship_style: profile.relationshipStyle || 'Prefer not to say',
      show_identity_on_profile: profile.showIdentityOnProfile ?? true,
      hide_exact_distance: Boolean(profile.hideExactDistance),
      incognito: Boolean(profile.incognito),
      hide_from_contacts: Boolean(profile.hideFromContacts),
      right_now_status: profile.rightNowStatus || '',
      opening_move: profile.openingMove || '',
      interests: Array.isArray(profile.interests) ? profile.interests : [],
      photos: Array.isArray(profile.photos) ? profile.photos.filter(Boolean) : [],
      online: profile.online ?? true,
      last_active: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    if (
      location &&
      location.source === 'gps' &&
      typeof location.lat === 'number' &&
      typeof location.lng === 'number'
    ) {
      payload.lat = location.lat
      payload.lng = location.lng
    }
    const { data, error } = await supabase.from('profiles').upsert(payload).select().single()
    if (error) throw error
    return data
  },

  async fetchNearbyProfiles() {
    if (!supabase) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('last_active', { ascending: false })
      .limit(200)
    if (error) throw error
    return data
  },

  subscribeProfiles(onChange) {
    if (!supabase) return () => {}
    const channel = supabase
      .channel('public:profiles')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => onChange(),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  },

  async updateLocation(userId, lat, lng) {
    if (!supabase || !userId) return null
    const { error } = await supabase
      .from('profiles')
      .update({ lat, lng, last_active: new Date().toISOString() })
      .eq('id', userId)
    if (error) throw error
    return true
  },

  async fetchNearbyProfilesGeo({
    mode,
    userLat,
    userLng,
    maxDistanceKm = 25,
    minAge = 18,
    maxAge = 99,
  }) {
    if (!supabase) return null
    const { data, error } = await supabase.rpc('get_nearby_profiles', {
      target_mode: mode,
      user_lat: userLat,
      user_lng: userLng,
      max_distance_km: maxDistanceKm,
      min_age: minAge,
      max_age: maxAge,
    })
    if (error) throw error
    return data
  },

  async uploadPhoto(userId, dataUrlOrFile, bucket = 'avatars') {
    if (!supabase || !userId) return null
    const blob =
      typeof dataUrlOrFile === 'string' && dataUrlOrFile.startsWith('data:')
        ? dataUrlToBlob(dataUrlOrFile)
        : dataUrlOrFile
    const path = `${userId}/${Date.now()}.jpg`
    const { error } = await supabase.storage.from(bucket).upload(path, blob, {
      contentType: blob.type || 'image/jpeg',
      upsert: false,
    })
    if (error) throw error
    const { data } = supabase.storage.from(bucket).getPublicUrl(path)
    return data.publicUrl
  },

  async sendMessage({ senderId, receiverId, mode, text, imageUrl, spot, callLog }) {
    if (!supabase || !senderId || !receiverId) return null
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: senderId,
        receiver_id: receiverId,
        mode,
        text,
        image_url: imageUrl || null,
        spot: spot || null,
        call_log: callLog || null,
      })
      .select()
      .single()
    if (error) throw error
    return data
  },

  subscribeMessages(userId, onInsert) {
    if (!supabase || !userId) return () => {}
    const channel = supabase
      .channel(`messages:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${userId}`,
        },
        (payload) => onInsert(payload.new),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  },

  async recordTap({ fromUser, toUser, mode, type }) {
    if (!supabase || !fromUser || !toUser) return null
    const { error } = await supabase.from('taps').insert({
      from_user: fromUser,
      to_user: toUser,
      mode,
      type,
    })
    if (error) throw error
    return true
  },

  async recordSwipe({ fromUser, toUser, mode, direction }) {
    if (!supabase || !fromUser || !toUser) return null
    const { error } = await supabase.from('swipes').upsert({
      from_user: fromUser,
      to_user: toUser,
      mode,
      direction,
    })
    if (error) throw error
    return true
  },

  async submitReport({ reporterId, reportedId, reason }) {
    if (!supabase || !reporterId || !reportedId) return null
    const { error } = await supabase.from('reports').insert({
      reporter_id: reporterId,
      reported_id: reportedId,
      reason: reason || 'Reported from Conocer app',
    })
    if (error) throw error
    return true
  },

  async fetchMyMessages(userId) {
    if (!supabase || !userId) return []
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: true })
      .limit(500)
    if (error) throw error
    return data || []
  },

  async fetchMyTaps(userId) {
    if (!supabase || !userId) return []
    const { data, error } = await supabase
      .from('taps')
      .select('*')
      .or(`from_user.eq.${userId},to_user.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(200)
    if (error) throw error
    return data || []
  },

  subscribeTaps(userId, onInsert) {
    if (!supabase || !userId) return () => {}
    const channel = supabase
      .channel(`taps:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'taps',
          filter: `to_user=eq.${userId}`,
        },
        (payload) => onInsert(payload.new),
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  },

  async fetchMyFavorites(userId) {
    if (!supabase || !userId) return []
    const { data, error } = await supabase
      .from('favorites')
      .select('target_id')
      .eq('user_id', userId)
    if (error) throw error
    return (data || []).map((r) => r.target_id)
  },

  async addFavorite(userId, targetId) {
    if (!supabase || !userId || !targetId) return null
    const { error } = await supabase
      .from('favorites')
      .upsert({ user_id: userId, target_id: targetId })
    if (error) throw error
    return true
  },

  async removeFavorite(userId, targetId) {
    if (!supabase || !userId || !targetId) return null
    const { error } = await supabase
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('target_id', targetId)
    if (error) throw error
    return true
  },

  async fetchMyBlocks(userId) {
    if (!supabase || !userId) return []
    const { data, error } = await supabase
      .from('blocks')
      .select('blocked_id')
      .eq('blocker_id', userId)
    if (error) throw error
    return (data || []).map((r) => r.blocked_id)
  },

  async addBlock(blockerId, blockedId) {
    if (!supabase || !blockerId || !blockedId) return null
    const { error } = await supabase
      .from('blocks')
      .upsert({ blocker_id: blockerId, blocked_id: blockedId })
    if (error) throw error
    return true
  },

  async removeBlock(blockerId, blockedId) {
    if (!supabase || !blockerId || !blockedId) return null
    const { error } = await supabase
      .from('blocks')
      .delete()
      .eq('blocker_id', blockerId)
      .eq('blocked_id', blockedId)
    if (error) throw error
    return true
  },

  async deactivateProfile(userId) {
    if (!supabase || !userId) return true
    const { error } = await supabase
      .from('profiles')
      .update({
        incognito: true,
        online: false,
        last_active: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
    if (error) throw error
    return true
  },

  async reactivateProfile(userId) {
    if (!supabase || !userId) return true
    const { error } = await supabase
      .from('profiles')
      .update({
        incognito: false,
        online: true,
        last_active: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId)
    if (error) throw error
    return true
  },

  async setOnlineStatus(userId, online) {
    if (!supabase || !userId) return
    await supabase
      .from('profiles')
      .update({ online, last_active: new Date().toISOString() })
      .eq('id', userId)
  },

  async deleteOwnProfile(userId) {
    if (!supabase || !userId) return true
    // Try full auth.users + cascade deletion RPC first if installed
    const { error: rpcError } = await supabase.rpc('delete_own_account')
    if (!rpcError) return true

    // Graceful fallback: delete profile row (cascades messages/swipes/taps/favorites/blocks)
    const { error } = await supabase.from('profiles').delete().eq('id', userId)
    if (error) throw error
    return true
  },
}
