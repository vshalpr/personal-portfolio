import {
  pageKeySchema,
  StaticPageConflictError,
  StaticPageNotFoundError,
  StaticPagesRepository,
  StaticPagesServiceImpl,
  StaticPageValidationError,
  type StaticPageDraft,
} from '@vshalpr/static-pages'
import {
  areHomeSectionsEqual,
  defaultHomeSections,
  extractHomeSections,
  homePage,
  homePageForDraftMutation,
  type HomeSectionKey,
  type HomeSections,
} from '../home-page.ts'
import { getDatabase } from './auth.server.ts'

export type HomeEditorState = {
  pageKey: string
  sections: HomeSections
  publishedSections: HomeSections | null
  draftRevision: number
  publishedRevision: number | null
  updatedAt: string | null
  publishedAt: string | null
  isPublished: boolean
  hasUnpublishedChanges: boolean
  canPublish: boolean
  canDiscard: boolean
}

export type ValidationIssue = {
  path: string
  message: string
}

export type HomeMutationResult =
  | { ok: true; state: HomeEditorState }
  | {
      ok: false
      code: 'VALIDATION' | 'CONFLICT'
      message: string
      issues?: ValidationIssue[]
      state?: HomeEditorState
    }

export type PublishedStaticPage = {
  pageKey: string
  content: { sections: Record<string, unknown> }
  revision: number | null
  publishedAt: string | null
}

let staticPagesRepository: StaticPagesRepository | undefined
let staticPagesService: StaticPagesServiceImpl | undefined

export function createHomeStaticPagesService(repository: StaticPagesRepository) {
  return new StaticPagesServiceImpl(repository, [homePage])
}

function getStaticPagesRepository() {
  staticPagesRepository ??= new StaticPagesRepository(getDatabase())
  return staticPagesRepository
}

function getStaticPagesService() {
  staticPagesService ??= createHomeStaticPagesService(getStaticPagesRepository())
  return staticPagesService
}

function getDraftMutationService(sectionKey?: HomeSectionKey) {
  return new StaticPagesServiceImpl(getStaticPagesRepository(), [homePageForDraftMutation(sectionKey)])
}

function toHomeEditorState(draft: StaticPageDraft): HomeEditorState {
  const sections = extractHomeSections(draft.content)
  const publishedSections = draft.publishedContent ? extractHomeSections(draft.publishedContent) : null
  const isPublished = publishedSections !== null
  // ReLicore increments draftRevision on discard while leaving publishedRevision unchanged,
  // so compare canonical section payloads rather than revision numbers.
  const hasUnpublishedChanges =
    publishedSections !== null && !areHomeSectionsEqual(sections, publishedSections)
  const canPublish = publishedSections === null || hasUnpublishedChanges
  const canDiscard =
    publishedSections !== null
      ? hasUnpublishedChanges
      : draft.draftRevision > 0 && !areHomeSectionsEqual(sections, defaultHomeSections)

  return {
    pageKey: draft.pageKey,
    sections,
    publishedSections,
    draftRevision: draft.draftRevision,
    publishedRevision: draft.publishedRevision,
    updatedAt: draft.updatedAt ? draft.updatedAt.toISOString() : null,
    publishedAt: draft.publishedAt ? draft.publishedAt.toISOString() : null,
    isPublished,
    hasUnpublishedChanges,
    canPublish,
    canDiscard,
  }
}

function extractValidationIssues(details: unknown): ValidationIssue[] {
  const rawIssues = Array.isArray(details)
    ? details
    : details && typeof details === 'object' && 'issues' in details && Array.isArray((details as { issues: unknown }).issues)
      ? (details as { issues: unknown[] }).issues
      : []

  return rawIssues
    .map((issue) => {
      if (!issue || typeof issue !== 'object') return null
      const record = issue as { path?: unknown; message?: unknown }
      if (typeof record.message !== 'string') return null
      const path = Array.isArray(record.path)
        ? record.path.map((segment) => String(segment)).join('.')
        : ''
      return { path, message: record.message }
    })
    .filter((issue): issue is ValidationIssue => issue !== null)
}

export async function readHomeEditorState(
  service: StaticPagesServiceImpl = getStaticPagesService(),
): Promise<HomeEditorState> {
  const draft = await service.getDraft(homePage.key)
  return toHomeEditorState(draft)
}

