import { createFileRoute } from '@tanstack/react-router'
import { FormsConflictError, FormsProviderError, FormsValidationError, publicSubmissionSchema } from '@vshalpr/forms'
import { contactForm } from '../contact-form'
import { getFormsService } from '../server/contact.server'
import { getTurnstileConfig } from '../server/turnstile.server'

// Allow the configured message length even when JSON escapes each character.
const maxBodyBytes = 40 * 1024

function errorResponse(status: number, error: string) {
  return Response.json({ error }, { status })
}

async function submitContact(request: Request) {
  const mediaType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
  if (mediaType !== 'application/json' || !request.body) {
    return errorResponse(415, 'Send a JSON request body.')
  }

  let bytes = 0
  let input: unknown
  try {
    const body = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength
        if (bytes > maxBodyBytes) controller.error(new Error('Contact request exceeds the body limit'))
        else controller.enqueue(chunk)
      },
    }))
    input = await new Response(body).json()
  } catch {
    return bytes > maxBodyBytes
      ? errorResponse(413, 'Submission is too large.')
      : errorResponse(400, 'Invalid JSON.')
  }

  if (input && typeof input === 'object' && !Array.isArray(input) && Object.hasOwn(input, '_website')) {
    const rawHoneypot = (input as { _website?: unknown })._website
    if (typeof rawHoneypot === 'string' && rawHoneypot.trim()) {
      return new Response(null, { status: 204 })
    }
  }

  const payload = publicSubmissionSchema.safeParse(input)
  if (!payload.success) return errorResponse(400, 'Invalid submission.')
  const { values, turnstileToken, _website } = payload.data
  if (_website?.trim()) return new Response(null, { status: 204 })
  if (!turnstileToken.trim()) return errorResponse(400, 'Complete the verification challenge.')
  if (!getTurnstileConfig()) {
    return errorResponse(503, 'Contact submissions are temporarily unavailable.')
  }

  const fields = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : value]),
  )
  try {
    await getFormsService().submitPublic(contactForm.key, fields, turnstileToken)
    return new Response(null, { status: 204 })
  } catch (error) {
    if (error instanceof FormsValidationError) return errorResponse(400, error.message)
    if (error instanceof FormsConflictError) return errorResponse(409, 'Please try submitting again.')
    if (error instanceof FormsProviderError) return errorResponse(503, 'Verification is temporarily unavailable.')
    console.error('Contact submission could not be stored', error instanceof Error ? error.name : 'Unknown error')
    return errorResponse(503, 'Contact submissions are temporarily unavailable.')
  }
}

export const Route = createFileRoute('/api/contact')({
  server: {
    handlers: { POST: ({ request }) => submitContact(request) },
  },
})
