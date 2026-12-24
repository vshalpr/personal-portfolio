import { FormsRepository, FormsServiceImpl } from '@vshalpr/forms'
import { createPermissions } from '@vshalpr/permissions'
import { getAuth, getDatabase } from './auth.server'

let forms: FormsServiceImpl | undefined

export function getFormsService() {
  if (forms) return forms

  const db = getDatabase()
  const auth = getAuth()
  const { BETTER_AUTH_URL, TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY } = process.env
  const turnstile = BETTER_AUTH_URL && TURNSTILE_SITE_KEY && TURNSTILE_SECRET_KEY
    ? {
        siteKey: TURNSTILE_SITE_KEY,
        secretKey: TURNSTILE_SECRET_KEY,
        expectedHostnames: [new URL(BETTER_AUTH_URL).hostname],
      }
    : undefined

  forms = new FormsServiceImpl(new FormsRepository(db), {
    db,
    auth,
    permissions: createPermissions({ db, auth }),
    turnstile,
  })
  return forms
}
