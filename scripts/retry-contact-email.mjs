import { closeDatabaseClient, createDatabaseClient } from '@vshalpr/database'
import { deliverContactNotification } from '../src/server/contact-notifications.server.ts'

const { DATABASE_URL } = process.env
if (!DATABASE_URL) throw new Error('Set DATABASE_URL to process contact email.')

const db = createDatabaseClient(DATABASE_URL)
try {
  const result = await deliverContactNotification(db)
  switch (result.status) {
    case 'sent':
      console.log('Resend accepted the contact notification.')
      break
    case 'empty':
      console.log('No contact notifications are eligible for delivery.')
      break
    case 'failed':
      console.error(result.reason)
      process.exitCode = 1
      break
  }
} finally {
  await closeDatabaseClient(db)
}
