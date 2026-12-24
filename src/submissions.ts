import type { SubmissionStatus } from '@vshalpr/forms'

export const submissionStatuses = {
  new: 'New',
  read: 'Read',
  in_progress: 'In progress',
  resolved: 'Resolved',
  spam: 'Spam',
} satisfies Record<SubmissionStatus, string>

export const pageSizes = [10, 20, 50, 100] as const

export function parseInboxSearch(input: unknown) {
  const value = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const page = value.page
  const perPage = pageSizes.find((size) => size === value.perPage)
  const status = value.status
  return {
    search: typeof value.search === 'string' ? value.search.trim().slice(0, 100) || undefined : undefined,
    status: typeof status === 'string' && Object.hasOwn(submissionStatuses, status) ? status as SubmissionStatus : undefined,
    sort: value.sort === 'name' || value.sort === 'email' ? value.sort : undefined,
    direction: value.direction === 'asc' || value.direction === 'desc' ? value.direction : undefined,
    page: typeof page === 'number' && Number.isSafeInteger(page) && page > 0 ? page : undefined,
    perPage,
  }
}

export type InboxSearch = ReturnType<typeof parseInboxSearch>

export type Submission = {
  id: string
  name: string
  email: string
  message: string
  status: SubmissionStatus
  submittedAt: string
}
