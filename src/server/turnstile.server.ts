export function getTurnstileConfig() {
  const siteKey = process.env.TURNSTILE_SITE_KEY?.trim() ?? ''
  const secretKey = process.env.TURNSTILE_SECRET_KEY?.trim() ?? ''
  const betterAuthUrl = process.env.BETTER_AUTH_URL?.trim() ?? ''
  if (!siteKey || !secretKey || !betterAuthUrl) return undefined

  let hostname: string
  try {
    hostname = new URL(betterAuthUrl).hostname
  } catch {
    return undefined
  }
  if (!hostname) return undefined

  return {
    siteKey,
    secretKey,
    expectedHostnames: [hostname],
  }
}
