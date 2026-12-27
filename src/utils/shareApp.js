/**
 * Shares a link using the native Web Share API when supported,
 * falling back to copying the URL to the clipboard.
 */
export async function shareLink({
  title = 'Conocer — Meet with Intention',
  text = 'Check out Conocer — a warm, inclusive dating app for genuine connections nearby and worldwide.',
  url = window.location.origin,
} = {}) {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url })
      return { status: 'shared' }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { status: 'cancelled' }
      }
      // Fall through to clipboard copy if share fails for another reason
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${text} ${url}`)
      return { status: 'copied' }
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const ta = document.createElement('textarea')
    ta.value = url
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    return { status: 'copied' }
  } catch {
    return { status: 'error' }
  }
}
