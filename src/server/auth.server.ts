import { redirect } from '@tanstack/react-router'
import { appendResponseHeader, getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server'
import { createAuth } from '@vshalpr/auth'
import { createDatabaseClient } from '@vshalpr/database'
import { betterAuth } from 'better-auth/minimal'

let auth: ReturnType<typeof createAuth> | undefined
let database: ReturnType<typeof createDatabaseClient> | undefined

export function getDatabase() {
  if (database) return database
  const { DATABASE_URL } = process.env
  if (!DATABASE_URL) throw new Error('Set DATABASE_URL to connect to PostgreSQL.')
  database = createDatabaseClient(DATABASE_URL)
  return database
}

export function getAuth() {
  if (auth) return auth

  const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env
  if (!DATABASE_URL || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET) {
    throw new Error('Set DATABASE_URL, BETTER_AUTH_URL, and BETTER_AUTH_SECRET to enable authentication.')
  }

  auth = createAuth({
    db: getDatabase(),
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

function getDashboardSession(headers: Headers) {
  sessionReader ??= createSessionReader(getAuth())
  return sessionReader.api.getSession({ headers, returnHeaders: true })
}

export async function requireDashboardOwner() {
  setResponseHeader('Cache-Control', 'private, no-store')
  const { response: session, headers } = await getDashboardSession(getRequestHeaders())
  for (const cookie of headers.getSetCookie()) {
    appendResponseHeader('Set-Cookie', cookie)
  }
  const user = session?.user
  const role = user && 'role' in user ? user.role : undefined
  if (!user || typeof role !== 'string' || !getAuth().isSuperAdmin({ userId: user.id, role })) {
    throw redirect({ to: '/admin/login' })
  }
  return user
}
