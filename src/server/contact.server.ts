import { FormsServiceImpl } from '@vshalpr/forms'
import { createPermissions } from '@vshalpr/permissions'
import { getAuth, getDatabase } from './auth.server.ts'
import { contactEmailConfig } from './contact-email.server.ts'
import { ContactFormsRepository, deliverContactNotification } from './contact-notifications.server.ts'
import { getTurnstileConfig } from './turnstile.server.ts'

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
let formsTurnstileKey: string | undefined

export function getFormsService() {
  const turnstile = getTurnstileConfig()
  const nextTurnstileKey = turnstile
    ? `${turnstile.siteKey}|${turnstile.secretKey}|${turnstile.expectedHostnames.join(',')}`
    : ''
  if (forms && formsTurnstileKey === nextTurnstileKey) return forms

  const db = getDatabase()
  const auth = getAuth()

  forms = new ContactFormsService(new ContactFormsRepository(db), {
    db,
    auth,
    permissions: createPermissions({ db, auth }),
    turnstile,
    email: contactEmailConfig,
  })
  formsTurnstileKey = nextTurnstileKey
  return forms
}
