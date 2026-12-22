// Default city anchor (Indiranagar, Bengaluru) used when live GPS isn't granted
export const DEFAULT_CENTER = {
  lat: 12.9719,
  lng: 77.6412,
  label: 'Indiranagar, Bengaluru',
}

/**
 * Great-circle (Haversine) distance between two coordinates in meters.
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371000 // Earth radius in meters
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

/**
 * Randomly offsets coordinates by up to `radiusMeters` so a user's exact
 * home location is never persisted or exposed to other users.
 */
export function fuzzCoordinates(lat, lng, radiusMeters = 250) {
  if (!radiusMeters || radiusMeters <= 0) return { lat, lng }
  const angle = Math.random() * 2 * Math.PI
  const distance = Math.sqrt(Math.random()) * radiusMeters
  const deltaLat = (distance * Math.cos(angle)) / 111320
  const deltaLng =
    (distance * Math.sin(angle)) / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))
  return {
    lat: Number((lat + deltaLat).toFixed(5)),
    lng: Number((lng + deltaLng).toFixed(5)),
  }
}

/**
 * Requests the user's current browser location and optionally fuzzes it for privacy.
 */
export function requestUserLocation({ fuzzMeters = 200, timeout = 9000 } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Geolocation is not supported in this browser.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const rawLat = pos.coords.latitude
        const rawLng = pos.coords.longitude
        const coords = fuzzCoordinates(rawLat, rawLng, fuzzMeters)
        resolve({
          ...coords,
          accuracy: Math.round(pos.coords.accuracy || 0),
          source: 'gps',
          updatedAt: Date.now(),
        })
      },
      (err) => {
        if (err.code === 1) reject(new Error('Location permission denied.'))
        else if (err.code === 2) reject(new Error('Location unavailable right now.'))
        else reject(new Error('Location request timed out.'))
      },
      { enableHighAccuracy: false, timeout, maximumAge: 60000 },
    )
  })
}
