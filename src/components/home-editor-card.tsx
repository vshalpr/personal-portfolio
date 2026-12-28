import { SaveIcon } from 'lucide-react'
import type { ReactNode, SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { homeSectionMeta, type HomeSectionKey } from '../home-page'

export function HomeEditorCard({
  sectionKey,
  dirty,
  saving,
  disabled,
  onReset,
  onSubmit,
  children,
}: {
  sectionKey: HomeSectionKey | 'metadata'
  dirty: boolean
  saving: boolean
  disabled: boolean
  onReset: () => void
  onSubmit: () => void
  children: ReactNode
}) {
  const formId = `home-section-${sectionKey}`
  const meta = sectionKey === 'metadata'
    ? { label: 'Metadata', description: 'Set the title and description for Home.' }
    : homeSectionMeta[sectionKey]

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (dirty && !disabled) onSubmit()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {meta.label}
          {dirty && (
            <>
              <span aria-hidden="true">*</span>
              <span className="sr-only"> (unsaved)</span>
            </>
          )}
        </CardTitle>
        <CardDescription>{meta.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form id={formId} onSubmit={handleSubmit} aria-busy={saving} noValidate>
          <fieldset disabled={disabled} className="min-w-0">
            {children}
          </fieldset>
        </form>
      </CardContent>
      <CardFooter className="flex flex-wrap items-center justify-between gap-3">
        <Button type="button" variant="outline" disabled={!dirty || disabled} onClick={onReset}>
          Reset section
        </Button>
        <Button type="submit" form={formId} disabled={!dirty || disabled}>
          {saving ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
          Save {meta.label}
        </Button>
      </CardFooter>
    </Card>
  )
}
