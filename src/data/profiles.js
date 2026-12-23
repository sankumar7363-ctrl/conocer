export const MODES = {
  date: {
    id: 'date',
    label: 'Date',
    tagline: 'Nearby connections, warm & intentional',
    accent: '#F4A922',
    accentDeep: '#DC8E0A',
    accentInk: '#FFFFFF',
    accentSoft: 'rgba(244, 169, 34, 0.15)',
    textAccent: '#B87206',
    gradient: 'from-[#F4A922] via-[#E89128] to-[#E05A47]',
  },
  friends: {
    id: 'friends',
    label: 'Friends',
    tagline: 'Find your weekend crew nearby',
    accent: '#2F7D63',
    accentDeep: '#22614C',
    accentInk: '#FFFFFF',
    accentSoft: 'rgba(47, 125, 99, 0.13)',
    textAccent: '#22614C',
    gradient: 'from-[#2F7D63] via-[#3A9477] to-[#56B091]',
  },
  network: {
    id: 'network',
    label: 'Network',
    tagline: 'Founders, designers & builders nearby',
    accent: '#435585',
    accentDeep: '#324066',
    accentInk: '#FFFFFF',
    accentSoft: 'rgba(67, 85, 133, 0.13)',
    textAccent: '#324066',
    gradient: 'from-[#435585] via-[#53689F] to-[#7487BA]',
  },
}

export const TAP_TYPES = [
  { id: 'flame', label: 'Hot', emoji: '🔥', color: '#FFC800' },
  { id: 'wave', label: 'Hey', emoji: '👋', color: '#38BDF8' },
  { id: 'spark', label: 'Vibe', emoji: '⚡', color: '#F472B6' },
  { id: 'superwave', label: 'SuperWave', emoji: '🌊', color: '#F4A922' },
]

export const RIGHT_NOW_OPTIONS = [
  'Up for coffee',
  'Free tonight',
  'Chatting now',
  'New in town',
  'Gym / Run buddy',
  'Weekend drinks',
]

export const OPENING_MOVES = [
  'What is a small ritual that instantly improves your day?',
  'Pick a spot in town we should hit up tonight.',
  'Coffee walk, rooftop drink, or late-night street food?',
  'What are you currently obsessed with listening to or building?',
  'Spontaneous plans or meticulously mapped weekends?',
]

export const GENDER_OPTIONS = [
  'Woman',
  'Man',
  'Non-binary',
  'Trans Woman',
  'Trans Man',
  'Genderfluid',
  'Prefer not to say',
]

export const PRONOUN_OPTIONS = [
  'she/her',
  'he/him',
  'they/them',
  'she/they',
  'he/they',
  'any pronouns',
]

export const ORIENTATION_OPTIONS = [
  'Straight',
  'Gay',
  'Lesbian',
  'Bisexual',
  'Pansexual',
  'Queer',
  'Demisexual',
  'Asexual',
  'Questioning',
  'Prefer not to say',
]

export const SHOW_ME_OPTIONS = [
  { id: 'everyone', label: 'Everyone' },
  { id: 'Woman', label: 'Women' },
  { id: 'Man', label: 'Men' },
  { id: 'Non-binary', label: 'Non-binary' },
  { id: 'Trans Woman', label: 'Trans Women' },
  { id: 'Trans Man', label: 'Trans Men' },
  { id: 'Genderfluid', label: 'Genderfluid' },
]

export const RELATIONSHIP_STYLES = [
  'Monogamous',
  'Open / ENM',
  'Polyamorous',
  'Casual',
  'Long-term',
  'Figuring it out',
  'Prefer not to say',
]

export const MEETUP_SPOTS = [
  { name: 'Coffee Shop', area: 'Nearby', note: 'Great for a relaxed first meetup' },
  { name: 'City Park', area: 'Central', note: 'Easy daytime walk & chat' },
  { name: 'Evening Terrace', area: 'Downtown', note: 'Warm vibe for drinks' },
  { name: 'Bookstore Cafe', area: 'Nearby', note: 'Quiet browse + tea or coffee' },
]

export const ALL_INTERESTS = [
  'Specialty Coffee',
  'Architecture',
  'Vinyl Records',
  'Trail Running',
  'Indie Cinema',
  'Pottery',
  'Street Food',
  'Photography',
  'Live Jazz',
  'Cycling',
  'Reading',
  'Cooking',
  'Travel',
  'Yoga',
  'Design',
  'Hiking',
  'Museums',
  'Podcasts',
  'Startups',
  'Baking',
  'Surfing',
  'Board Games',
]

export const INITIAL_USER = {
  id: '',
  name: '',
  age: 24,
  city: '',
  role: '',
  company: '',
  intent: 'Dates & Chat',
  gender: 'Prefer not to say',
  pronouns: 'they/them',
  orientation: 'Prefer not to say',
  relationshipStyle: 'Prefer not to say',
  showIdentityOnProfile: true,
  hideExactDistance: false,
  incognito: false,
  hideFromContacts: false,
  rightNowStatus: '',
  online: true,
  bio: '',
  openingMove: '',
  photos: [],
  interests: [],
  prompts: [],
  fallbackGradient: 'from-amber-400 via-orange-400 to-rose-400',
}

export function formatDistance(distanceMeters, distanceKm, hideExact = false) {
  if (distanceMeters == null && distanceKm == null) {
    return 'Global'
  }
  if (hideExact) {
    if (
      (typeof distanceMeters === 'number' && distanceMeters < 1000) ||
      (typeof distanceKm === 'number' && distanceKm < 1)
    ) {
      return 'Nearby'
    }
    return 'Worldwide'
  }
  if (typeof distanceMeters === 'number' && distanceMeters < 1000) {
    return `${distanceMeters} m`
  }
  const km = typeof distanceKm === 'number' ? distanceKm : distanceMeters / 1000
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`
}

// No dummy records — all profiles, matches, and taps come from Supabase
export const PROFILES = []
export const INITIAL_TAPS = []
export const INITIAL_MATCHES = []
