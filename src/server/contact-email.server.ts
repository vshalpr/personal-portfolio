import type { FormEmailMessage, FormsConfig } from '@vshalpr/forms'

export function getContactEmailCredentials() {
  const apiKey = process.env.RESEND_API_KEY?.trim()
  const from = process.env.CONTACT_EMAIL_FROM?.trim()
  return apiKey && from ? { apiKey, from } : undefined
}

async function sendContactEmail({ idempotencyKey, to, subject, text, html, replyTo, from }: FormEmailMessage & { from?: string }) {
  const credentials = getContactEmailCredentials()
  if (!credentials) throw new Error('Contact email sender is not configured')

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${credentials.apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `portfolio-contact/${idempotencyKey}`,
    },
    body: JSON.stringify({ from: from ?? credentials.from, to, subject, text, html, reply_to: replyTo }),
    signal: AbortSignal.timeout(5000),
  }).catch(() => {
    throw new Error('Contact email request failed or timed out')
  })

  await response.body?.cancel().catch(() => undefined)
  if (!response.ok) throw new Error(`Contact email rejected by Resend (HTTP ${response.status})`)
}

export const contactEmailConfig = {
  adapter: { send: sendContactEmail },
  maxAttempts: 5,
} satisfies NonNullable<FormsConfig['email']>
