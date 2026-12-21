import { createAuth } from '@vshalpr/auth'
import { createDatabaseClient } from '@vshalpr/database'
import { betterAuth } from 'better-auth/minimal'

let auth: ReturnType<typeof createAuth> | undefined

export function getAuth() {
  if (auth) return auth

  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env
  if (!DATABASE_URL || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET) {
    throw new Error('Set DATABASE_URL, BETTER_AUTH_URL, and BETTER_AUTH_SECRET to enable authentication.')
  }

  auth = createAuth({
    db: createDatabaseClient(DATABASE_URL),
    baseURL: BETTER_AUTH_URL,
    secret: BETTER_AUTH_SECRET,
    allowSignUp: false,
  })
  return auth
}

function createSessionReader(auth: ReturnType<typeof createAuth>) {
  // ReLicore's admin pre-hook reads and can renew the session before the
  // get-session endpoint runs. Keep this private reader outside that hook so
  // the endpoint that renews the session also returns its cookie.
  return betterAuth({
    ...auth.options,
    hooks: { ...auth.options.hooks, before: undefined },
  })
}

let sessionReader: ReturnType<typeof createSessionReader> | undefined

export function getDashboardSession(headers: Headers) {
  sessionReader ??= createSessionReader(getAuth())
  return sessionReader.api.getSession({ headers, returnHeaders: true })
}
