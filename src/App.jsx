import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Clock,
  Flame,
  Heart,
  Layers,
  LayoutGrid,
  LogOut,
  MessageCircle,
  RotateCcw,
  Settings,
  Share2,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
  Zap,
} from 'lucide-react'
import {
  DATE_MODE,
  INITIAL_USER,
  TAP_TYPES,
} from './data/profiles'
import NearbyGrid from './components/NearbyGrid'
import ProfileDrawer from './components/ProfileDrawer'
import SwipeCard from './components/SwipeCard'
import MatchModal from './components/MatchModal'
import FiltersModal from './components/FiltersModal'
import ChatView from './components/ChatView'
import LikesView from './components/LikesView'
import ProfileView from './components/ProfileView'
import SettingsView from './components/SettingsView'
import AuthPage from './components/AuthPage'
import CallModal from './components/CallModal'
import IncomingCallModal from './components/IncomingCallModal'
import ShareModal from './components/ShareModal'
import LegalModal from './components/LegalModal'
import LocationPromptModal from './components/LocationPromptModal'
import AvatarImage from './components/AvatarImage'
import { shareLink } from './utils/shareApp'
import { authService } from './lib/authService'
import { dataService } from './lib/dataService'
import {
  cleanupOutboundCallChannels,
  makeCallRoomId,
  sendUserCallEvent,
  subscribeIncomingCalls,
} from './lib/callService'
import {
  haversineDistanceMeters,
  requestUserLocation,
} from './utils/location'

const STORAGE_KEY = 'conocer_app_state_v3'

