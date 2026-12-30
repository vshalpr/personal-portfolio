import { createFileRoute, useRouter } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
} from 'lucide-react'
import { useState } from 'react'
import { HomeEditorCard } from '@/components/home-editor-card'
import { HomeMetadataEditor } from '@/components/home-metadata-editor'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/components/ui/toast'
import {
  areHomeSectionValuesEqual,
  homeSectionKeys,
  homeSectionMeta,
  homeSectionSchemas,
  parseHomeEditorSearch,
  skillIconKeys,
  skillIconLabels,
  splitCommaList,
  type AboutSection,
  type ContactSection,
  type HomeSectionKey,
  type HomeSections,
  type ProjectsSection,
  type SkillIconKey,
  type SkillsSection,
} from '../home-page'
import { requireDashboardOwner } from '../server/auth.server'
import { readHomeMetadata } from '../server/home-metadata.server'
import {
  discardHomeChanges,
  publishHomeChanges,
  readHomeEditorState,
  saveHomeSection,
  type HomeEditorState,
  type HomeMutationResult,
  type ValidationIssue,
} from '../server/home-content.server'

const dateTime = new Intl.DateTimeFormat('en', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

function assertPlainObject(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${label}.`)
  }
  return value as Record<string, unknown>
}

function assertRevision(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('Invalid draft revision.')
  }
  return value
}

function validateSaveSectionInput(input: unknown) {
  const data = assertPlainObject(input, 'section payload')
  const sectionKey = data.sectionKey
  if (typeof sectionKey !== 'string' || !(homeSectionKeys as readonly string[]).includes(sectionKey)) {
    throw new Error('Invalid section key.')
  }
  return {
    sectionKey: sectionKey as HomeSectionKey,
    content: assertPlainObject(data.content, 'section content'),
    expectedRevision: assertRevision(data.expectedRevision),
  }
}

function validateRevisionInput(input: unknown) {
  const data = assertPlainObject(input, 'revision payload')
  return {
    expectedRevision: assertRevision(data.expectedRevision),
  }
}

const loadHomeEditor = createServerFn({ method: 'GET' }).handler(async () => {
  await requireDashboardOwner()
  const [home, metadata] = await Promise.all([readHomeEditorState(), readHomeMetadata()])
  return { home, metadata }
})

const saveHomeSectionFn = createServerFn({ method: 'POST' })
  .validator(validateSaveSectionInput)
  .handler(async ({ data }) => {
    const user = await requireDashboardOwner()
    return saveHomeSection({
      sectionKey: data.sectionKey,
      content: data.content,
      expectedRevision: data.expectedRevision,
      userId: user.id,
    })
  })

const discardHomeDraftFn = createServerFn({ method: 'POST' })
  .validator(validateRevisionInput)
  .handler(async ({ data }) => {
    const user = await requireDashboardOwner()
    return discardHomeChanges({
      expectedRevision: data.expectedRevision,
      userId: user.id,
    })
  })

const publishHomeDraftFn = createServerFn({ method: 'POST' })
  .validator(validateRevisionInput)
  .handler(async ({ data }) => {
    const user = await requireDashboardOwner()
    return publishHomeChanges({
      expectedRevision: data.expectedRevision,
      userId: user.id,
    })
  })

export const Route = createFileRoute('/admin/home')({
  validateSearch: parseHomeEditorSearch,
  loader: {
    handler: () => loadHomeEditor(),
    staleReloadMode: 'blocking',
  },
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  component: DashboardHomeEditor,
})

type ProjectDraftItem = Omit<ProjectsSection['items'][number], 'technologies'> & {
  technologiesText: string
}

type ProjectsDraft = {
  heading: string
  intro: string
  items: ProjectDraftItem[]
}

type SkillGroupDraft = Omit<SkillsSection['groups'][number], 'skills'> & {
  skillsText: string
}

type SkillsDraft = {
  heading: string
  intro: string
  groups: SkillGroupDraft[]
}

type HomeEditorDrafts = {
  about: AboutSection
  projects: ProjectsDraft
  skills: SkillsDraft
  contact: ContactSection
}

function toProjectsDraft(projects: ProjectsSection): ProjectsDraft {
  return {
    heading: projects.heading,
    intro: projects.intro,
    items: projects.items.map((item) => ({
      title: item.title,
      summary: item.summary,
      description: item.description,
      technologiesText: item.technologies.join(', '),
      year: item.year,
      imageUrl: item.imageUrl,
      imageAlt: item.imageAlt,
      liveUrl: item.liveUrl,
      repoUrl: item.repoUrl,
    })),
  }
}

function fromProjectsDraft(draft: ProjectsDraft): ProjectsSection {
  return {
    heading: draft.heading,
    intro: draft.intro,
    items: draft.items.map((item) => ({
      title: item.title,
      summary: item.summary,
      description: item.description,
      technologies: splitCommaList(item.technologiesText),
      year: item.year,
      imageUrl: item.imageUrl,
      imageAlt: item.imageAlt,
      liveUrl: item.liveUrl,
      repoUrl: item.repoUrl,
    })),
  }
}

function toSkillsDraft(skills: SkillsSection): SkillsDraft {
  return {
    heading: skills.heading,
    intro: skills.intro,
    groups: skills.groups.map((group) => ({
      title: group.title,
      description: group.description,
      ...(group.icon ? { icon: group.icon } : {}),
      skillsText: group.skills.join(', '),
    })),
  }
}

function fromSkillsDraft(draft: SkillsDraft): SkillsSection {
  return {
    heading: draft.heading,
    intro: draft.intro,
    groups: draft.groups.map((group) => ({
      title: group.title,
      description: group.description,
      ...(group.icon ? { icon: group.icon } : {}),
      skills: splitCommaList(group.skillsText),
    })),
  }
}

function createDraftsFromSections(sections: HomeSections): HomeEditorDrafts {
  return {
    about: { ...sections.about },
    projects: toProjectsDraft(sections.projects),
    skills: toSkillsDraft(sections.skills),
    contact: {
      ...sections.contact,
      socialLinks: sections.contact.socialLinks.map((link) => ({ ...link })),
    },
  }
}

function moveItem<T>(items: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  const current = next[index]
  const other = next[target]
  if (current === undefined || other === undefined) return items
  next[index] = other
  next[target] = current
  return next
}

function formatUtcTimestamp(value: string | null) {
  if (!value) return null
  return `${dateTime.format(new Date(value))} UTC`
}

function getFieldError(issues: ValidationIssue[], sectionKey: HomeSectionKey, path: string) {
  const prefix = `sections.${sectionKey}.${path}`
  return issues.find((issue) => issue.path === path || issue.path === prefix)?.message
}

function DashboardHomeEditor() {
  const { home: initialState, metadata } = Route.useLoaderData()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const router = useRouter()
  const saveSection = useServerFn(saveHomeSectionFn)
  const discardDraft = useServerFn(discardHomeDraftFn)
  const publishDraft = useServerFn(publishHomeDraftFn)

  const [editorState, setEditorState] = useState<HomeEditorState>(initialState)
  const [drafts, setDrafts] = useState<HomeEditorDrafts>(() => createDraftsFromSections(initialState.sections))
  const [pendingAction, setPendingAction] = useState<HomeSectionKey | 'discard' | 'publish' | null>(null)
  const [validationIssues, setValidationIssues] = useState<Record<HomeSectionKey, ValidationIssue[]>>({
    about: [],
    projects: [],
    skills: [],
    contact: [],
  })
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false)

  const activeSection = search.section ?? 'about'
  const editingMetadata = activeSection === 'metadata'

  const dirtySections = homeSectionKeys.filter((key) => {
    switch (key) {
      case 'about':
        return !areHomeSectionValuesEqual('about', drafts.about, editorState.sections.about)
      case 'projects':
        return !areHomeSectionValuesEqual('projects', fromProjectsDraft(drafts.projects), editorState.sections.projects)
      case 'skills':
        return !areHomeSectionValuesEqual('skills', fromSkillsDraft(drafts.skills), editorState.sections.skills)
      case 'contact':
        return !areHomeSectionValuesEqual('contact', drafts.contact, editorState.sections.contact)
    }
  })

  const statusBadge = !editorState.isPublished
    ? { label: 'Unpublished', variant: 'outline' as const }
    : editorState.hasUnpublishedChanges
      ? { label: 'Unpublished changes', variant: 'secondary' as const }
      : { label: 'Published', variant: 'default' as const }

  function clearSectionIssues(sectionKey: HomeSectionKey) {
    setValidationIssues((previous) => (previous[sectionKey].length ? { ...previous, [sectionKey]: [] } : previous))
  }

  function updateSectionDraft<K extends HomeSectionKey>(
    sectionKey: K,
    nextDraft: HomeEditorDrafts[K],
  ) {
    setDrafts((previous) => ({ ...previous, [sectionKey]: nextDraft }))

    if (validationIssues[sectionKey].length > 0) {
      const normalized =
        sectionKey === 'about'
          ? (nextDraft as AboutSection)
          : sectionKey === 'projects'
            ? fromProjectsDraft(nextDraft as ProjectsDraft)
            : sectionKey === 'skills'
              ? fromSkillsDraft(nextDraft as SkillsDraft)
              : (nextDraft as ContactSection)

      const parsed = homeSectionSchemas[sectionKey].safeParse(normalized)
      if (parsed.success) {
        clearSectionIssues(sectionKey)
        toast.close('home-validation-error')
      } else {
        const nextIssues: ValidationIssue[] = parsed.error.issues.map((issue) => ({
          path: issue.path.map(String).join('.'),
          message: issue.message,
        }))
        setValidationIssues((previous) => ({ ...previous, [sectionKey]: nextIssues }))
      }
      return
    }
  }

  function resetSectionDraft(sectionKey: HomeSectionKey, sourceSections = editorState.sections) {
    clearSectionIssues(sectionKey)
    toast.close('home-validation-error')
    setDrafts((previous) => {
      switch (sectionKey) {
        case 'about':
          return { ...previous, about: { ...sourceSections.about } }
        case 'projects':
          return { ...previous, projects: toProjectsDraft(sourceSections.projects) }
        case 'skills':
          return { ...previous, skills: toSkillsDraft(sourceSections.skills) }
        case 'contact':
          return {
            ...previous,
            contact: {
              ...sourceSections.contact,
              socialLinks: sourceSections.contact.socialLinks.map((link) => ({ ...link })),
            },
          }
      }
    })
  }

  function applyServerState(nextState: HomeEditorState, sectionOnly?: HomeSectionKey) {
    setEditorState(nextState)
    if (sectionOnly) {
      resetSectionDraft(sectionOnly, nextState.sections)
    } else {
      setDrafts(createDraftsFromSections(nextState.sections))
      setValidationIssues({ about: [], projects: [], skills: [], contact: [] })
    }
  }

  function handleMutationFailure(result: Extract<HomeMutationResult, { ok: false }>, sectionKey?: HomeSectionKey) {
    if (result.code === 'CONFLICT') {
      const latestState = result.state
      toast.add({
        id: 'home-conflict-error',
        title: result.message,
        type: 'error',
        timeout: 10000,
        actionProps: latestState
          ? {
              children: 'Load latest draft',
              onClick: () => {
                toast.close('home-conflict-error')
                applyServerState(latestState)
                toast.add({
                  title: `Loaded latest draft (revision ${latestState.draftRevision}).`,
                  type: 'success',
                })
                void router.invalidate()
              },
            }
          : undefined,
      })
      return
    }
    if (sectionKey) {
      setValidationIssues((previous) => ({ ...previous, [sectionKey]: result.issues ?? [] }))
    }
    toast.add({
      id: 'home-validation-error',
      title: result.message,
      type: 'error',
    })
  }

  async function handleSaveSection(sectionKey: HomeSectionKey) {
    if (pendingAction) return
    setPendingAction(sectionKey)
    clearSectionIssues(sectionKey)

    const content =
      sectionKey === 'about'
        ? drafts.about
        : sectionKey === 'projects'
          ? fromProjectsDraft(drafts.projects)
          : sectionKey === 'skills'
            ? fromSkillsDraft(drafts.skills)
            : drafts.contact

    try {
      const result = await saveSection({
        data: {
          sectionKey,
          content: content as Record<string, unknown>,
          expectedRevision: editorState.draftRevision,
        },
      })
      if (!result.ok) {
        handleMutationFailure(result, sectionKey)
        return
      }
      toast.close('home-validation-error')
      toast.close('home-conflict-error')
      applyServerState(result.state, sectionKey)
      toast.add({
        title: `Saved ${homeSectionMeta[sectionKey].label} draft (revision ${result.state.draftRevision}).`,
        type: 'success',
      })
      await router.invalidate()
    } catch {
      toast.add({
        title: `Could not save ${homeSectionMeta[sectionKey].label}. Try again.`,
        type: 'error',
      })
    } finally {
      setPendingAction(null)
    }
  }

  async function handleDiscardDraft() {
    if (pendingAction) return
    setPendingAction('discard')

    try {
      const result = await discardDraft({
        data: { expectedRevision: editorState.draftRevision },
      })
      if (!result.ok) {
        setDiscardDialogOpen(false)
        handleMutationFailure(result)
        return
      }
      setDiscardDialogOpen(false)
      toast.close('home-validation-error')
      toast.close('home-conflict-error')
      applyServerState(result.state)
      toast.add({
        title: editorState.isPublished
          ? `Discarded unpublished draft changes (revision ${result.state.draftRevision}).`
          : `Reset draft to defaults (revision ${result.state.draftRevision}).`,
        type: 'success',
      })
      await router.invalidate()
    } catch {
      setDiscardDialogOpen(false)
      toast.add({
        title: 'Could not discard draft changes. Try again.',
        type: 'error',
      })
    } finally {
      setPendingAction(null)
    }
  }

  async function handlePublishDraft() {
    if (pendingAction) return
    setPendingAction('publish')

    try {
      const result = await publishDraft({
        data: { expectedRevision: editorState.draftRevision },
      })
      if (!result.ok) {
        handleMutationFailure(result)
        return
      }
      toast.close('home-validation-error')
      toast.close('home-conflict-error')
      applyServerState(result.state)
      toast.add({
        title: `Published Home (revision ${result.state.publishedRevision}).`,
        type: 'success',
      })
      await router.invalidate()
    } catch {
      toast.add({
        title: 'Could not publish Home. Try again.',
        type: 'error',
      })
    } finally {
      setPendingAction(null)
    }
  }

  function handleTabChange(value: unknown) {
    const search = parseHomeEditorSearch({ section: value })
    if (!search.section) return
    void navigate({
      search,
      replace: true,
    })
  }

  const draftSavedLabel = editorState.updatedAt
    ? `Draft revision ${editorState.draftRevision} · saved ${formatUtcTimestamp(editorState.updatedAt)}`
    : `Draft revision ${editorState.draftRevision} · default content`

  const publishedLabel = editorState.isPublished
    ? `Published revision ${editorState.publishedRevision}${editorState.publishedAt ? ` · ${formatUtcTimestamp(editorState.publishedAt)}` : ''}`
    : 'Not published yet'

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-2xl font-semibold tracking-tight">Home page</h2>
            {!editingMetadata && <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>}
          </div>
          {!editingMetadata && (
            <p className="text-sm text-muted-foreground">
              {draftSavedLabel} · {publishedLabel}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2" hidden={editingMetadata}>
          <a
            href="/api/static-pages/public/home"
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'outline' })}
          >
            Public JSON
            <ArrowUpRightIcon data-icon="inline-end" />
          </a>

          <AlertDialog
            open={discardDialogOpen}
            onOpenChange={(open, details) => {
              if (pendingAction === 'discard') details.cancel()
              else setDiscardDialogOpen(open)
            }}
          >
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  disabled={!editorState.canDiscard || dirtySections.length > 0 || pendingAction !== null}
                />
              }
            >
              <RotateCcwIcon data-icon="inline-start" />
              Discard draft
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Discard unpublished draft changes?</AlertDialogTitle>
                <AlertDialogDescription>
                  {editorState.isPublished
                    ? 'The draft will revert to the currently published Home content.'
                    : 'The draft will revert to the default Home starter content.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={pendingAction === 'discard'}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  type="button"
                  disabled={pendingAction === 'discard'}
                  onClick={handleDiscardDraft}
                >
                  {pendingAction === 'discard' && <Spinner data-icon="inline-start" />}
                  Discard draft
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            type="button"
            disabled={!editorState.canPublish || dirtySections.length > 0 || pendingAction !== null}
            onClick={handlePublishDraft}
          >
            {pendingAction === 'publish' && <Spinner data-icon="inline-start" />}
            Publish
          </Button>
        </div>
      </header>

      <Tabs value={activeSection} onValueChange={handleTabChange}>
        <TabsList aria-label="Home page editor">
          {homeSectionKeys.map((key) => (
            <TabsTrigger key={key} value={key}>
              <span>
                {homeSectionMeta[key].label}
                {dirtySections.includes(key) && (
                  <>
                    <span aria-hidden="true">*</span>
                    <span className="sr-only"> (unsaved)</span>
                  </>
                )}
              </span>
            </TabsTrigger>
          ))}
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
        </TabsList>

        <TabsContent value="about">
          <HomeEditorCard
            sectionKey="about"
            dirty={dirtySections.includes('about')}
            saving={pendingAction === 'about'}
            disabled={pendingAction !== null}
            onReset={() => resetSectionDraft('about')}
            onSubmit={() => void handleSaveSection('about')}
          >
            <AboutSectionFields
              value={drafts.about}
              issues={validationIssues.about}
              onChange={(next) => updateSectionDraft('about', next)}
            />
          </HomeEditorCard>
        </TabsContent>

        <TabsContent value="projects">
          <HomeEditorCard
            sectionKey="projects"
            dirty={dirtySections.includes('projects')}
            saving={pendingAction === 'projects'}
            disabled={pendingAction !== null}
            onReset={() => resetSectionDraft('projects')}
            onSubmit={() => void handleSaveSection('projects')}
          >
            <ProjectsSectionFields
              value={drafts.projects}
              issues={validationIssues.projects}
              onChange={(next) => updateSectionDraft('projects', next)}
            />
          </HomeEditorCard>
        </TabsContent>

        <TabsContent value="skills">
          <HomeEditorCard
            sectionKey="skills"
            dirty={dirtySections.includes('skills')}
            saving={pendingAction === 'skills'}
            disabled={pendingAction !== null}
            onReset={() => resetSectionDraft('skills')}
            onSubmit={() => void handleSaveSection('skills')}
          >
            <SkillsSectionFields
              value={drafts.skills}
              issues={validationIssues.skills}
              onChange={(next) => updateSectionDraft('skills', next)}
            />
          </HomeEditorCard>
        </TabsContent>

        <TabsContent value="contact">
          <HomeEditorCard
            sectionKey="contact"
            dirty={dirtySections.includes('contact')}
            saving={pendingAction === 'contact'}
            disabled={pendingAction !== null}
            onReset={() => resetSectionDraft('contact')}
            onSubmit={() => void handleSaveSection('contact')}
          >
            <ContactSectionFields
              value={drafts.contact}
              issues={validationIssues.contact}
              onChange={(next) => updateSectionDraft('contact', next)}
            />
          </HomeEditorCard>
        </TabsContent>
        <TabsContent value="metadata" keepMounted className={editingMetadata ? undefined : 'hidden'}>
          <HomeMetadataEditor initial={metadata} />
        </TabsContent>
      </Tabs>
    </section>
  )
}

function AboutSectionFields({
  value,
  issues,
  onChange,
}: {
  value: AboutSection
  issues: ValidationIssue[]
  onChange: (next: AboutSection) => void
}) {
  const err = (path: string) => getFieldError(issues, 'about', path)

  return (
    <FieldGroup>
      <div className="grid gap-4 lg:grid-cols-2">
        <Field data-invalid={Boolean(err('headline')) || undefined}>
          <FieldLabel htmlFor="about-headline">Headline</FieldLabel>
          <Input
            id="about-headline"
            value={value.headline}
            aria-invalid={Boolean(err('headline')) || undefined}
            onChange={(event) => onChange({ ...value, headline: event.currentTarget.value })}
          />
          <FieldError>{err('headline')}</FieldError>
        </Field>
        <Field data-invalid={Boolean(err('role')) || undefined}>
          <FieldLabel htmlFor="about-role">Role</FieldLabel>
          <Textarea
            id="about-role"
            rows={1}
            className="min-h-8 py-1"
            value={value.role}
            aria-invalid={Boolean(err('role')) || undefined}
            onChange={(event) => onChange({ ...value, role: event.currentTarget.value.replace(/[\r\n]+/g, ' ') })}
          />
          <FieldError>{err('role')}</FieldError>
        </Field>
      </div>

      <Field data-invalid={Boolean(err('intro')) || undefined}>
        <FieldLabel htmlFor="about-intro">Intro</FieldLabel>
        <Textarea
          id="about-intro"
          rows={3}
          value={value.intro}
          aria-invalid={Boolean(err('intro')) || undefined}
          onChange={(event) => onChange({ ...value, intro: event.currentTarget.value })}
        />
        <FieldError>{err('intro')}</FieldError>
      </Field>

      <Separator />

      <Field data-invalid={Boolean(err('heading')) || undefined}>
        <FieldLabel htmlFor="about-heading">About heading</FieldLabel>
        <Input
          id="about-heading"
          value={value.heading}
          aria-invalid={Boolean(err('heading')) || undefined}
          onChange={(event) => onChange({ ...value, heading: event.currentTarget.value })}
        />
        <FieldError>{err('heading')}</FieldError>
      </Field>

      <Field data-invalid={Boolean(err('bio')) || undefined}>
        <FieldLabel htmlFor="about-bio">Biography</FieldLabel>
        <Textarea
          id="about-bio"
          rows={5}
          value={value.bio}
          aria-invalid={Boolean(err('bio')) || undefined}
          onChange={(event) => onChange({ ...value, bio: event.currentTarget.value })}
        />
        <FieldError>{err('bio')}</FieldError>
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <Field data-invalid={Boolean(err('ctaLabel')) || undefined}>
          <FieldLabel htmlFor="about-cta-label">CTA label</FieldLabel>
          <Input
            id="about-cta-label"
            value={value.ctaLabel}
            aria-invalid={Boolean(err('ctaLabel')) || undefined}
            onChange={(event) => onChange({ ...value, ctaLabel: event.currentTarget.value })}
          />
          <FieldDescription>Leave both CTA fields blank to hide the link.</FieldDescription>
          <FieldError>{err('ctaLabel')}</FieldError>
        </Field>
        <Field data-invalid={Boolean(err('ctaUrl')) || undefined}>
          <FieldLabel htmlFor="about-cta-url">CTA URL</FieldLabel>
          <Input
            id="about-cta-url"
            value={value.ctaUrl}
            placeholder="/resume/Vishal_Pawar_Resume_2025.pdf"
            aria-invalid={Boolean(err('ctaUrl')) || undefined}
            onChange={(event) => onChange({ ...value, ctaUrl: event.currentTarget.value })}
          />
          <FieldDescription>Use an https:// URL or a root-relative path starting with /.</FieldDescription>
          <FieldError>{err('ctaUrl')}</FieldError>
        </Field>
      </div>
    </FieldGroup>
  )
}

function ProjectsSectionFields({
  value,
  issues,
  onChange,
}: {
  value: ProjectsDraft
  issues: ValidationIssue[]
  onChange: (next: ProjectsDraft) => void
}) {
  const err = (path: string) => getFieldError(issues, 'projects', path)

  function updateItem(index: number, patch: Partial<ProjectDraftItem>) {
    const items = value.items.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    onChange({ ...value, items })
  }

  function addItem() {
    if (value.items.length >= 12) return
    onChange({
      ...value,
      items: [
        ...value.items,
        {
          title: '',
          summary: '',
          description: '',
          technologiesText: '',
          year: '',
          imageUrl: '',
          imageAlt: '',
          liveUrl: '',
          repoUrl: '',
        },
      ],
    })
  }

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(err('heading')) || undefined}>
        <FieldLabel htmlFor="projects-heading">Projects heading</FieldLabel>
        <Input
          id="projects-heading"
          value={value.heading}
          aria-invalid={Boolean(err('heading')) || undefined}
          onChange={(event) => onChange({ ...value, heading: event.currentTarget.value })}
        />
        <FieldError>{err('heading')}</FieldError>
      </Field>

      <Field data-invalid={Boolean(err('intro')) || undefined}>
        <FieldLabel htmlFor="projects-intro">Projects intro</FieldLabel>
        <Textarea
          id="projects-intro"
          rows={2}
          value={value.intro}
          aria-invalid={Boolean(err('intro')) || undefined}
          onChange={(event) => onChange({ ...value, intro: event.currentTarget.value })}
        />
        <FieldError>{err('intro')}</FieldError>
      </Field>

      <Separator />

      <FieldSet>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>Projects ({value.items.length})</FieldLegend>
          <Button type="button" variant="outline" size="sm" disabled={value.items.length >= 12} onClick={addItem}>
            <PlusIcon data-icon="inline-start" />
            Add project
          </Button>
        </div>
        <FieldError>{err('items')}</FieldError>

        <div className="flex flex-col gap-4">
          {value.items.map((item, index) => {
            const itemErr = (field: string) => err(`items.${index}.${field}`)
            const techError =
              itemErr('technologies') ??
              issues.find((issue) => issue.path.startsWith(`items.${index}.technologies.`) || issue.path.startsWith(`sections.projects.items.${index}.technologies.`))?.message

            return (
              <Card key={index} size="sm">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>{item.title.trim() || `Project ${index + 1}`}</CardTitle>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move project ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => onChange({ ...value, items: moveItem(value.items, index, -1) })}
                      >
                        <ArrowUpIcon />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move project ${index + 1} down`}
                        disabled={index === value.items.length - 1}
                        onClick={() => onChange({ ...value, items: moveItem(value.items, index, 1) })}
                      >
                        <ArrowDownIcon />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove project ${index + 1}`}
                        disabled={value.items.length <= 1}
                        onClick={() => onChange({ ...value, items: value.items.filter((_, idx) => idx !== index) })}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <FieldGroup>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Field className="md:col-span-2" data-invalid={Boolean(itemErr('title')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-title`}>Title</FieldLabel>
                        <Input
                          id={`project-${index}-title`}
                          value={item.title}
                          aria-invalid={Boolean(itemErr('title')) || undefined}
                          onChange={(event) => updateItem(index, { title: event.currentTarget.value })}
                        />
                        <FieldError>{itemErr('title')}</FieldError>
                      </Field>
                      <Field data-invalid={Boolean(itemErr('year')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-year`}>Year</FieldLabel>
                        <Input
                          id={`project-${index}-year`}
                          value={item.year}
                          placeholder="2024"
                          aria-invalid={Boolean(itemErr('year')) || undefined}
                          onChange={(event) => updateItem(index, { year: event.currentTarget.value })}
                        />
                        <FieldError>{itemErr('year')}</FieldError>
                      </Field>
                    </div>

                    <Field data-invalid={Boolean(itemErr('summary')) || undefined}>
                      <FieldLabel htmlFor={`project-${index}-summary`}>Summary</FieldLabel>
                      <Input
                        id={`project-${index}-summary`}
                        value={item.summary}
                        aria-invalid={Boolean(itemErr('summary')) || undefined}
                        onChange={(event) => updateItem(index, { summary: event.currentTarget.value })}
                      />
                      <FieldError>{itemErr('summary')}</FieldError>
                    </Field>

                    <Field data-invalid={Boolean(itemErr('description')) || undefined}>
                      <FieldLabel htmlFor={`project-${index}-description`}>Description</FieldLabel>
                      <Textarea
                        id={`project-${index}-description`}
                        rows={3}
                        value={item.description}
                        aria-invalid={Boolean(itemErr('description')) || undefined}
                        onChange={(event) => updateItem(index, { description: event.currentTarget.value })}
                      />
                      <FieldError>{itemErr('description')}</FieldError>
                    </Field>

                    <Field data-invalid={Boolean(techError) || undefined}>
                      <FieldLabel htmlFor={`project-${index}-technologies`}>Technologies</FieldLabel>
                      <Input
                        id={`project-${index}-technologies`}
                        value={item.technologiesText}
                        placeholder="TypeScript, React, PostgreSQL"
                        aria-invalid={Boolean(techError) || undefined}
                        onChange={(event) => updateItem(index, { technologiesText: event.currentTarget.value })}
                      />
                      <FieldDescription>Separate technologies with commas.</FieldDescription>
                      <FieldError>{techError}</FieldError>
                    </Field>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Field data-invalid={Boolean(itemErr('imageUrl')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-image-url`}>Image URL</FieldLabel>
                        <Input
                          id={`project-${index}-image-url`}
                          value={item.imageUrl}
                          placeholder="/images/project.webp"
                          aria-invalid={Boolean(itemErr('imageUrl')) || undefined}
                          onChange={(event) => updateItem(index, { imageUrl: event.currentTarget.value })}
                        />
                        <FieldError>{itemErr('imageUrl')}</FieldError>
                      </Field>
                      <Field data-invalid={Boolean(itemErr('imageAlt')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-image-alt`}>Image alt text</FieldLabel>
                        <Input
                          id={`project-${index}-image-alt`}
                          value={item.imageAlt}
                          aria-invalid={Boolean(itemErr('imageAlt')) || undefined}
                          onChange={(event) => updateItem(index, { imageAlt: event.currentTarget.value })}
                        />
                        <FieldDescription>Required when an image URL is set.</FieldDescription>
                        <FieldError>{itemErr('imageAlt')}</FieldError>
                      </Field>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Field data-invalid={Boolean(itemErr('liveUrl')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-live-url`}>Live URL</FieldLabel>
                        <Input
                          id={`project-${index}-live-url`}
                          value={item.liveUrl}
                          placeholder="https://example.com"
                          aria-invalid={Boolean(itemErr('liveUrl')) || undefined}
                          onChange={(event) => updateItem(index, { liveUrl: event.currentTarget.value })}
                        />
                        <FieldError>{itemErr('liveUrl')}</FieldError>
                      </Field>
                      <Field data-invalid={Boolean(itemErr('repoUrl')) || undefined}>
                        <FieldLabel htmlFor={`project-${index}-repo-url`}>Repository URL</FieldLabel>
                        <Input
                          id={`project-${index}-repo-url`}
                          value={item.repoUrl}
                          placeholder="https://github.com/..."
                          aria-invalid={Boolean(itemErr('repoUrl')) || undefined}
                          onChange={(event) => updateItem(index, { repoUrl: event.currentTarget.value })}
                        />
                        <FieldError>{itemErr('repoUrl')}</FieldError>
                      </Field>
                    </div>
                  </FieldGroup>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </FieldSet>
    </FieldGroup>
  )
}

