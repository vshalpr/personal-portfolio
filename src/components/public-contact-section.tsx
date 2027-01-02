import { useHydrated } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRightIcon, CheckCircle2Icon, GlobeIcon, LoaderCircleIcon, MailIcon, PhoneIcon, TriangleAlertIcon } from 'lucide-react'
import { siGithub } from 'simple-icons'
import { z } from 'zod'
import { contactForm } from '../contact-form'
import type { ContactSection } from '../home-page'
import { cn } from '../lib/utils'

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script'
const TURNSTILE_SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const TURNSTILE_ACTION = `form-${contactForm.key}`
const COMPACT_TURNSTILE_QUERY = '(max-width: 400px)'

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string
      action?: string
      theme?: 'light' | 'dark' | 'auto'
      size?: 'normal' | 'compact' | 'flexible'
      callback?: (token: string) => void
      'expired-callback'?: () => void
      'error-callback'?: () => void
    },
  ) => string
  reset: (widgetId: string) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

let turnstileScriptPromise: Promise<TurnstileApi> | undefined

function loadTurnstileScript(): Promise<TurnstileApi> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window unavailable'))
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (turnstileScriptPromise) return turnstileScriptPromise

  const existing = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null
  if (existing) existing.remove()

  turnstileScriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script')

    const cleanup = () => {
      script.removeEventListener('load', onLoad)
      script.removeEventListener('error', onError)
    }

    const onLoad = () => {
      cleanup()
      if (window.turnstile) resolve(window.turnstile)
      else {
        script.remove()
        turnstileScriptPromise = undefined
        reject(new Error('Verification widget failed to initialize.'))
      }
    }

    const onError = () => {
      cleanup()
      script.remove()
      turnstileScriptPromise = undefined
      reject(new Error('Verification script could not be loaded.'))
    }

    script.addEventListener('load', onLoad)
    script.addEventListener('error', onError)

    script.id = TURNSTILE_SCRIPT_ID
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  })

  return turnstileScriptPromise
}

