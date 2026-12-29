export function sameOrigin(request) {
  const origin = request.headers.origin
  if (!origin) return true
  try {
    const url = new URL(origin)
    return ['http:', 'https:'].includes(url.protocol) && url.host === request.headers.host
  } catch {
    return false
  }
}
