import { useState } from 'react'

export default function AvatarImage({
  src,
  alt,
  name = '',
  fallbackGradient = 'from-amber-300 via-orange-300 to-rose-400',
  className = '',
  draggable = false,
}) {
  const [errored, setErrored] = useState(false)

  const initials = (name || alt || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  if (!src || errored) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br ${fallbackGradient} text-white select-none ${className}`}
        aria-label={alt || name}
      >
        <span className="font-display text-3xl font-semibold tracking-tight drop-shadow-sm">
          {initials}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt || name}
      draggable={draggable}
      loading="lazy"
      onError={() => setErrored(true)}
      className={`object-cover select-none ${className}`}
    />
  )
}