const DEFAULT_FILTERS = {
  minAge: 18,
  maxAge: 60,
  maxDistance: 500,
  worldwide: true,
  verifiedOnly: false,
  onlineOnly: false,
  showMe: ['everyone'],
  orientations: [],
  relationshipStyles: [],
  interests: [],
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export default function App() {
  const saved = useMemo(() => loadState(), [])

  const mode = 'date'
  const [isAuthenticated, setIsAuthenticated] = useState(saved?.isAuthenticated ?? false)
  const [recoveryMode, setRecoveryMode] = useState(false)
  const [account, setAccount] = useState(saved?.account || null)
  const [tab, setTab] = useState('discover') // 'discover' | 'taps' | 'chats' | 'profile' | 'settings'
  const [discoverView, setDiscoverView] = useState(saved?.discoverView || 'grid') // 'grid' | 'swipe'
  const [quickFilter, setQuickFilter] = useState('all')
  const [user, setUser] = useState(saved?.user || INITIAL_USER)
  const [swipes, setSwipes] = useState(saved?.swipes || {})
  const [history, setHistory] = useState([])
  const [matches, setMatches] = useState(saved?.matches || [])
  const [taps, setTaps] = useState(saved?.taps || [])
  const [favorites, setFavorites] = useState(saved?.favorites || [])
  const [superWavesLeft, setSuperWavesLeft] = useState(
    typeof saved?.superWavesLeft === 'number' ? saved.superWavesLeft : 3,
  )
  const [blockedIds, setBlockedIds] = useState(saved?.blockedIds || [])
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    ...(saved?.filters || {}),
    worldwide: saved?.filters?.worldwide ?? true,
    minAge: Math.min(18, saved?.filters?.minAge ?? 18),
    maxAge: Math.max(60, saved?.filters?.maxAge ?? 60),
  }))
  const [refreshTick, setRefreshTick] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [activeMatchId, setActiveMatchId] = useState(null)
  const [selectedProfile, setSelectedProfile] = useState(null)
  const [matchModalProfile, setMatchModalProfile] = useState(null)
  const [activeCall, setActiveCall] = useState(null) // { profile, type, role, roomId, callId }
  const activeCallRef = useRef(null)
  const [incomingCall, setIncomingCall] = useState(null)

  useEffect(() => {
    activeCallRef.current = activeCall
  }, [activeCall])
  const [shareOpen, setShareOpen] = useState(false)
  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' })
  const [contacts, setContacts] = useState(saved?.contacts || [])
  const [userLocation, setUserLocation] = useState(() =>
    saved?.userLocation?.source === 'gps'
      ? saved.userLocation
      : { lat: null, lng: null, source: 'none' },
  )
  const [locating, setLocating] = useState(false)
  const [locationPromptDismissed, setLocationPromptDismissed] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [remoteProfiles, setRemoteProfiles] = useState([])
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [exitDirection, setExitDirection] = useState(null)
  const [typingId, setTypingId] = useState(null)
  const [toast, setToast] = useState(null)

  const modeConfig = DATE_MODE

  const resetLocalUserState = useCallback(() => {
    setIsAuthenticated(false)
    setAccount(null)
    setUser(INITIAL_USER)
    setSwipes({})
    setHistory([])
    setMatches([])
    setTaps([])
    setFavorites([])
    setBlockedIds([])
    setRemoteProfiles([])
    setActiveMatchId(null)
    setSelectedProfile(null)
    setMatchModalProfile(null)
    setActiveCall(null)
    setIncomingCall(null)
    cleanupOutboundCallChannels()
    setTab('discover')
    setQuickFilter('all')
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (!isAuthenticated) return
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          mode,
          isAuthenticated,
          account,
          discoverView,
          user,
          swipes,
          matches,
          taps,
          favorites,
          superWavesLeft,
          blockedIds,
          contacts,
          userLocation,
          filters,
        }),
      )
    } catch {
      setToast('Storage is nearly full — remove a large photo to keep saving changes.')
    }
  }, [mode, isAuthenticated, account, discoverView, user, swipes, matches, taps, favorites, superWavesLeft, blockedIds, contacts, userLocation, filters])

  const showToast = useCallback((msg) => {
    setToast(msg)
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev))
    }, 2600)
  }, [])

  const normalizeOwnProfile = useCallback((row) => ({
    id: row.id,
    name: row.name || '',
    age: row.age || 24,
    city: row.city || '',
    role: row.role || '',
    company: row.company || '',
    bio: row.bio || '',
    intent: row.intent || 'Dates & Chat',
    gender: row.gender || 'Prefer not to say',
    pronouns: row.pronouns || 'they/them',
    orientation: row.orientation || 'Prefer not to say',
    relationshipStyle: row.relationship_style || 'Prefer not to say',
    showIdentityOnProfile: row.show_identity_on_profile ?? true,
    hideExactDistance: Boolean(row.hide_exact_distance),
    incognito: Boolean(row.incognito),
    hideFromContacts: Boolean(row.hide_from_contacts),
    rightNowStatus: row.right_now_status || '',
    openingMove: row.opening_move || '',
    interests: Array.isArray(row.interests) ? row.interests : [],
    lookingFor: Array.isArray(row.looking_for) ? row.looking_for : [],
    photos: Array.isArray(row.photos) ? row.photos.filter(Boolean) : [],
    verified: Boolean(row.verified),
    online: row.online ?? true,
    lat: typeof row.lat === 'number' ? row.lat : null,
    lng: typeof row.lng === 'number' ? row.lng : null,
    fallbackGradient: 'from-amber-400 via-orange-400 to-rose-400',
  }), [])

  const normalizeRemoteProfile = useCallback((row) => {
    const hasDistance = row.distance_meters !== undefined && row.distance_meters !== null
    const meters = hasDistance ? Math.max(0, Math.round(Number(row.distance_meters))) : null
    const photos = Array.isArray(row.photos) ? row.photos.filter(Boolean) : []
    return {
      id: row.id,
      mode: 'date',
      name: row.name || 'Member',
      age: row.age || 24,
      city: row.city || 'Worldwide',
      role: row.role || 'Member',
      company: row.company || '',
      bio: row.bio || '',
      intent: row.intent || 'Dates & Chat',
      gender: row.gender || 'Prefer not to say',
      pronouns: row.pronouns || 'they/them',
      orientation: row.orientation || 'Prefer not to say',
      relationshipStyle: row.relationship_style || 'Prefer not to say',
      rightNowStatus: row.right_now_status || '',
      openingMove: row.opening_move || '',
      interests: Array.isArray(row.interests) ? row.interests : [],
      lookingFor: Array.isArray(row.looking_for) ? row.looking_for : [],
      photos: photos.length > 0 ? photos : [''],
      verified: Boolean(row.verified),
      online: Boolean(row.online),
      isFresh: true,
      lastActive: row.online ? 'Online now' : 'Recently active',
      lat: typeof row.lat === 'number' ? row.lat : null,
      lng: typeof row.lng === 'number' ? row.lng : null,
      distanceMeters: meters,
      distanceKm: meters != null ? Number((meters / 1000).toFixed(2)) : null,
      fallbackGradient: 'from-amber-400 via-orange-400 to-rose-400',
    }
  }, [])

  const isLiveUser = Boolean(dataService.isLive && account?.userId)

  // Fetch ALL visible live profiles from Supabase (worldwide by default; PostGIS radius when limited)
  useEffect(() => {
    if (!isLiveUser || !isAuthenticated) return undefined
    let active = true
    const loadProfiles = async () => {
      setRefreshing(true)
      try {
        let rows = null
        const useWorldwide = filters.worldwide ?? true
        if (!useWorldwide && userLocation?.source === 'gps') {
          rows = await dataService.fetchNearbyProfilesGeo({
            mode,
            userLat: userLocation.lat,
            userLng: userLocation.lng,
            maxDistanceKm: filters.maxDistance,
            minAge: filters.minAge,
            maxAge: filters.maxAge,
          })
        } else {
          rows = await dataService.fetchNearbyProfiles()
        }
        if (!active || !Array.isArray(rows)) return
        setRemoteProfiles(
          rows
            .filter((row) => row.id !== account.userId)
            .map(normalizeRemoteProfile),
        )
      } catch (err) {
        if (active) {
          showToast(`Could not load profiles: ${err?.message || 'check database permissions'}`)
        }
      } finally {
        if (active) setRefreshing(false)
      }
    }
    loadProfiles()
    const unsub = dataService.subscribeProfiles(() => {
      if (active) loadProfiles()
    })
    return () => {
      active = false
      unsub()
    }
  }, [
    isLiveUser,
    isAuthenticated,
    account?.userId,
    mode,
    userLocation.source,
    userLocation.lat,
    userLocation.lng,
    filters.worldwide,
    filters.maxDistance,
    filters.minAge,
    filters.maxAge,
    refreshTick,
    showToast,
    normalizeRemoteProfile,
  ])

  // Hydrate & subscribe live messages, taps, favorites, and blocks
  useEffect(() => {
    if (!isLiveUser || !isAuthenticated || !account?.userId) return undefined
    let active = true
    const uid = account.userId

    const hydrateSocial = async () => {
      try {
        const [dbMessages, dbTaps, dbFavs, dbBlocks] = await Promise.all([
          dataService.fetchMyMessages(uid),
          dataService.fetchMyTaps(uid),
          dataService.fetchMyFavorites(uid),
          dataService.fetchMyBlocks(uid),
        ])
        if (!active) return

        if (Array.isArray(dbFavs)) setFavorites(dbFavs)
        if (Array.isArray(dbBlocks)) setBlockedIds(dbBlocks)

        if (Array.isArray(dbTaps)) {
          setTaps(
            dbTaps.map((t) => ({
              id: t.id,
              profileId: t.from_user === uid ? t.to_user : t.from_user,
              mode: 'date',
              type: t.type,
              direction: t.from_user === uid ? 'sent' : 'received',
              timestamp: new Date(t.created_at).getTime(),
            })),
          )
        }

        if (Array.isArray(dbMessages) && dbMessages.length > 0) {
          const grouped = {}
          dbMessages.forEach((m) => {
            const peerId = m.sender_id === uid ? m.receiver_id : m.sender_id
            if (!grouped[peerId]) grouped[peerId] = []
            grouped[peerId].push({
              id: m.id,
              sender: m.sender_id === uid ? 'me' : 'them',
              text: m.text || '',
              image: m.image_url || undefined,
              spot: m.spot || undefined,
              callLog: m.call_log || undefined,
              timestamp: new Date(m.created_at).getTime(),
            })
          })
          setMatches((prev) => {
            const merged = [...prev]
            Object.entries(grouped).forEach(([peerId, msgs]) => {
              const idx = merged.findIndex((t) => t.profileId === peerId)
              const lastTs = msgs[msgs.length - 1]?.timestamp || Date.now()
              if (idx >= 0) {
                merged[idx] = { ...merged[idx], messages: msgs }
              } else {
                merged.push({
                  profileId: peerId,
                  mode: 'date',
                  matchedAt: lastTs,
                  expiresAt: lastTs + 1000 * 60 * 60 * 24,
                  extended: true,
                  unread: false,
                  messages: msgs,
                })
              }
            })
            return merged
          })
        }
      } catch {
        // Keep app usable even if a secondary table policy isn't applied yet
      }
    }

    hydrateSocial()

    const unsubMsg = dataService.subscribeMessages(uid, (m) => {
      if (!active || !m) return
      const peerId = m.sender_id
      const incoming = {
        id: m.id,
        sender: 'them',
        text: m.text || '',
        image: m.image_url || undefined,
        spot: m.spot || undefined,
        callLog: m.call_log || undefined,
        timestamp: new Date(m.created_at).getTime(),
      }
      setMatches((prev) => {
        const idx = prev.findIndex((t) => t.profileId === peerId)
        if (idx >= 0) {
          const exists = prev[idx].messages.some((x) => x.id === incoming.id)
          if (exists) return prev
          const copy = [...prev]
          copy[idx] = {
            ...copy[idx],
            unread: true,
            messages: [...copy[idx].messages, incoming],
          }
          return copy
        }
        return [
          {
            profileId: peerId,
            mode: 'date',
            matchedAt: incoming.timestamp,
            expiresAt: incoming.timestamp + 1000 * 60 * 60 * 24,
            extended: true,
            unread: true,
            messages: [incoming],
          },
          ...prev,
        ]
      })
      showToast('New message received')
    })

    const unsubTaps = dataService.subscribeTaps(uid, (t) => {
      if (!active || !t) return
      setTaps((prev) => [
        {
          id: t.id,
          profileId: t.from_user,
          mode: 'date',
          type: t.type,
          direction: 'received',
          timestamp: new Date(t.created_at).getTime(),
        },
        ...prev.filter((x) => x.id !== t.id),
      ])
      showToast(t.type === 'superwave' ? '🌊 Someone sent you a SuperWave!' : 'Someone tapped you!')
    })

    return () => {
      active = false
      unsubMsg()
      unsubTaps()
    }
  }, [isLiveUser, isAuthenticated, account?.userId, showToast])

  const handleEnableLocation = useCallback(async () => {
    setLocating(true)
    setLocationError('')
    try {
      const coords = await requestUserLocation({ fuzzMeters: 100 })
      setUserLocation(coords)
      setLocationPromptDismissed(false)
      if (dataService.isLive && account?.userId) {
        try {
          await dataService.updateLocation(account.userId, coords.lat, coords.lng)
          showToast('Live GPS synced — nearby profiles updated')
        } catch (syncErr) {
          showToast(`GPS active locally (sync failed: ${syncErr?.message || 'check connection'})`)
        }
      } else {
        showToast('Live GPS enabled — distances updated (fuzzed for privacy)')
      }
    } catch (err) {
      const msg = err.message || 'Could not access location.'
      setLocationError(msg)
      showToast(msg)
    } finally {
      setLocating(false)
    }
  }, [account?.userId, showToast])

  // Auto-sync GPS silently if browser already granted permission
  useEffect(() => {
    if (!isAuthenticated || userLocation?.source === 'gps') return undefined
    let active = true
    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((res) => {
          if (active && res.state === 'granted') {
            handleEnableLocation()
          }
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [isAuthenticated, userLocation?.source, handleEnableLocation])

  // All profiles come strictly from Supabase
  const allProfiles = remoteProfiles

  const modeProfiles = useMemo(
    () =>
      allProfiles
        .filter((p) => !blockedIds.includes(p.id))
        .map((p) => {
          if (
            typeof p.lat === 'number' &&
            typeof p.lng === 'number' &&
            userLocation?.source === 'gps'
          ) {
            const meters = haversineDistanceMeters(
              userLocation.lat,
              userLocation.lng,
              p.lat,
              p.lng,
            )
            return {
              ...p,
              distanceMeters: meters,
              distanceKm: Number((meters / 1000).toFixed(2)),
            }
          }
          return p
        })
        .sort((a, b) => {
          const da = a.distanceMeters == null ? Number.MAX_SAFE_INTEGER : a.distanceMeters
          const db = b.distanceMeters == null ? Number.MAX_SAFE_INTEGER : b.distanceMeters
          return da - db
        }),
    [allProfiles, mode, blockedIds, userLocation],
  )

  const modeMatches = useMemo(
    () => matches.filter((m) => !blockedIds.includes(m.profileId)),
    [matches, blockedIds],
  )

  const modeTaps = useMemo(
    () => taps.filter((t) => !blockedIds.includes(t.profileId)),
    [taps, blockedIds],
  )

  const receivedTapMap = useMemo(() => {
    const map = {}
    modeTaps
      .filter((t) => t.direction === 'received')
      .forEach((t) => {
        map[t.profileId] = t.type
      })
    return map
  }, [modeTaps])

  const sentTapMap = useMemo(() => {
    const map = {}
    modeTaps
      .filter((t) => t.direction === 'sent')
      .forEach((t) => {
        map[t.profileId] = t.type
      })
    return map
  }, [modeTaps])

  const sentTapIds = useMemo(() => Object.keys(sentTapMap), [sentTapMap])

  const unreadCount = useMemo(
    () => matches.filter((m) => m.unread && !blockedIds.includes(m.profileId)).length,
    [matches, blockedIds],
  )

  const admirers = useMemo(() => {
    const matchedIds = new Set(matches.map((m) => m.profileId))
    return modeProfiles.filter(
      (p) => p.likesYou && !matchedIds.has(p.id) && swipes[p.id] !== 'left',
    )
  }, [modeProfiles, matches, swipes])

  const baseFiltered = useMemo(
    () =>
      modeProfiles.filter((p) => {
        if (p.age < filters.minAge || p.age > filters.maxAge) return false
        const useWorldwide = filters.worldwide ?? true
        if (!useWorldwide && typeof p.distanceKm === 'number' && p.distanceKm > filters.maxDistance) {
          return false
        }
        if (filters.verifiedOnly && !p.verified) return false
        if (filters.onlineOnly && !p.online) return false
        const showMe = filters.showMe || ['everyone']
        if (!showMe.includes('everyone') && !showMe.includes(p.gender)) return false
        const orients = filters.orientations || []
        if (orients.length > 0 && !orients.includes(p.orientation)) return false
        const relStyles = filters.relationshipStyles || []
        if (relStyles.length > 0 && !relStyles.includes(p.relationshipStyle)) return false
        if (
          filters.interests.length > 0 &&
          !filters.interests.some((tag) => p.interests.includes(tag))
        ) {
          return false
        }
        return true
      }),
    [modeProfiles, filters],
  )

  const gridProfiles = useMemo(() => {
    if (quickFilter === 'online') return baseFiltered.filter((p) => p.online)
    if (quickFilter === 'fresh') return baseFiltered.filter((p) => p.isFresh)
    if (quickFilter === 'favorites') return baseFiltered.filter((p) => favorites.includes(p.id))
    if (quickFilter === 'tapped') return baseFiltered.filter((p) => Boolean(receivedTapMap[p.id]))
    return baseFiltered
  }, [baseFiltered, quickFilter, favorites, receivedTapMap])

  const deck = useMemo(() => {
    const matchedIds = new Set(matches.map((m) => m.profileId))
    return baseFiltered.filter((p) => !swipes[p.id] && !matchedIds.has(p.id))
  }, [baseFiltered, matches, swipes])

  const activeFilterCount = useMemo(() => {
    let n = 0
    if (filters.verifiedOnly) n++
    if (filters.onlineOnly) n++
    if ((filters.showMe || ['everyone']).length > 0 && !(filters.showMe || ['everyone']).includes('everyone')) n++
    if (!(filters.worldwide ?? true)) n++
    n += (filters.orientations || []).length
    n += (filters.relationshipStyles || []).length
    if (!(filters.worldwide ?? true) && filters.maxDistance !== DEFAULT_FILTERS.maxDistance) n++
    if (filters.minAge !== DEFAULT_FILTERS.minAge || filters.maxAge !== DEFAULT_FILTERS.maxAge) n++
    n += filters.interests.length
    return n
  }, [filters])

  const ensureThread = useCallback((profile) => {
    setMatches((prev) => {
      if (prev.some((m) => m.profileId === profile.id)) return prev
      return [
        {
          profileId: profile.id,
          mode: profile.mode,
          matchedAt: Date.now(),
          expiresAt: Date.now() + 1000 * 60 * 60 * 24,
          extended: false,
          unread: false,
          messages: [],
        },
        ...prev,
      ]
    })
  }, [])

  const handleOpenMessage = useCallback(
    (profile) => {
      ensureThread(profile)
      setSelectedProfile(null)
      setMatchModalProfile(null)
      setTab('chats')
      setActiveMatchId(profile.id)
      setMatches((prev) =>
        prev.map((m) => (m.profileId === profile.id ? { ...m, unread: false } : m)),
      )
    },
    [ensureThread],
  )

  const handleTap = useCallback(
    (profile, tapType = 'flame') => {
      const meta = TAP_TYPES.find((t) => t.id === tapType) || TAP_TYPES[0]
      setTaps((prev) => {
        const filtered = prev.filter(
          (t) => !(t.profileId === profile.id && t.direction === 'sent'),
        )
        return [
          {
            id: `tap-${Date.now()}`,
            profileId: profile.id,
            mode: 'date',
            type: tapType,
            direction: 'sent',
            timestamp: Date.now(),
          },
          ...filtered,
        ]
      })
      if (dataService.isLive && account?.userId) {
        dataService
          .recordTap({
            fromUser: account.userId,
            toUser: profile.id,
            mode: 'date',
            type: tapType,
          })
          .catch(() => {})
      }
      showToast(`${meta.emoji} Sent ${meta.label} tap to ${profile.name}`)
    },
    [account?.userId, showToast],
  )

  const handleToggleFavorite = useCallback(
    (profileId) => {
      const profile = allProfiles.find((p) => p.id === profileId)
      const exists = favorites.includes(profileId)
      setFavorites((prev) =>
        exists ? prev.filter((id) => id !== profileId) : [...prev, profileId],
      )
      if (dataService.isLive && account?.userId) {
        const req = exists
          ? dataService.removeFavorite(account.userId, profileId)
          : dataService.addFavorite(account.userId, profileId)
        req.catch(() => {})
      }
      showToast(
        exists
          ? `Removed ${profile?.name || 'profile'} from favorites`
          : `Starred ${profile?.name || 'profile'}`,
      )
    },
    [allProfiles, favorites, account?.userId, showToast],
  )

  // Subscribe to incoming WebRTC voice & video calls (kept stable for the whole session)
  useEffect(() => {
    if (!isLiveUser || !isAuthenticated || !account?.userId) return undefined
    const unsub = subscribeIncomingCalls(account.userId, (payload) => {
      if (!payload || !payload.callId) return
      if (payload.kind === 'call-invite') {
        const currentCall = activeCallRef.current
        if (currentCall) {
          if (currentCall.callId !== payload.callId) {
            sendUserCallEvent(payload.fromId, {
              kind: 'call-decline',
              callId: payload.callId,
              fromId: account.userId,
            }).catch(() => {})
          }
          return
        }
        setIncomingCall((prev) => (prev?.callId === payload.callId ? prev : payload))
      } else if (payload.kind === 'call-cancel') {
        setIncomingCall((prev) => (prev?.callId === payload.callId ? null : prev))
      } else if (payload.kind === 'call-decline') {
        setActiveCall((prev) => {
          if (prev?.callId === payload.callId) {
            showToast(`${prev.profile?.name || 'Member'} declined the call`)
            return null
          }
          return prev
        })
      }
    })
    return () => unsub()
  }, [isLiveUser, isAuthenticated, account?.userId, showToast])

  const handleStartCall = useCallback(
    (profile, type = 'video') => {
      ensureThread(profile)
      setSelectedProfile(null)
      const roomId = account?.userId
        ? makeCallRoomId(account.userId, profile.id)
        : `local-${profile.id}`
      setActiveCall({
        profile,
        type,
        role: 'caller',
        roomId,
        callId: `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      })
    },
    [ensureThread, account?.userId],
  )

  const handleAcceptIncomingCall = useCallback(() => {
    if (!incomingCall) return
    const existing = allProfiles.find((p) => p.id === incomingCall.fromId)
    const callerProfile = existing || {
      id: incomingCall.fromId,
      name: incomingCall.callerName || 'Member',
      age: incomingCall.callerAge || '',
      photos: incomingCall.callerPhoto ? [incomingCall.callerPhoto] : [''],
      fallbackGradient: 'from-amber-400 via-orange-400 to-rose-400',
      mode: 'date',
    }
    ensureThread(callerProfile)
    setActiveCall({
      profile: callerProfile,
      type: incomingCall.type || 'video',
      role: 'callee',
      roomId: incomingCall.roomId || makeCallRoomId(account?.userId, incomingCall.fromId),
      callId: incomingCall.callId,
    })
    setIncomingCall(null)
  }, [incomingCall, allProfiles, ensureThread, account?.userId])

  const handleDeclineIncomingCall = useCallback(() => {
    if (!incomingCall) return
    const roomId = incomingCall.roomId || makeCallRoomId(account?.userId, incomingCall.fromId)
    sendUserCallEvent(incomingCall.fromId, {
      kind: 'call-decline',
      callId: incomingCall.callId,
      fromId: account?.userId,
      roomId,
    }).catch(() => {})
    setIncomingCall(null)
    showToast('Call declined')
  }, [incomingCall, account?.userId, showToast])

  const handleEndCall = useCallback(
    (endedCall, durationSec, wasConnected, reason = 'ended') => {
      setActiveCall(null)
      if (!endedCall?.profile) return
      const mins = Math.floor(durationSec / 60)
      const secs = durationSec % 60
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      const label =
        endedCall.type === 'video'
          ? wasConnected
            ? `Video call · ${formatted}`
            : reason === 'declined'
              ? 'Video call declined'
              : 'Missed video call'
          : wasConnected
            ? `Voice call · ${formatted}`
            : reason === 'declined'
              ? 'Voice call declined'
              : 'Missed voice call'

      setMatches((prev) =>
        prev.map((m) =>
          m.profileId === endedCall.profile.id
            ? {
                ...m,
                messages: [
                  ...m.messages,
                  {
                    id: `call-${Date.now()}`,
                    sender: 'me',
                    text: label,
                    callLog: endedCall.type,
                    timestamp: Date.now(),
                  },
                ],
              }
            : m,
        ),
      )
      showToast(label)
    },
    [showToast],
  )

  const handleBlock = useCallback(
    (profile) => {
      setBlockedIds((prev) => (prev.includes(profile.id) ? prev : [...prev, profile.id]))
      setSelectedProfile(null)
      if (activeMatchId === profile.id) setActiveMatchId(null)
      if (dataService.isLive && account?.userId) {
        dataService.addBlock(account.userId, profile.id).catch(() => {})
      }
      showToast(`Blocked ${profile.name}`)
    },
    [activeMatchId, account?.userId, showToast],
  )

  const handleUnblock = useCallback(
    (profileId) => {
      const profile = allProfiles.find((p) => p.id === profileId)
      setBlockedIds((prev) => prev.filter((id) => id !== profileId))
      if (dataService.isLive && account?.userId) {
        dataService.removeBlock(account.userId, profileId).catch(() => {})
      }
      showToast(profile ? `Unblocked ${profile.name}` : 'Unblocked')
    },
    [allProfiles, account?.userId, showToast],
  )

  const blockedProfiles = useMemo(
    () => allProfiles.filter((p) => blockedIds.includes(p.id)),
    [allProfiles, blockedIds],
  )

  const handleReport = useCallback(
    (profile) => {
      setSelectedProfile(null)
      if (dataService.isLive && account?.userId) {
        dataService
          .submitReport({
            reporterId: account.userId,
            reportedId: profile.id,
            reason: 'Reported from Conocer profile drawer',
          })
          .catch(() => {})
      }
      showToast(`Report submitted for ${profile.name}. Thank you for keeping Conocer safe.`)
    },
    [account?.userId, showToast],
  )

  const handleShareApp = useCallback(() => {
    setShareOpen(true)
  }, [])

  const handleAddContact = useCallback((contact) => {
    setContacts((prev) => [contact, ...prev])
  }, [])

  const handleRemoveContact = useCallback((id) => {
    setContacts((prev) => prev.filter((c) => c.id !== id))
  }, [])

  const handleShareProfile = useCallback(
    async (profile) => {
      const shareUrl = `${window.location.origin}/?profile=${encodeURIComponent(profile.id)}`
      const result = await shareLink({
        title: `${profile.name} on Conocer`,
        text: `Check out ${profile.name} (${profile.age}, ${profile.city}) on Conocer!`,
        url: shareUrl,
      })
      if (result.status === 'shared') {
        showToast(`Shared ${profile.name}'s profile`)
      } else if (result.status === 'copied') {
        showToast(`${profile.name}'s profile link copied!`)
      } else if (result.status === 'error') {
        showToast('Could not copy profile link.')
      }
    },
    [showToast],
  )

  const handleSwipe = useCallback(
    (direction) => {
      const top = deck[0]
      if (!top) return
      setExitDirection(direction)

      setTimeout(() => {
        setSwipes((prev) => ({ ...prev, [top.id]: direction }))
        setHistory((prev) => [{ profileId: top.id, direction, mode: 'date' }, ...prev])
        setExitDirection(null)

        if (dataService.isLive && account?.userId) {
          dataService
            .recordSwipe({
              fromUser: account.userId,
              toUser: top.id,
              mode: 'date',
              direction,
            })
            .catch(() => {})
        }

        if (direction === 'right' || direction === 'super') {
          if (direction === 'super') showToast(`⚡ Super Spark sent to ${top.name}`)
          if (top.likesYou || direction === 'super') {
            ensureThread(top)
            setMatchModalProfile(top)
          }
        }
      }, 170)
    },
    [deck, account?.userId, ensureThread, showToast],
  )

  const handleRewind = useCallback(() => {
    const last = history[0]
    if (!last) {
      showToast('Nothing to rewind yet')
      return
    }
    setHistory((prev) => prev.slice(1))
    setSwipes((prev) => {
      const copy = { ...prev }
      delete copy[last.profileId]
      return copy
    })
    const profile = allProfiles.find((p) => p.id === last.profileId)
    showToast(profile ? `Brought ${profile.name} back` : 'Profile restored')
  }, [history, allProfiles, showToast])

  // Keyboard shortcuts for Swipe view
  useEffect(() => {
    if (
      tab !== 'discover' ||
      discoverView !== 'swipe' ||
      matchModalProfile ||
      selectedProfile ||
      activeCall ||
      shareOpen ||
      legalModal.open ||
      filtersOpen
    ) {
      return
    }
    const onKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        handleSwipe('left')
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        handleSwipe('right')
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        handleSwipe('super')
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault()
        handleRewind()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    tab,
    discoverView,
    matchModalProfile,
    selectedProfile,
    activeCall,
    shareOpen,
    legalModal.open,
    filtersOpen,
    handleSwipe,
    handleRewind,
  ])

  const handleLikeBack = (profileId) => {
    const profile = allProfiles.find((p) => p.id === profileId)
    if (!profile) return
    setSwipes((prev) => ({ ...prev, [profileId]: 'right' }))
    ensureThread(profile)
    setMatchModalProfile(profile)
  }

  const handlePassAdmirer = (profileId) => {
    setSwipes((prev) => ({ ...prev, [profileId]: 'left' }))
    showToast('Passed')
  }

  const handleSelectMatch = (profileId) => {
    setActiveMatchId(profileId)
    if (profileId) {
      setMatches((prev) =>
        prev.map((m) => (m.profileId === profileId ? { ...m, unread: false } : m)),
      )
    }
  }

  const handleSendMessage = (profileId, text, extras = {}) => {
    const msg = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'me',
      text,
      ...extras,
      timestamp: Date.now(),
    }

    setMatches((prev) => {
      const exists = prev.some((m) => m.profileId === profileId)
      if (!exists) {
        return [
          {
            profileId,
            mode: 'date',
            matchedAt: Date.now(),
            expiresAt: Date.now() + 1000 * 60 * 60 * 24,
            extended: true,
            unread: false,
            messages: [msg],
          },
          ...prev,
        ]
      }
      return prev.map((m) =>
        m.profileId === profileId
          ? { ...m, messages: [...m.messages, msg], unread: false }
          : m,
      )
    })

    if (matchModalProfile?.id === profileId) {
      setMatchModalProfile(null)
      setTab('chats')
      setActiveMatchId(profileId)
    }

    if (dataService.isLive && account?.userId) {
      dataService
        .sendMessage({
          senderId: account.userId,
          receiverId: profileId,
          mode,
          text,
          imageUrl: extras.image || null,
          spot: extras.spot || null,
          callLog: extras.callLog || null,
        })
        .catch((err) => {
          showToast(`Message failed: ${err?.message || 'check connection'}`)
        })
    }
  }

  const handleForwardMessage = (message, recipientIds) => {
    if (!message || !Array.isArray(recipientIds) || recipientIds.length === 0) return
    const extras = {}
    if (message.image) extras.image = message.image
    if (message.spot) extras.spot = message.spot
    extras.forwarded = true

    recipientIds.forEach((rid) => {
      handleSendMessage(rid, message.text || '', extras)
    })

    if (recipientIds.length === 1) {
      const target = allProfiles.find((p) => p.id === recipientIds[0])
      showToast(target ? `Forwarded to ${target.name}` : 'Message forwarded')
    } else {
      showToast(`Forwarded to ${recipientIds.length} people`)
    }
  }

  const handleToggleReaction = (profileId, messageId, emoji = '❤️') => {
    setMatches((prev) =>
      prev.map((m) => {
        if (m.profileId !== profileId) return m
        return {
          ...m,
          messages: m.messages.map((msg) => {
            if (msg.id !== messageId) return msg
            const current = msg.reaction || ''
            return {
              ...msg,
              reaction: current === emoji ? '' : emoji,
            }
          }),
        }
      }),
    )
  }

  const handleExtendMatch = (profileId) => {
    setMatches((prev) =>
      prev.map((m) =>
        m.profileId === profileId && !m.extended
          ? { ...m, extended: true, expiresAt: m.expiresAt + 1000 * 60 * 60 * 24 }
          : m,
      ),
    )
    showToast('Timer extended by 24h')
  }

  const handleUnmatch = (profileId) => {
    const profile = allProfiles.find((p) => p.id === profileId)
    setMatches((prev) => prev.filter((m) => m.profileId !== profileId))
    if (activeMatchId === profileId) setActiveMatchId(null)
    showToast(profile ? `Removed ${profile.name}` : 'Removed')
  }

  const handleSuperWave = useCallback(
    (profile) => {
      if (superWavesLeft <= 0) {
        showToast('No SuperWaves left today — resets tomorrow!')
        return
      }
      setSuperWavesLeft((n) => Math.max(0, n - 1))
      setTaps((prev) => {
        const filtered = prev.filter(
          (t) => !(t.profileId === profile.id && t.direction === 'sent'),
        )
        return [
          {
            id: `tap-${Date.now()}`,
            profileId: profile.id,
            mode: profile.mode,
            type: 'superwave',
            direction: 'sent',
            timestamp: Date.now(),
          },
          ...filtered,
        ]
      })
      if (dataService.isLive && account?.userId) {
        dataService
          .recordTap({
            fromUser: account.userId,
            toUser: profile.id,
            mode: profile.mode,
            type: 'superwave',
          })
          .catch(() => {})
      }
      ensureThread(profile)
      setMatchModalProfile(profile)
      showToast(`🌊 SuperWave sent to ${profile.name}!`)
    },
    [superWavesLeft, account?.userId, ensureThread, showToast],
  )

  const handleAuthSuccess = async ({
    type,
    account: nextAccount,
    profileUpdates,
  }) => {
    const isDifferentUser = account?.userId && nextAccount?.userId && account.userId !== nextAccount.userId
    if (isDifferentUser) {
      setSwipes({})
      setHistory([])
      setMatches([])
      setTaps([])
      setFavorites([])
      setBlockedIds([])
      setRemoteProfiles([])
      setActiveMatchId(null)
    }

    setAccount(nextAccount)
    const startingUser = isDifferentUser ? INITIAL_USER : user
    const baseUser =
      type === 'signup' && profileUpdates ? { ...startingUser, ...profileUpdates } : startingUser
    if (type === 'signup' && profileUpdates) {
      setUser(baseUser)
    }

    let reactivated = false
    const realLocation = userLocation?.source === 'gps' ? userLocation : null
    if (dataService.isLive && nextAccount.userId) {
      setActiveMatchId(null)
      try {
        if (type === 'login') {
          const existing = await dataService.fetchMyProfile(nextAccount.userId)
          if (existing) {
            const wasDeactivated = Boolean(existing.incognito) && existing.online === false
            if (wasDeactivated) {
              await dataService.reactivateProfile(nextAccount.userId)
              reactivated = true
            } else {
              // Always mark user online in Supabase when signing back in
              await dataService.setOnlineStatus(nextAccount.userId, true).catch(() => {})
            }
            setUser({
              ...INITIAL_USER,
              ...normalizeOwnProfile(existing),
              online: true,
              ...(wasDeactivated ? { incognito: false } : {}),
            })
          } else {
            await dataService.upsertProfile(nextAccount.userId, baseUser, {
              mode: 'date',
              location: realLocation,
            })
          }
        } else {
          await dataService.upsertProfile(nextAccount.userId, baseUser, {
            mode: 'date',
            location: realLocation,
          })
        }
      } catch (err) {
        showToast(`Database sync error: ${err?.message || 'check RLS policies'}`)
      }
    }

    setIsAuthenticated(true)
    setTab('discover')
    showToast(
      reactivated
        ? 'Welcome back — your account is active again!'
        : type === 'signup'
          ? `Welcome to Conocer, ${profileUpdates?.name || 'friend'}!`
          : 'Signed in',
    )
  }

  useEffect(() => {
    if (!authService.isLive) return undefined
    let active = true
    const syncSessionUser = async (sessionUser) => {
      setIsAuthenticated(true)
      setAccount((prev) => {
        if (prev?.userId && prev.userId !== sessionUser.id) {
          setSwipes({})
          setHistory([])
          setMatches([])
          setTaps([])
          setFavorites([])
          setBlockedIds([])
          setRemoteProfiles([])
          setActiveMatchId(null)
        }
        return {
          ...prev,
          email: sessionUser.email || prev?.email,
          userId: sessionUser.id,
        }
      })
      try {
        const existing = await dataService.fetchMyProfile(sessionUser.id)
        if (!active) return
        if (existing) {
          if (!existing.incognito && existing.online === false) {
            dataService.setOnlineStatus(sessionUser.id, true).catch(() => {})
          }
          setUser({
            ...INITIAL_USER,
            ...normalizeOwnProfile(existing),
            online: existing.incognito ? Boolean(existing.online) : true,
          })
        } else {
          const meta = sessionUser.user_metadata || {}
          const freshProfile = {
            ...INITIAL_USER,
            name: meta.name || 'Member',
            age: meta.age || 24,
            city: meta.city || '',
          }
          setUser(freshProfile)
          await dataService.upsertProfile(sessionUser.id, freshProfile, {
            mode: 'date',
            location: userLocation?.source === 'gps' ? userLocation : null,
          })
        }
      } catch (err) {
        if (active) {
          showToast(`Profile sync error: ${err?.message || 'check database'}`)
        }
      }
    }

    authService.getSession().then((session) => {
      if (active && session?.user) {
        syncSessionUser(session.user)
      }
    })
    const unsubscribe = authService.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
        setIsAuthenticated(false)
        return
      }
      if (event === 'SIGNED_OUT' || !session?.user) {
        resetLocalUserState()
        return
      }
      syncSessionUser(session.user)
    })
    return () => {
      active = false
      unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep live presence (online + last_active) synced while app tab is active
  useEffect(() => {
    if (!isAuthenticated || !isLiveUser || !account?.userId || user.incognito) return undefined
    const uid = account.userId
    const ping = () => {
      if (document.visibilityState === 'visible') {
        dataService.setOnlineStatus(uid, Boolean(user.online)).catch(() => {})
      }
    }
    ping()
    const timer = setInterval(ping, 60000)
    window.addEventListener('focus', ping)
    document.addEventListener('visibilitychange', ping)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', ping)
      document.removeEventListener('visibilitychange', ping)
    }
  }, [isAuthenticated, isLiveUser, account?.userId, user.incognito, user.online])

  const handleLogout = useCallback(() => {
    const uid = account?.userId
    if (dataService.isLive && uid) {
      dataService.setOnlineStatus(uid, false).catch(() => {})
    }
    authService.signOut().catch(() => {})
    resetLocalUserState()
    showToast('Logged out safely')
  }, [account?.userId, resetLocalUserState, showToast])

  const handleDeactivateAccount = useCallback(async () => {
    const uid = account?.userId
    if (dataService.isLive && uid) {
      await dataService.deactivateProfile(uid)
    }
    await authService.signOut().catch(() => {})
    resetLocalUserState()
    showToast('Account deactivated. Log back in anytime to reactivate.')
  }, [account?.userId, resetLocalUserState, showToast])

  const handleDeleteAccount = useCallback(async () => {
    const uid = account?.userId
    if (dataService.isLive && uid) {
      await dataService.deleteOwnProfile(uid)
    }
    await authService.signOut().catch(() => {})
    resetLocalUserState()
    showToast('Your account has been permanently deleted.')
  }, [account?.userId, resetLocalUserState, showToast])

  const handleUploadPhoto = useCallback(
    async (dataUrl) => {
      if (!dataService.isLive || !account?.userId) return null
      try {
        const publicUrl = await dataService.uploadPhoto(account.userId, dataUrl, 'avatars')
        return publicUrl || null
      } catch {
        return null
      }
    },
    [account?.userId],
  )

  const receivedTapsCount = modeTaps.filter((t) => t.direction === 'received').length

  const navItems = [
    { id: 'discover', label: 'Nearby', icon: LayoutGrid },
    { id: 'taps', label: 'Taps', icon: Flame, badge: receivedTapsCount },
    { id: 'chats', label: 'Inbox', icon: MessageCircle, badge: unreadCount },
    { id: 'profile', label: 'Me', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  if (!isAuthenticated || recoveryMode) {
    return (
      <>
        <AuthPage
          savedAccount={account}
          recoveryMode={recoveryMode}
          onAuthSuccess={handleAuthSuccess}
          onRecoveryComplete={() => setRecoveryMode(false)}
          onOpenLegal={(tabName) => setLegalModal({ open: true, tab: tabName })}
        />
        <LegalModal
          open={legalModal.open}
          initialTab={legalModal.tab}
          modeConfig={modeConfig}
          onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        />
      </>
    )
  }

  return (
    <div className="bg-grid-dark flex h-[100dvh] w-full overflow-hidden text-[#1F1B18]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[252px] shrink-0 flex-col justify-between border-r border-black/6 bg-white/78 p-5 backdrop-blur-md md:flex">
        <div>
          {/* Brand */}
          <div className="flex items-center gap-2.5 px-1">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl shadow-md transition-colors"
              style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl leading-none font-semibold tracking-tight">
                Conocer
              </h1>
              <p className="mt-0.5 text-[10px] font-bold tracking-widest text-[#6E655E] uppercase">
                Meet with intention
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="mt-6 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'text-[#1F1B18] shadow-2xs ring-1 ring-black/6'
                      : 'text-[#6E655E] hover:bg-black/4 hover:text-[#1F1B18]'
                  }`}
                  style={active ? { backgroundColor: modeConfig.accentSoft } : undefined}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className="h-4.5 w-4.5"
                      style={active ? { color: modeConfig.textAccent } : undefined}
                    />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Compact stats card */}
          <div className="mt-6 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-[#FAF6F0] p-3 ring-1 ring-black/6">
              <p className="text-[9px] font-bold tracking-widest text-[#6E655E] uppercase">
                Online
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-lg font-extrabold text-[#1F1B18]">
                <span className="h-2 w-2 rounded-full bg-[#2F7D63] animate-online" />
                {modeProfiles.filter((p) => p.online).length}
              </p>
            </div>
            <div className="rounded-2xl bg-[#FAF6F0] p-3 ring-1 ring-black/6">
              <p className="text-[9px] font-bold tracking-widest text-[#6E655E] uppercase">
                Starred
              </p>
              <p className="mt-0.5 text-lg font-extrabold" style={{ color: modeConfig.textAccent }}>
                {favorites.length}
              </p>
            </div>
          </div>
        </div>

        {/* Share / Invite button */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleShareApp}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-xs font-bold text-[#1F1B18] ring-1 ring-black/8 transition hover:bg-[#F3EDE2]"
          >
            <Share2 className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
            Share Conocer
          </button>

          {/* Current User Mini Profile + quick Logout */}
          <div className="flex items-center gap-2 rounded-2xl bg-[#FAF6F0] p-2 ring-1 ring-black/6">
            <button
              type="button"
              onClick={() => setTab('profile')}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-left transition hover:opacity-85"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-white">
                <AvatarImage
                  src={user.photos[0]}
                  name={user.name}
                  fallbackGradient={user.fallbackGradient}
                  className="h-full w-full"
                />
                {user.online && (
                  <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#2F7D63]" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#1F1B18]">
                  {user.name || 'You'}{user.age ? `, ${user.age}` : ''}
                </p>
                <p className="truncate text-[10px] font-semibold" style={{ color: modeConfig.textAccent }}>
                  {user.rightNowStatus || (user.online ? 'Online now' : 'Offline')}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Log out"
              aria-label="Log out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#6E655E] ring-1 ring-black/6 transition hover:bg-[#E05A47]/10 hover:text-[#B43B2A]"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className={`shrink-0 items-center justify-between gap-2 border-b border-black/6 bg-white/75 px-4 py-3 backdrop-blur-md md:px-6 ${
            tab === 'chats' && activeMatchId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="flex items-center gap-2 md:hidden">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
            >
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-xl font-semibold">Conocer</span>
          </div>

          <div className="hidden md:block">
            <p
              className="text-[11px] font-bold tracking-wider uppercase"
              style={{ color: modeConfig.textAccent }}
            >
              {modeConfig.label} · {modeProfiles.filter((p) => p.online).length} online nearby
            </p>
            <p className="text-xs font-medium text-[#6E655E]">{modeConfig.tagline}</p>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'discover' && (
              <div className="flex items-center gap-0.5 rounded-full bg-[#FAF6F0] p-1 ring-1 ring-black/6">
                <button
                  type="button"
                  onClick={() => setDiscoverView('grid')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    discoverView === 'grid' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
                  }`}
                  style={
                    discoverView === 'grid'
                      ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                      : undefined
                  }
                  aria-label="Grid view"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDiscoverView('swipe')}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    discoverView === 'swipe' ? 'shadow-xs' : 'text-[#6E655E] hover:text-[#1F1B18]'
                  }`}
                  style={
                    discoverView === 'swipe'
                      ? { backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }
                      : undefined
                  }
                  aria-label="Swipe view"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Deck</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleShareApp}
              aria-label="Share Conocer"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1F1B18] shadow-2xs ring-1 ring-black/8 transition hover:bg-[#FAF6F0]"
            >
              <Share2 className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#6E655E] shadow-2xs ring-1 ring-black/8 transition hover:bg-[#E05A47]/10 hover:text-[#B43B2A] md:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>

            {tab === 'discover' ? (
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#1F1B18] shadow-2xs ring-1 ring-black/8 transition hover:bg-[#FAF6F0]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
                <span className="hidden sm:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span
                    className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold"
                    style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>
            ) : (
              <div className="hidden items-center gap-1.5 text-xs font-semibold text-[#6E655E] sm:flex">
                <Clock className="h-3.5 w-3.5" style={{ color: modeConfig.textAccent }} />
                {modeMatches.length} active chats
              </div>
            )}
          </div>
        </header>

        {/* Active View */}
        <main
          className={`relative min-h-0 flex-1 overflow-hidden ${
            tab === 'chats'
              ? activeMatchId
                ? 'p-0 md:px-6 md:py-4'
                : 'p-0 pb-[64px] md:px-6 md:py-4 md:pb-4'
              : 'px-3 py-3 pb-20 md:px-6 md:py-4 md:pb-4'
          }`}
        >
          <AnimatePresence mode="wait">
            {tab === 'discover' && discoverView === 'grid' && (
              <motion.div
                key={`grid-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mx-auto h-full max-w-6xl"
              >
                <NearbyGrid
                  profiles={gridProfiles}
                  quickFilter={quickFilter}
                  favorites={favorites}
                  sentTaps={sentTapIds}
                  receivedTapMap={receivedTapMap}
                  hideExactDistance={Boolean(user.hideExactDistance)}
                  userLocation={userLocation}
                  locating={locating}
                  refreshing={refreshing}
                  modeConfig={modeConfig}
                  onQuickFilterChange={setQuickFilter}
                  onEnableLocation={handleEnableLocation}
                  onRefreshProfiles={() => setRefreshTick((n) => n + 1)}
                  onShareApp={handleShareApp}
                  isLiveUser={isLiveUser}
                  onOpenProfile={setSelectedProfile}
                  onQuickTap={handleTap}
                  onToggleFavorite={handleToggleFavorite}
                />
              </motion.div>
            )}

            {tab === 'discover' && discoverView === 'swipe' && (
              <motion.div
                key={`swipe-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mx-auto flex h-full max-w-[420px] flex-col items-center justify-center"
              >
                <div className="relative min-h-[410px] w-full flex-1 max-h-[590px]">
                  {deck.length > 0 ? (
                    <AnimatePresence>
                      {deck
                        .slice(0, 3)
                        .reverse()
                        .map((profile, revIdx, arr) => {
                          const stackIndex = arr.length - 1 - revIdx
                          const isTop = stackIndex === 0
                          return (
                            <SwipeCard
                              key={profile.id}
                              profile={profile}
                              userInterests={user.interests}
                              hideExactDistance={Boolean(user.hideExactDistance)}
                              modeConfig={modeConfig}
                              isTop={isTop}
                              stackIndex={stackIndex}
                              exitDirection={isTop ? exitDirection : null}
                              onSwipe={handleSwipe}
                            />
                          )
                        })}
                    </AnimatePresence>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center rounded-[28px] bg-white/90 p-8 text-center shadow-sm ring-1 ring-black/6">
                      <Sparkles className="mb-3 h-10 w-10" style={{ color: modeConfig.textAccent }} />
                      <h3 className="font-display text-2xl font-semibold">Deck cleared</h3>
                      <p className="mt-1.5 max-w-xs text-sm text-[#6E655E]">
                        Switch to the Nearby Grid to browse everyone directly, or restore passed profiles.
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDiscoverView('grid')}
                          className="rounded-full px-4 py-2.5 text-xs font-bold shadow-sm"
                          style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                        >
                          Open Nearby Grid
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSwipes((prev) => {
                              const next = { ...prev }
                              modeProfiles.forEach((p) => {
                                if (next[p.id] === 'left') delete next[p.id]
                              })
                              return next
                            })
                            showToast('Passed profiles restored')
                          }}
                          className="rounded-full bg-[#FAF6F0] px-4 py-2.5 text-xs font-bold text-[#1F1B18] ring-1 ring-black/8"
                        >
                          Restore passed
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Swipe Controls */}
                <div className="mt-4 flex shrink-0 items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={handleRewind}
                    aria-label="Rewind"
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#9A7B3B] shadow-md ring-1 ring-black/6 transition hover:scale-105"
                  >
                    <RotateCcw className="h-4.5 w-4.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwipe('left')}
                    disabled={deck.length === 0}
                    aria-label="Pass"
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#E05A47] shadow-lg ring-1 ring-black/6 transition hover:scale-105 disabled:opacity-40"
                  >
                    <X className="h-7 w-7 stroke-[2.6]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwipe('super')}
                    disabled={deck.length === 0}
                    aria-label="Super Spark"
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#DC8E0A] shadow-md ring-1 ring-black/6 transition hover:scale-105 disabled:opacity-40"
                  >
                    <Zap className="h-5 w-5 fill-current" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwipe('right')}
                    disabled={deck.length === 0}
                    aria-label="Like"
                    className="flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition hover:scale-105 disabled:opacity-40"
                    style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                  >
                    <Heart className="h-6.5 w-6.5 fill-current" />
                  </button>
                </div>
              </motion.div>
            )}

            {tab === 'taps' && (
              <motion.div
                key={`taps-${mode}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mx-auto h-full max-w-5xl"
              >
                <LikesView
                  admirers={admirers}
                  taps={modeTaps}
                  profiles={allProfiles}
                  hideExactDistance={Boolean(user.hideExactDistance)}
                  modeConfig={modeConfig}
                  onLikeBack={handleLikeBack}
                  onPass={handlePassAdmirer}
                  onMessage={handleOpenMessage}
                  onOpenProfile={setSelectedProfile}
                />
              </motion.div>
            )}

            {tab === 'chats' && (
              <motion.div
                key={`chats-${mode}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="mx-auto h-full w-full md:max-w-6xl"
              >
                <ChatView
                  matches={modeMatches}
                  profiles={allProfiles}
                  activeMatchId={activeMatchId}
                  typingId={typingId}
                  hideExactDistance={Boolean(user.hideExactDistance)}
                  modeConfig={modeConfig}
                  onSelectMatch={handleSelectMatch}
                  onSendMessage={handleSendMessage}
                  onForwardMessage={handleForwardMessage}
                  onToggleReaction={handleToggleReaction}
                  onStartCall={handleStartCall}
                  onExtendMatch={handleExtendMatch}
                  onUnmatch={handleUnmatch}
                />
              </motion.div>
            )}

            {tab === 'profile' && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mx-auto h-full max-w-5xl"
              >
                <ProfileView
                  user={user}
                  modeConfig={modeConfig}
                  onUpdateUser={(nextUser) => {
                    setUser(nextUser)
                    if (isLiveUser && account?.userId) {
                      dataService
                        .upsertProfile(account.userId, nextUser, {
                          mode: 'date',
                          location: userLocation?.source === 'gps' ? userLocation : null,
                        })
                        .catch((err) => {
                          showToast(`Save failed: ${err?.message || 'check database'}`)
                        })
                    }
                  }}
                  onUploadPhoto={handleUploadPhoto}
                  onShareApp={handleShareApp}
                  onShareProfile={() => handleShareProfile(user)}
                  onOpenSettings={() => setTab('settings')}
                  onLogout={handleLogout}
                />
              </motion.div>
            )}

            {tab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="mx-auto h-full max-w-5xl"
              >
                <SettingsView
                  user={user}
                  account={account}
                  blockedProfiles={blockedProfiles}
                  modeConfig={modeConfig}
                  onUpdateUser={(nextUser) => {
                    setUser(nextUser)
                    if (isLiveUser && account?.userId) {
                      dataService
                        .upsertProfile(account.userId, nextUser, {
                          mode: 'date',
                          location: userLocation?.source === 'gps' ? userLocation : null,
                        })
                        .catch((err) => {
                          showToast(`Save failed: ${err?.message || 'check database'}`)
                        })
                    }
                  }}
                  onUnblock={handleUnblock}
                  onOpenLegal={(tabName) => setLegalModal({ open: true, tab: tabName })}
                  onLogout={handleLogout}
                  onDeactivateAccount={handleDeactivateAccount}
                  onDeleteAccount={handleDeleteAccount}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className={`fixed inset-x-0 bottom-0 z-30 items-center justify-around border-t border-black/8 bg-white/94 px-1 py-2 backdrop-blur-md md:hidden ${
          tab === 'chats' && activeMatchId ? 'hidden' : 'flex'
        }`}
      >
        {navItems.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className="relative flex flex-col items-center gap-0.5 px-2.5 py-1"
            >
              <Icon
                className="h-5 w-5 transition"
                style={{ color: active ? modeConfig.accentDeep : '#8B8179' }}
              />
              <span
                className={`text-[10px] font-bold ${
                  active ? 'text-[#1F1B18]' : 'text-[#8B8179]'
                }`}
              >
                {item.label}
              </span>
              {item.badge > 0 && (
                <span
                  className="absolute top-0 right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold"
                  style={{ backgroundColor: modeConfig.accentDeep, color: modeConfig.accentInk }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      {/* Modals & Drawers */}
      <ProfileDrawer
        profile={selectedProfile}
        isFavorite={selectedProfile ? favorites.includes(selectedProfile.id) : false}
        sentTapType={selectedProfile ? sentTapMap[selectedProfile.id] : null}
        superWavesLeft={superWavesLeft}
        userInterests={user.interests}
        hideExactDistance={Boolean(user.hideExactDistance)}
        modeConfig={modeConfig}
        onClose={() => setSelectedProfile(null)}
        onMessage={handleOpenMessage}
        onStartCall={handleStartCall}
        onTap={handleTap}
        onSuperWave={handleSuperWave}
        onToggleFavorite={handleToggleFavorite}
        onBlock={handleBlock}
        onReport={handleReport}
        onShare={handleShareProfile}
      />

      <MatchModal
        profile={matchModalProfile}
        user={user}
        modeConfig={modeConfig}
        onClose={() => setMatchModalProfile(null)}
        onSendMessage={handleSendMessage}
      />

      <CallModal
        call={activeCall}
        user={user}
        myUserId={account?.userId}
        modeConfig={modeConfig}
        onEndCall={handleEndCall}
      />

      <IncomingCallModal
        incomingCall={
          incomingCall
            ? {
                ...incomingCall,
                callerPhoto:
                  incomingCall.callerPhoto ||
                  allProfiles.find((p) => p.id === incomingCall.fromId)?.photos?.[0] ||
                  '',
              }
            : null
        }
        modeConfig={modeConfig}
        onAccept={handleAcceptIncomingCall}
        onDecline={handleDeclineIncomingCall}
      />

      <ShareModal
        open={shareOpen}
        contacts={contacts}
        modeConfig={modeConfig}
        onAddContact={handleAddContact}
        onRemoveContact={handleRemoveContact}
        onNotify={showToast}
        onClose={() => setShareOpen(false)}
      />

      <LegalModal
        open={legalModal.open}
        initialTab={legalModal.tab}
        modeConfig={modeConfig}
        onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
      />

      <LocationPromptModal
        open={isAuthenticated && !recoveryMode && userLocation?.source !== 'gps' && !locationPromptDismissed}
        locating={locating}
        error={locationError}
        modeConfig={modeConfig}
        onEnableLocation={handleEnableLocation}
        onDismiss={() => setLocationPromptDismissed(true)}
      />

      <FiltersModal
        open={filtersOpen}
        filters={filters}
        modeConfig={modeConfig}
        matchCount={gridProfiles.length}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        onClose={() => setFiltersOpen(false)}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1F1B18] px-4 py-2 text-xs font-semibold text-white shadow-xl md:bottom-6"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