const skillIconOptions = [
  { value: 'auto', label: 'Auto (from title)' },
  ...skillIconKeys.map((value) => ({ value, label: skillIconLabels[value] })),
]

function SkillsSectionFields({
  value,
  issues,
  onChange,
}: {
  value: SkillsDraft
  issues: ValidationIssue[]
  onChange: (next: SkillsDraft) => void
}) {
  const err = (path: string) => getFieldError(issues, 'skills', path)

  function updateGroup(index: number, patch: Partial<SkillGroupDraft>) {
    const groups = value.groups.map((group, idx) => (idx === index ? { ...group, ...patch } : group))
    onChange({ ...value, groups })
  }

  function addGroup() {
    if (value.groups.length >= 12) return
    onChange({
      ...value,
      groups: [...value.groups, { title: '', description: '', skillsText: '' }],
    })
  }

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(err('heading')) || undefined}>
        <FieldLabel htmlFor="skills-heading">Skills heading</FieldLabel>
        <Input
          id="skills-heading"
          value={value.heading}
          aria-invalid={Boolean(err('heading')) || undefined}
          onChange={(event) => onChange({ ...value, heading: event.currentTarget.value })}
        />
        <FieldError>{err('heading')}</FieldError>
      </Field>

      <Field data-invalid={Boolean(err('intro')) || undefined}>
        <FieldLabel htmlFor="skills-intro">Skills intro</FieldLabel>
        <Textarea
          id="skills-intro"
          rows={2}
          value={value.intro}
          aria-invalid={Boolean(err('intro')) || undefined}
          onChange={(event) => onChange({ ...value, intro: event.currentTarget.value })}
        />
        <FieldError>{err('intro')}</FieldError>
      </Field>

      <Separator />

      <FieldSet>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>Skill groups ({value.groups.length})</FieldLegend>
          <Button type="button" variant="outline" size="sm" disabled={value.groups.length >= 12} onClick={addGroup}>
            <PlusIcon data-icon="inline-start" />
            Add group
          </Button>
        </div>
        <FieldError>{err('groups')}</FieldError>

        <div className="flex flex-col gap-4">
          {value.groups.map((group, index) => {
            const groupErr = (field: string) => err(`groups.${index}.${field}`)
            const skillsError =
              groupErr('skills') ??
              issues.find((issue) => issue.path.startsWith(`groups.${index}.skills.`) || issue.path.startsWith(`sections.skills.groups.${index}.skills.`))?.message

            return (
              <Card key={index} size="sm">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>{group.title.trim() || `Skill group ${index + 1}`}</CardTitle>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move skill group ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => onChange({ ...value, groups: moveItem(value.groups, index, -1) })}
                      >
                        <ArrowUpIcon />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move skill group ${index + 1} down`}
                        disabled={index === value.groups.length - 1}
                        onClick={() => onChange({ ...value, groups: moveItem(value.groups, index, 1) })}
                      >
                        <ArrowDownIcon />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove skill group ${index + 1}`}
                        disabled={value.groups.length <= 1}
                        onClick={() => onChange({ ...value, groups: value.groups.filter((_, idx) => idx !== index) })}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <FieldGroup>
                    <div className="grid gap-4 md:grid-cols-3">
                      <Field className="md:col-span-2" data-invalid={Boolean(groupErr('title')) || undefined}>
                        <FieldLabel htmlFor={`skill-group-${index}-title`}>Group title</FieldLabel>
                        <Input
                          id={`skill-group-${index}-title`}
                          value={group.title}
                          aria-invalid={Boolean(groupErr('title')) || undefined}
                          onChange={(event) => updateGroup(index, { title: event.currentTarget.value })}
                        />
                        <FieldError>{groupErr('title')}</FieldError>
                      </Field>

                      <Field data-invalid={Boolean(groupErr('icon')) || undefined}>
                        <FieldLabel htmlFor={`skill-group-${index}-icon`}>Icon</FieldLabel>
                        <Select
                          items={skillIconOptions}
                          value={group.icon ?? 'auto'}
                          onValueChange={(nextValue) =>
                            updateGroup(index, {
                              icon:
                                nextValue && nextValue !== 'auto' && (skillIconKeys as readonly string[]).includes(nextValue)
                                  ? (nextValue as SkillIconKey)
                                  : undefined,
                            })
                          }
                        >
                          <SelectTrigger
                            id={`skill-group-${index}-icon`}
                            className="w-full"
                            aria-invalid={Boolean(groupErr('icon')) || undefined}
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent align="start" alignItemWithTrigger={false}>
                            <SelectGroup>
                              {skillIconOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <FieldError>{groupErr('icon')}</FieldError>
                      </Field>
                    </div>

                    <Field data-invalid={Boolean(groupErr('description')) || undefined}>
                      <FieldLabel htmlFor={`skill-group-${index}-description`}>Description</FieldLabel>
                      <Textarea
                        id={`skill-group-${index}-description`}
                        rows={2}
                        value={group.description}
                        aria-invalid={Boolean(groupErr('description')) || undefined}
                        onChange={(event) => updateGroup(index, { description: event.currentTarget.value })}
                      />
                      <FieldError>{groupErr('description')}</FieldError>
                    </Field>

                    <Field data-invalid={Boolean(skillsError) || undefined}>
                      <FieldLabel htmlFor={`skill-group-${index}-skills`}>Skills</FieldLabel>
                      <Input
                        id={`skill-group-${index}-skills`}
                        value={group.skillsText}
                        placeholder="TypeScript, Node.js, PostgreSQL"
                        aria-invalid={Boolean(skillsError) || undefined}
                        onChange={(event) => updateGroup(index, { skillsText: event.currentTarget.value })}
                      />
                      <FieldDescription>Separate skills with commas.</FieldDescription>
                      <FieldError>{skillsError}</FieldError>
                    </Field>
                  </FieldGroup>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </FieldSet>
    </FieldGroup>
  )
}

function ContactSectionFields({
  value,
  issues,
  onChange,
}: {
  value: ContactSection
  issues: ValidationIssue[]
  onChange: (next: ContactSection) => void
}) {
  const err = (path: string) => getFieldError(issues, 'contact', path)

  function updateLink(index: number, patch: Partial<ContactSection['socialLinks'][number]>) {
    const socialLinks = value.socialLinks.map((link, idx) => (idx === index ? { ...link, ...patch } : link))
    onChange({ ...value, socialLinks })
  }

  function addLink() {
    if (value.socialLinks.length >= 8) return
    onChange({ ...value, socialLinks: [...value.socialLinks, { label: '', url: '' }] })
  }

  return (
    <FieldGroup>
      <Field data-invalid={Boolean(err('heading')) || undefined}>
        <FieldLabel htmlFor="contact-heading">Contact heading</FieldLabel>
        <Input
          id="contact-heading"
          value={value.heading}
          aria-invalid={Boolean(err('heading')) || undefined}
          onChange={(event) => onChange({ ...value, heading: event.currentTarget.value })}
        />
        <FieldError>{err('heading')}</FieldError>
      </Field>

      <Field data-invalid={Boolean(err('intro')) || undefined}>
        <FieldLabel htmlFor="contact-intro">Contact intro</FieldLabel>
        <Textarea
          id="contact-intro"
          rows={3}
          value={value.intro}
          aria-invalid={Boolean(err('intro')) || undefined}
          onChange={(event) => onChange({ ...value, intro: event.currentTarget.value })}
        />
        <FieldError>{err('intro')}</FieldError>
      </Field>

      <div className="grid gap-4 md:grid-cols-2">
        <Field data-invalid={Boolean(err('email')) || undefined}>
          <FieldLabel htmlFor="contact-email">Public contact email</FieldLabel>
          <Input
            id="contact-email"
            type="email"
            value={value.email}
            placeholder="you@example.com"
            aria-invalid={Boolean(err('email')) || undefined}
            onChange={(event) => onChange({ ...value, email: event.currentTarget.value })}
          />
          <FieldDescription>Optional. Displayed beside the contact form.</FieldDescription>
          <FieldError>{err('email')}</FieldError>
        </Field>

        <Field data-invalid={Boolean(err('phone')) || undefined}>
          <FieldLabel htmlFor="contact-phone">Public phone number</FieldLabel>
          <Input
            id="contact-phone"
            type="tel"
            maxLength={40}
            value={value.phone ?? ''}
            placeholder="+1 555 0100"
            aria-invalid={Boolean(err('phone')) || undefined}
            aria-describedby={err('phone') ? 'contact-phone-description contact-phone-error' : 'contact-phone-description'}
            onChange={(event) => {
              const nextPhone = event.currentTarget.value
              onChange({ ...value, phone: nextPhone || undefined })
            }}
          />
          <FieldDescription id="contact-phone-description">Optional. Displayed beside the contact form.</FieldDescription>
          <FieldError id="contact-phone-error">{err('phone')}</FieldError>
        </Field>
      </div>

      <Field data-invalid={Boolean(err('submitLabel')) || undefined}>
        <FieldLabel htmlFor="contact-submit-label">Submit button label</FieldLabel>
        <Input
          id="contact-submit-label"
          value={value.submitLabel}
          aria-invalid={Boolean(err('submitLabel')) || undefined}
          onChange={(event) => onChange({ ...value, submitLabel: event.currentTarget.value })}
        />
        <FieldError>{err('submitLabel')}</FieldError>
      </Field>

      <Separator />

      <FieldSet>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <FieldLegend>Social links ({value.socialLinks.length})</FieldLegend>
          <Button type="button" variant="outline" size="sm" disabled={value.socialLinks.length >= 8} onClick={addLink}>
            <PlusIcon data-icon="inline-start" />
            Add link
          </Button>
        </div>
        <FieldError>{err('socialLinks')}</FieldError>

        {value.socialLinks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No social links added.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {value.socialLinks.map((link, index) => {
              const linkErr = (field: string) => err(`socialLinks.${index}.${field}`)
              return (
                <Card key={index} size="sm">
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{link.label.trim() || `Social link ${index + 1}`}</span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Move social link ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() => onChange({ ...value, socialLinks: moveItem(value.socialLinks, index, -1) })}
                        >
                          <ArrowUpIcon />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Move social link ${index + 1} down`}
                          disabled={index === value.socialLinks.length - 1}
                          onClick={() => onChange({ ...value, socialLinks: moveItem(value.socialLinks, index, 1) })}
                        >
                          <ArrowDownIcon />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Remove social link ${index + 1}`}
                          onClick={() => onChange({ ...value, socialLinks: value.socialLinks.filter((_, idx) => idx !== index) })}
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <Field data-invalid={Boolean(linkErr('label')) || undefined}>
                        <FieldLabel htmlFor={`social-link-${index}-label`}>Label</FieldLabel>
                        <Input
                          id={`social-link-${index}-label`}
                          value={link.label}
                          placeholder="GitHub"
                          aria-invalid={Boolean(linkErr('label')) || undefined}
                          onChange={(event) => updateLink(index, { label: event.currentTarget.value })}
                        />
                        <FieldError>{linkErr('label')}</FieldError>
                      </Field>
                      <Field data-invalid={Boolean(linkErr('url')) || undefined}>
                        <FieldLabel htmlFor={`social-link-${index}-url`}>URL</FieldLabel>
                        <Input
                          id={`social-link-${index}-url`}
                          value={link.url}
                          placeholder="https://github.com/..."
                          aria-invalid={Boolean(linkErr('url')) || undefined}
                          onChange={(event) => updateLink(index, { url: event.currentTarget.value })}
                        />
                        <FieldError>{linkErr('url')}</FieldError>
                      </Field>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </FieldSet>
    </FieldGroup>
  )
}