export async function saveHomeSection(
  input: {
    sectionKey: HomeSectionKey
    content: Record<string, unknown>
    expectedRevision: number
    userId: string
  },
  service: StaticPagesServiceImpl = getDraftMutationService(input.sectionKey),
): Promise<HomeMutationResult> {
  try {
    const saved = await service.saveSection({
      pageKey: homePage.key,
      sectionKey: input.sectionKey,
      content: input.content,
      expectedRevision: input.expectedRevision,
      userId: input.userId,
    })
    return { ok: true, state: toHomeEditorState(saved) }
  } catch (error) {
    if (error instanceof StaticPageValidationError) {
      const issues = extractValidationIssues(error.details)
      return {
        ok: false,
        code: 'VALIDATION',
        message: issues[0]?.message ?? 'Check the highlighted fields and try again.',
        issues,
      }
    }
    if (error instanceof StaticPageConflictError) {
      return {
        ok: false,
        code: 'CONFLICT',
        message: 'This draft was updated elsewhere. Load the latest draft before saving.',
        state: await readHomeEditorState(service),
      }
    }
    throw error
  }
}

export async function discardHomeChanges(
  input: {
    expectedRevision: number
    userId: string
  },
  service: StaticPagesServiceImpl = getDraftMutationService(),
): Promise<HomeMutationResult> {
  try {
    const saved = await service.discard({
      pageKey: homePage.key,
      expectedRevision: input.expectedRevision,
      userId: input.userId,
    })
    return { ok: true, state: toHomeEditorState(saved) }
  } catch (error) {
    if (error instanceof StaticPageConflictError) {
      return {
        ok: false,
        code: 'CONFLICT',
        message: 'This draft was updated elsewhere. Load the latest draft before discarding.',
        state: await readHomeEditorState(service),
      }
    }
    throw error
  }
}

export async function publishHomeChanges(
  input: {
    expectedRevision: number
    userId: string
  },
  service: StaticPagesServiceImpl = getStaticPagesService(),
  repository: StaticPagesRepository = getStaticPagesRepository(),
): Promise<HomeMutationResult> {
  try {
    let revisionToPublish = input.expectedRevision
    // ReLicore throws StaticPageNotFoundError when publishing before a draft row exists.
    // Materialize the default draft first so publishing from revision 0 works cleanly.
    if (revisionToPublish === 0 && !(await repository.getByKey(homePage.key))) {
      const seeded = await service.saveSection({
        pageKey: homePage.key,
        sectionKey: 'about',
        content: defaultHomeSections.about,
        expectedRevision: 0,
        userId: input.userId,
      })
      revisionToPublish = seeded.draftRevision
    }

    const result = await service.publish({
      pageKey: homePage.key,
      expectedRevision: revisionToPublish,
      userId: input.userId,
    })
    return { ok: true, state: toHomeEditorState(result.page) }
  } catch (error) {
    if (error instanceof StaticPageValidationError) {
      const issues = extractValidationIssues(error.details)
      return {
        ok: false,
        code: 'VALIDATION',
        message: issues[0]?.message ?? 'Fix invalid Home page fields before publishing.',
        issues,
      }
    }
    if (error instanceof StaticPageConflictError) {
      return {
        ok: false,
        code: 'CONFLICT',
        message: 'This draft was updated elsewhere. Load the latest draft before publishing.',
        state: await readHomeEditorState(service),
      }
    }
    throw error
  }
}

export async function readPublishedPage(
  pageKey: string,
  service: StaticPagesServiceImpl = getStaticPagesService(),
): Promise<PublishedStaticPage | null> {
  const parsedKey = pageKeySchema.safeParse(pageKey)
  if (!parsedKey.success) return null

  try {
    const page = await service.getPublished(parsedKey.data)
    if (!page || !page.publishedContent) return null

    const published = page.publishedContent as { sections?: Record<string, unknown> }
    return {
      pageKey: page.pageKey,
      content: { sections: published.sections ?? {} },
      revision: page.publishedRevision,
      publishedAt: page.publishedAt ? page.publishedAt.toISOString() : null,
    }
  } catch (error) {
    if (error instanceof StaticPageNotFoundError) return null
    throw error
  }
}
