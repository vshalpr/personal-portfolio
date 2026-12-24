import { sql, type DrizzleClient } from '@vshalpr/database'
import { formNotificationJobs, FormsRepository, type FormEmailMessage } from '@vshalpr/forms'
import { contactEmailConfig, getContactEmailCredentials } from './contact-email.server.ts'
import { renderContactEmail } from './contact-email-template.server.ts'

export class ContactFormsRepository extends FormsRepository {
  private readonly contactDb: DrizzleClient

  constructor(db: DrizzleClient) {
    super(db)
    this.contactDb = db
  }

  override createSubmission(input: Parameters<FormsRepository['createSubmission']>[0]) {
    const { notification } = input
    if (!notification) return super.createSubmission(input)

    // Store the rendered HTML with the job so retries keep the original payload.
    return super.createSubmission({
      ...input,
      notification: { ...notification, html: renderContactEmail(input.values) },
    })
  }

  async claimContactNotification(from: string) {
    const jobs = formNotificationJobs
    // Claim one unlocked job and pin the sender before the first provider call.
    const { rows } = await this.contactDb.execute<{
      id: string
      message: FormEmailMessage & { from: string }
      attempts: number
    }>(sql`
      update ${jobs}
      set processing_at = now(), attempts = ${jobs.attempts} + 1, updated_at = now(),
          message = jsonb_set(${jobs.message}, '{from}', to_jsonb(coalesce(${jobs.message}->>'from', ${from}::text)))
      where ${jobs.id} = (
        select ${jobs.id}
        from ${jobs}
        where ${jobs.deliveredAt} is null
          and ${jobs.nextAttemptAt} <= now()
          and (${jobs.processingAt} is null or ${jobs.processingAt} < now() - interval '5 minutes')
        order by ${jobs.nextAttemptAt}, ${jobs.id}
        limit 1
        for update skip locked
      )
      returning ${jobs.id}, ${jobs.message}, ${jobs.attempts}
    `)
    return rows[0] ?? null
  }
}

type DeliveryResult = { status: 'sent' | 'empty' } | { status: 'failed'; reason: string }

export async function deliverContactNotification(db: DrizzleClient): Promise<DeliveryResult> {
  const credentials = getContactEmailCredentials()
  if (!credentials) {
    return { status: 'failed', reason: 'Set RESEND_API_KEY and CONTACT_EMAIL_FROM before processing contact email.' }
  }

  const repository = new ContactFormsRepository(db)
  const job = await repository.claimContactNotification(credentials.from)
  if (!job) return { status: 'empty' }

  const { adapter, maxAttempts } = contactEmailConfig
  try {
    if (job.attempts > maxAttempts) throw new Error('Maximum notification attempts exceeded')
    await adapter.send(job.message)
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Contact email delivery failed'
    await repository.markNotificationFailed(job.id, reason, maxAttempts)
    return { status: 'failed', reason }
  }

  await repository.markNotificationDelivered(job.id)
  return { status: 'sent' }
}