function TurnstileWidget({
  siteKey,
  resetSignal,
  retrySignal,
  onToken,
  onStatusChange,
}: {
  siteKey: string
  resetSignal: number
  retrySignal: number
  onToken: (token: string) => void
  onStatusChange: (status: 'loading' | 'ready' | 'error') => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const widgetIdRef = useRef<string | null>(null)
  const hasTokenRef = useRef(false)
  const onTokenRef = useRef(onToken)
  const onStatusRef = useRef(onStatusChange)
  const [size, setSize] = useState<'normal' | 'compact' | null>(null)
  onTokenRef.current = onToken
  onStatusRef.current = onStatusChange

  useEffect(() => {
    const mediaQuery = window.matchMedia(COMPACT_TURNSTILE_QUERY)
    const updateSize = () => {
      const nextSize = mediaQuery.matches ? 'compact' : 'normal'
      setSize((prev) => {
        if (prev === 'compact' && nextSize === 'normal' && hasTokenRef.current) {
          return prev
        }
        return nextSize
      })
    }
    updateSize()
    mediaQuery.addEventListener('change', updateSize)
    return () => mediaQuery.removeEventListener('change', updateSize)
  }, [])

  useEffect(() => {
    const container = hostRef.current
    if (!container || !siteKey || !size) return

    let disposed = false
    hasTokenRef.current = false
    onTokenRef.current('')
    onStatusRef.current('loading')

    void loadTurnstileScript()
      .then((api) => {
        if (disposed || !hostRef.current) return
        const id = api.render(hostRef.current, {
          sitekey: siteKey,
          action: TURNSTILE_ACTION,
          theme: 'dark',
          size,
          callback: (token) => {
            if (disposed) return
            hasTokenRef.current = Boolean(token)
            onTokenRef.current(token)
            onStatusRef.current('ready')
          },
          'expired-callback': () => {
            if (disposed) return
            hasTokenRef.current = false
            onTokenRef.current('')
          },
          'error-callback': () => {
            if (disposed) return
            hasTokenRef.current = false
            onTokenRef.current('')
            onStatusRef.current('error')
          },
        })
        widgetIdRef.current = id
        onStatusRef.current('ready')
      })
      .catch(() => {
        if (!disposed) {
          hasTokenRef.current = false
          onTokenRef.current('')
          onStatusRef.current('error')
        }
      })

    return () => {
      disposed = true
      const id = widgetIdRef.current
      widgetIdRef.current = null
      if (id && window.turnstile) {
        try {
          window.turnstile.remove(id)
        } catch {
          // Ignore teardown errors if the script was removed externally.
        }
      }
    }
  }, [siteKey, size, retrySignal])

  useEffect(() => {
    if (resetSignal === 0) return
    const id = widgetIdRef.current
    hasTokenRef.current = false
    onTokenRef.current('')
    if (id && window.turnstile) {
      try {
        window.turnstile.reset(id)
        onStatusRef.current('ready')
      } catch {
        // Ignore reset errors if widget is not mounted.
      }
    }
  }, [resetSignal])

  return (
    <div
      ref={hostRef}
      className={cn(
        'w-fit max-w-full',
        size === 'compact' ? 'min-h-[140px]' : 'min-h-[65px]',
      )}
    />
  )
}

const fieldLimits = {
  name: contactForm.fields.find((f) => f.key === 'name')?.maxLength ?? 120,
  email: contactForm.fields.find((f) => f.key === 'email')?.maxLength ?? 254,
  message: contactForm.fields.find((f) => f.key === 'message')?.maxLength ?? 5000,
}

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300'
const inputClass =
  'w-full rounded-none border-0 border-b border-neutral-800 bg-transparent px-0 py-2.5 text-neutral-100 placeholder:text-neutral-400 transition-colors hover:border-neutral-600 focus:border-blue-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-500/80 motion-reduce:transition-none'
const labelClass = 'text-sm font-medium text-neutral-300'

type FieldErrors = Partial<Record<'name' | 'email' | 'message' | 'turnstile', string>>

function toTelHref(phone: string): string | null {
  const trimmed = phone.trim()
  const match = trimmed.match(/^(.*?)(?:\s*(?:ext\.?|x)\s*(\d+))?$/i)
  const main = match?.[1] ?? trimmed
  const ext = match?.[2]
  const hasLeadingPlus = main.trim().startsWith('+')
  const digits = main.replace(/\D/g, '')
  if (!digits) return null
  return `tel:${hasLeadingPlus ? '+' : ''}${digits}${ext ? `;ext=${ext}` : ''}`
}

function SocialGlyph({ url }: { url: string }) {
  let hostname = ''
  try {
    hostname = new URL(url).hostname.toLowerCase()
  } catch {
    hostname = ''
  }

  if (hostname === 'github.com' || hostname.endsWith('.github.com')) {
    return (
      <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={siGithub.path} />
      </svg>
    )
  }
  if (hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com')) {
    return (
      <span
        className="grid size-4 shrink-0 place-items-center rounded-[.15rem] border border-current font-[system-ui] text-[11px] leading-none font-bold"
        aria-hidden="true"
      >
        in
      </span>
    )
  }
  return <GlobeIcon className="size-4 shrink-0" aria-hidden="true" />
}

function validateFields(name: string, email: string, message: string): FieldErrors {
  const errors: FieldErrors = {}
  const trimmedName = name.trim()
  const trimmedEmail = email.trim()
  const trimmedMessage = message.trim()

  if (!trimmedName) errors.name = 'Name is required.'
  else if (trimmedName.length > fieldLimits.name) errors.name = `Name must be ${fieldLimits.name} characters or fewer.`

  if (!trimmedEmail) errors.email = 'Email is required.'
  else if (trimmedEmail.length > fieldLimits.email) errors.email = `Email must be ${fieldLimits.email} characters or fewer.`
  else if (!z.email().safeParse(trimmedEmail).success) errors.email = 'Enter a valid email address.'

  if (!trimmedMessage) errors.message = 'Message is required.'
  else if (trimmedMessage.length > fieldLimits.message) {
    errors.message = `Message must be ${fieldLimits.message} characters or fewer.`
  }

  return errors
}

export function PublicContactSection({
  contact,
  turnstileSiteKey,
  hasPrecedingSection,
}: {
  contact: ContactSection
  turnstileSiteKey?: string
  hasPrecedingSection: boolean
}) {
  const hydrated = useHydrated()
  const idPrefix = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLTextAreaElement>(null)
  const turnstileSectionRef = useRef<HTMLDivElement>(null)
  const abortControllerRef = useRef<AbortController | null>(null)
  const mountedRef = useRef(true)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [website, setWebsite] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const [turnstileStatus, setTurnstileStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [resetSignal, setResetSignal] = useState(0)
  const [retrySignal, setRetrySignal] = useState(0)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      abortControllerRef.current?.abort()
    }
  }, [])

  const formAvailable = Boolean(turnstileSiteKey)
  const fieldsDisabled = !hydrated || !formAvailable || submitting
  const hasSocialLinks = contact.socialLinks.length > 0
  const hasDirectContact = Boolean(contact.email || contact.phone)
  const telHref = contact.phone ? toTelHref(contact.phone) : null
  const turnstileErrorId =
    turnstileStatus === 'error' || fieldErrors.turnstile
      ? `${idPrefix}-turnstile-error`
      : undefined

  function focusFirstInvalidField(errors: FieldErrors) {
    if (errors.name) {
      nameRef.current?.focus()
    } else if (errors.email) {
      emailRef.current?.focus()
    } else if (errors.message) {
      messageRef.current?.focus()
    } else if (errors.turnstile) {
      turnstileSectionRef.current?.focus()
    }
  }

  async function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (fieldsDisabled) return

    setStatus(null)
    const errors = validateFields(name, email, message)
    if (!turnstileToken.trim()) {
      errors.turnstile = 'Please complete the verification challenge.'
    }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      focusFirstInvalidField(errors)
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setSubmitting(true)
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          values: {
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
          },
          turnstileToken,
          ...(website ? { _website: website } : {}),
        }),
      })

      if (!mountedRef.current || controller.signal.aborted) return

      if (response.ok) {
        setName('')
        setEmail('')
        setMessage('')
        setWebsite('')
        setFieldErrors({})
        setStatus({
          type: 'success',
          text: 'Message sent successfully. Thanks for reaching out — I will get back to you soon.',
        })
        return
      }

      let errorMessage = 'Could not send your message. Please try again.'
      try {
        const body = (await response.json()) as { error?: unknown }
        if (typeof body.error === 'string' && body.error.trim()) {
          errorMessage = body.error.trim()
        }
      } catch {
        // Ignore non-JSON error responses.
      }
      if (!mountedRef.current || controller.signal.aborted) return
      setStatus({ type: 'error', text: errorMessage })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!mountedRef.current || controller.signal.aborted) return
      setStatus({ type: 'error', text: 'Network error while sending your message. Please try again.' })
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      if (mountedRef.current) {
        setSubmitting(false)
        setResetSignal((count) => count + 1)
      }
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby="public-contact-heading"
      className={cn(
        'mx-auto w-full max-w-7xl scroll-mt-22 px-[clamp(1.25rem,2.5vw,2rem)] pb-[clamp(6rem,10vw,8rem)]',
        !hasPrecedingSection && 'pt-[clamp(8rem,14vw,12rem)]',
      )}
    >
      <div className="mx-auto mb-[clamp(3rem,5vw,4rem)] grid max-w-[45rem] justify-items-center gap-4 text-center">
        <h2
          id="public-contact-heading"
          tabIndex={-1}
          className={cn(focusRing, 'scroll-mt-28 text-public-section text-center text-balance')}
        >
          {contact.heading}
        </h2>
        <p className="text-pretty text-neutral-400">{contact.intro}</p>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-12 md:gap-4">
        <div className="public-tile w-full rounded-xl border border-neutral-800 bg-linear-to-br from-neutral-900/50 to-neutral-800/50 p-5 sm:p-6 md:col-span-7 md:p-8">
          <form className="flex h-full flex-col gap-7" method="post" onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 sm:gap-6">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${idPrefix}-name`} className={labelClass}>
                  Name
                </label>
                <input
                  ref={nameRef}
                  id={`${idPrefix}-name`}
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={fieldLimits.name}
                  placeholder="Your name"
                  value={name}
                  disabled={fieldsDisabled}
                  aria-invalid={Boolean(fieldErrors.name) || undefined}
                  aria-describedby={fieldErrors.name ? `${idPrefix}-name-error` : undefined}
                  onChange={(event) => {
                    setName(event.currentTarget.value)
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }))
                  }}
                  className={inputClass}
                />
                {fieldErrors.name && (
                  <p id={`${idPrefix}-name-error`} className="text-xs text-red-400">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${idPrefix}-email`} className={labelClass}>
                  Email
                </label>
                <input
                  ref={emailRef}
                  id={`${idPrefix}-email`}
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={fieldLimits.email}
                  placeholder="you@example.com"
                  value={email}
                  disabled={fieldsDisabled}
                  aria-invalid={Boolean(fieldErrors.email) || undefined}
                  aria-describedby={fieldErrors.email ? `${idPrefix}-email-error` : undefined}
                  onChange={(event) => {
                    setEmail(event.currentTarget.value)
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }))
                  }}
                  className={inputClass}
                />
                {fieldErrors.email && (
                  <p id={`${idPrefix}-email-error`} className="text-xs text-red-400">
                    {fieldErrors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${idPrefix}-message`} className={labelClass}>
                Message
              </label>
              <textarea
                ref={messageRef}
                id={`${idPrefix}-message`}
                name="message"
                rows={3}
                required
                maxLength={fieldLimits.message}
                placeholder="Tell me about your project, question, or idea."
                value={message}
                disabled={fieldsDisabled}
                aria-invalid={Boolean(fieldErrors.message) || undefined}
                aria-describedby={fieldErrors.message ? `${idPrefix}-message-error` : undefined}
                onChange={(event) => {
                  setMessage(event.currentTarget.value)
                  if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: undefined }))
                }}
                className={cn(inputClass, 'min-h-24 resize-y')}
              />
              {fieldErrors.message && (
                <p id={`${idPrefix}-message-error`} className="text-xs text-red-400">
                  {fieldErrors.message}
                </p>
              )}
            </div>

            {/* Honeypot field to filter automated bots. */}
            <div className="pointer-events-none sr-only" aria-hidden="true" inert>
              <label htmlFor={`${idPrefix}-website`}>Website</label>
              <input
                id={`${idPrefix}-website`}
                name="_website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                disabled={fieldsDisabled}
                onChange={(event) => setWebsite(event.currentTarget.value)}
              />
            </div>

            {status && (
              <div
                role={status.type === 'error' ? 'alert' : 'status'}
                className={cn(
                  'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm leading-relaxed',
                  status.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-red-500/30 bg-red-500/10 text-red-200',
                )}
              >
                {status.type === 'success'
                  ? <CheckCircle2Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  : <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
                <span>{status.text}</span>
              </div>
            )}

            <div className="mt-auto flex flex-col gap-5 pt-1 xl:flex-row xl:items-center xl:justify-between">
              {formAvailable && turnstileSiteKey ? (
                <div
                  ref={turnstileSectionRef}
                  tabIndex={-1}
                  role="group"
                  aria-label="Human verification"
                  aria-describedby={turnstileErrorId}
                  className="flex flex-col gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300"
                >
                  <TurnstileWidget
                    siteKey={turnstileSiteKey}
                    resetSignal={resetSignal}
                    retrySignal={retrySignal}
                    onToken={(token) => {
                      setTurnstileToken(token)
                      if (token && fieldErrors.turnstile) {
                        setFieldErrors((prev) => ({ ...prev, turnstile: undefined }))
                      }
                    }}
                    onStatusChange={setTurnstileStatus}
                  />
                  {turnstileStatus === 'error' && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p id={turnstileErrorId} role="alert" className="text-xs text-red-400">
                        Verification widget could not load. Check your connection or disable blockers.
                      </p>
                      <button
                        type="button"
                        onClick={() => setRetrySignal((count) => count + 1)}
                        className={cn(
                          focusRing,
                          'cursor-pointer text-xs font-medium text-neutral-200 underline underline-offset-4 transition-colors hover:text-blue-400 motion-reduce:transition-none',
                        )}
                      >
                        Retry
                      </button>
                    </div>
                  )}
                  {fieldErrors.turnstile && turnstileStatus !== 'error' && (
                    <p id={turnstileErrorId} className="text-xs text-red-400">
                      {fieldErrors.turnstile}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-neutral-400">
                  Contact form submissions are temporarily unavailable.
                </p>
              )}

              <button
                type="submit"
                disabled={fieldsDisabled || turnstileStatus === 'error'}
                className={cn(
                  focusRing,
                  'group inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full border border-neutral-700 bg-neutral-900 px-8 py-3 font-medium text-neutral-100 transition-colors duration-300 hover:border-blue-600 hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-60 sm:w-fit motion-reduce:transition-none',
                )}
              >
                {submitting && <LoaderCircleIcon className="size-4 motion-safe:animate-spin" aria-hidden="true" />}
                <span>{submitting ? 'Sending...' : contact.submitLabel}</span>
                {!submitting && (
                  <ArrowUpRightIcon
                    className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          </form>
        </div>

        <aside
          aria-label="Contact details"
          className="public-tile flex h-full w-full flex-col items-start gap-6 rounded-xl border border-neutral-800 bg-linear-to-br from-neutral-900/50 to-neutral-800/50 p-5 sm:p-6 md:col-span-5 md:p-8"
        >
          <div className="flex flex-col gap-2">
            <h3 className="text-public-tile">Connect Directly</h3>
            <p className="text-neutral-400">
              {hasDirectContact
                ? 'Prefer reaching out directly? Send an email or connect on any of the profiles below.'
                : 'Send a note through the form or connect on any of the profiles below.'}
            </p>
          </div>

          {hasDirectContact && (
            <div className="flex w-full flex-col gap-4 pt-1">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className={cn(
                    focusRing,
                    'group inline-flex w-fit max-w-full items-center gap-3 text-neutral-200 no-underline transition-colors hover:text-blue-400 motion-reduce:transition-none',
                  )}
                >
                  <MailIcon className="size-4 shrink-0 text-neutral-500 transition-colors group-hover:text-blue-400 motion-reduce:transition-none" aria-hidden="true" />
                  <span className="truncate">{contact.email}</span>
                </a>
              )}

              {contact.phone && (
                telHref ? (
                  <a
                    href={telHref}
                    className={cn(
                      focusRing,
                      'group inline-flex w-fit items-center gap-3 text-neutral-200 no-underline transition-colors hover:text-blue-400 motion-reduce:transition-none',
                    )}
                  >
                    <PhoneIcon className="size-4 shrink-0 text-neutral-500 transition-colors group-hover:text-blue-400 motion-reduce:transition-none" aria-hidden="true" />
                    <span>{contact.phone}</span>
                  </a>
                ) : (
                  <span className="inline-flex w-fit items-center gap-3 text-neutral-200">
                    <PhoneIcon className="size-4 shrink-0 text-neutral-500" aria-hidden="true" />
                    <span>{contact.phone}</span>
                  </span>
                )
              )}
            </div>
          )}

          {hasSocialLinks && (
            <ul className="mt-auto flex flex-wrap gap-2 pt-2" aria-label="Social links">
              {contact.socialLinks.map((link, index) => (
                <li key={`${link.label}-${link.url}-${index}`}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      focusRing,
                      'group inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-black/40 px-4 py-2 text-sm text-neutral-300 no-underline transition-colors hover:border-neutral-600 hover:bg-neutral-900 hover:text-neutral-100 motion-reduce:transition-none',
                    )}
                  >
                    <SocialGlyph url={link.url} />
                    <span>{link.label}</span>
                    <ArrowUpRightIcon
                      className="size-3.5 text-neutral-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-200 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  )
}
