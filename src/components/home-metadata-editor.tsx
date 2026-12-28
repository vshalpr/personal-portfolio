import { createServerFn, useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { z } from 'zod'
import { HomeEditorCard } from '@/components/home-editor-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { requireDashboardOwner } from '../server/auth.server'
import { readHomeMetadata, saveHomeMetadata } from '../server/home-metadata.server'

const titleLimit = 255
const descriptionLimit = 500

const metadataInput = z.strictObject({
  title: z.string().trim().max(titleLimit).transform((value) => value || null),
  description: z.string().trim().max(descriptionLimit).transform((value) => value || null),
  expectedRevision: z.int().nonnegative(),
})

const saveMetadata = createServerFn({ method: 'POST' })
  .validator((input: z.input<typeof metadataInput>) => input)
  .handler(async ({ data }) => {
    const owner = await requireDashboardOwner()
    const parsed = metadataInput.safeParse(data)
    if (!parsed.success) return { status: 'invalid' as const }

    const result = await saveHomeMetadata(parsed.data, owner.id)
    return result.ok ? { status: 'saved' as const, state: result.state } : { status: 'conflict' as const }
  })

const loadLatestMetadata = createServerFn({ method: 'GET' }).handler(async () => {
  await requireDashboardOwner()
  return readHomeMetadata()
})

export function HomeMetadataEditor({ initial }: { initial: Awaited<ReturnType<typeof readHomeMetadata>> }) {
  const save = useServerFn(saveMetadata)
  const loadLatest = useServerFn(loadLatestMetadata)
  const [saved, setSaved] = useState(initial)
  const [title, setTitle] = useState(initial.title)
  const [description, setDescription] = useState(initial.description)
  const [pending, setPending] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const [recoveryFailed, setRecoveryFailed] = useState(false)
  const [feedback, setFeedback] = useState<'saved' | 'conflict' | 'invalid' | 'error'>()
  const dirty = title.trim() !== saved.title || description.trim() !== saved.description

  function applySavedMetadata(state: typeof initial) {
    setSaved(state)
    setTitle(state.title)
    setDescription(state.description)
  }

  async function submit() {
    if (!dirty || pending || feedback === 'conflict') return
    setPending(true)
    setFeedback(undefined)
    try {
      const result = await save({ data: { title, description, expectedRevision: saved.revision } })
      if (!result) return
      if (result.status === 'saved') {
        applySavedMetadata(result.state)
      }
      setFeedback(result.status)
    } catch {
      setFeedback('error')
    } finally {
      setPending(false)
    }
  }

  async function recoverConflict() {
    if (recovering) return
    setRecovering(true)
    setRecoveryFailed(false)
    try {
      const latest = await loadLatest()
      if (!latest) return
      applySavedMetadata(latest)
      setFeedback(undefined)
    } catch {
      setRecoveryFailed(true)
    } finally {
      setRecovering(false)
    }
  }

  function reset() {
    setTitle(saved.title)
    setDescription(saved.description)
    setFeedback(undefined)
  }

  return (
    <>
      {feedback === 'conflict' && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {recoveryFailed
                ? 'Could not load the latest metadata. Try again.'
                : 'Metadata changed elsewhere. Load the latest values to replace the edits in this tab.'}
            </span>
            <Button variant="outline" type="button" disabled={recovering} onClick={recoverConflict}>
              {recovering ? 'Loading…' : 'Load latest metadata'}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <HomeEditorCard
        sectionKey="metadata"
        dirty={dirty}
        saving={pending}
        disabled={pending || feedback === 'conflict'}
        onReset={reset}
        onSubmit={() => void submit()}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="meta-title">Meta title</FieldLabel>
            <Input
              id="meta-title"
              value={title}
              maxLength={titleLimit}
              disabled={pending}
              aria-describedby="metadata-inheritance"
              onChange={(event) => setTitle(event.currentTarget.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="meta-description">Meta description</FieldLabel>
            <Textarea
              id="meta-description"
              value={description}
              maxLength={descriptionLimit}
              rows={4}
              disabled={pending}
              aria-describedby="metadata-inheritance"
              onChange={(event) => setDescription(event.currentTarget.value)}
            />
            <FieldDescription id="metadata-inheritance">Leave either field empty to use its default.</FieldDescription>
          </Field>
          {feedback === 'saved' && !dirty && <p role="status" className="text-sm text-muted-foreground">Metadata saved.</p>}
          {(feedback === 'invalid' || feedback === 'error') && (
            <Alert variant="destructive">
              <AlertDescription>
                {feedback === 'invalid' ? 'Use at most 255 characters for the title and 500 for the description.' :
                  'Could not save metadata. Try again.'}
              </AlertDescription>
            </Alert>
          )}
          <Separator />
          <section aria-labelledby="resolved-metadata" className="flex flex-col gap-3">
            <h3 id="resolved-metadata" className="font-semibold">Resolved metadata</h3>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="grid content-start gap-1">
                <dt className="text-muted-foreground">Title</dt>
                <dd className="wrap-anywhere">{saved.effective.title ?? 'No title set'}</dd>
              </div>
              <div className="grid content-start gap-1">
                <dt className="text-muted-foreground">Description</dt>
                <dd className="wrap-anywhere whitespace-pre-wrap">{saved.effective.description ?? 'No description set'}</dd>
              </div>
            </dl>
          </section>
        </FieldGroup>
      </HomeEditorCard>
    </>
  )
}
