export function getCanonicalOrigin() {
  const value = process.env.CANONICAL_ORIGIN?.trim()
  if (!value || !/^https:\/\/[^/?#@\\\s]+\/?$/i.test(value)) return null
  return URL.parse(value)?.origin ?? null
}
