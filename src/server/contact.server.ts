import { FormsServiceImpl } from '@vshalpr/forms'
import { createPermissions } from '@vshalpr/permissions'
import { getAuth, getDatabase } from './auth.server.ts'
import { contactEmailConfig } from './contact-email.server.ts'
import { ContactFormsRepository, deliverContactNotification } from './contact-notifications.server.ts'

class ContactFormsService extends FormsServiceImpl {
  override async deliverPendingNotifications() {
    try {
      await deliverContactNotification(getDatabase())
    } catch {
      // ReLicore has already committed the submission when delivery starts.
      console.error('Contact notification queue could not be processed')
    }
  }
}

let forms: ContactFormsService | undefined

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

  forms = new ContactFormsService(new ContactFormsRepository(db), {
    db,
    auth,
    permissions: createPermissions({ db, auth }),
    turnstile,
    email: contactEmailConfig,
  })
  return forms
}
