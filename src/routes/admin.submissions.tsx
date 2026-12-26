import { createFileRoute, Link, useLocation, useRouter, useRouterState } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { InboxIcon, RefreshCwIcon, XIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { toast } from '@/components/ui/toast'
import { requireDashboardOwner } from '../server/auth.server'
import { readInbox } from '../server/inbox.server'
import { pageSizes, parseInboxSearch, submissionStatuses, type InboxSearch, type Submission } from '../submissions'

const dateTime = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })
const desktopQuery = '(min-width: 64rem)'
const searchDebounceMs = 300
const statusOptions = [{ value: 'all', label: 'All statuses' }, ...Object.entries(submissionStatuses).map(([value, label]) => ({ value, label }))]
const sortOptions = [
  { value: 'received', label: 'Received time' },
  { value: 'name', label: 'Name' },
  { value: 'email', label: 'Email' },
]
const directionOptions = [
  { value: 'desc', label: 'Descending' },
  { value: 'asc', label: 'Ascending' },
]
const pageSizeOptions = pageSizes.map((size) => ({ value: String(size), label: String(size) }))

const loadInbox = createServerFn({ method: 'GET' })
  .validator(parseInboxSearch)
  .handler(async ({ data }) => {
    await requireDashboardOwner()
    return readInbox(data)
  })

type InboxPage = Awaited<ReturnType<typeof loadInbox>>

type InboxRefresh = {
  viewId: string
  page?: InboxPage
  firstPage?: InboxPage
  revision: number
  status: 'pending' | 'success' | 'error'
}

export const Route = createFileRoute('/admin/submissions')({
  validateSearch: parseInboxSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps }) => loadInbox({ data: deps }),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  component: DashboardSubmissions,
})

function subscribeToSmallScreen(callback: () => void) {
  const query = window.matchMedia(desktopQuery)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

function isSmallScreen() {
  return !window.matchMedia(desktopQuery).matches
}

function DashboardSubmissions() {
  const loadedPage = Route.useLoaderData()
  // The match ID includes the loader's search and pagination parameters.
  const { viewId, loadedAt } = Route.useMatch({
    select: (match) => ({ viewId: match.id, loadedAt: match.updatedAt }),
    structuralSharing: true,
  })
  const filters = Route.useSearch()
  const fetchPage = useServerFn(loadInbox)
  const navigate = Route.useNavigate()
  const router = useRouter()
  const changingView = useRouterState({
    select: ({ location, resolvedLocation }) => Boolean(resolvedLocation && (
      location.pathname !== resolvedLocation.pathname || location.searchStr !== resolvedLocation.searchStr
    )),
  })
  const urlSearch = useLocation({ select: (location) => parseInboxSearch(location.search).search ?? '' })
  const smallScreen = useSyncExternalStore(subscribeToSmallScreen, isSmallScreen, () => false)
  const [searchDraft, setSearchDraft] = useState(urlSearch)
  const searchInput = useRef<HTMLInputElement>(null)
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pendingRefresh = useRef<AbortController | null>(null)
  const [refreshState, setRefreshState] = useState<InboxRefresh>()
  const currentRefresh = refreshState?.viewId === viewId ? refreshState : undefined
  const data = currentRefresh?.page ?? loadedPage
  const refreshing = currentRefresh?.status === 'pending'
  const resultVersion = currentRefresh?.page ? `refresh:${currentRefresh.revision}` : `loader:${loadedAt}`

  useEffect(() => {
    setRefreshState((state) => state?.viewId === viewId ? state : undefined)
    return () => pendingRefresh.current?.abort()
  }, [viewId])

  useEffect(() => router.subscribe('onBeforeNavigate', ({ fromLocation, toLocation, pathChanged }) => {
    if (!pathChanged && fromLocation?.searchStr === toLocation.searchStr) return
    if (!pendingRefresh.current) return
    pendingRefresh.current.abort()
    pendingRefresh.current = null
    setRefreshState((state) => {
      if (state?.status !== 'pending') return state
      return state.page ? { ...state, status: 'success' } : undefined
    })
  }), [router])

  useEffect(() => {
    clearTimeout(searchTimer.current)
    setSearchDraft((draft) => draft.trim() === urlSearch ? draft : urlSearch)
    return () => clearTimeout(searchTimer.current)
  }, [urlSearch])

  async function refresh() {
    if (changingView || (pendingRefresh.current && !pendingRefresh.current.signal.aborted)) return
    const controller = new AbortController()
    pendingRefresh.current = controller
    const { signal } = controller
    const previous = { ...currentRefresh, viewId, revision: currentRefresh?.revision ?? 0 }
    setRefreshState({ ...previous, status: 'pending' })

    try {
      const [page, firstPage] = await Promise.all([
        fetchPage({ data: filters, signal }),
        // The mobile list always starts at page one, even on a desktop page URL.
        smallScreen && (filters.page ?? 1) > 1
          ? fetchPage({ data: { ...filters, page: 1 }, signal })
          : undefined,
      ])
      if (!signal.aborted) {
        toast.close('submissions-refresh-error')
        setRefreshState({ viewId, page, firstPage, revision: previous.revision + 1, status: 'success' })
      }
    } catch {
      if (!signal.aborted) {
        controller.abort()
        setRefreshState({ ...previous, status: 'error' })
        toast.add({
          id: 'submissions-refresh-error',
          title: 'Could not refresh submissions.',
          description: 'Showing the previous results.',
          type: 'error',
          actionProps: {
            children: 'Retry',
            onClick: () => {
              toast.close('submissions-refresh-error')
              void refresh()
            },
          },
        })
      }
    } finally {
      if (pendingRefresh.current === controller) pendingRefresh.current = null
    }
  }

  function updateSearch(text: string, immediate = false) {
    setSearchDraft(text)
    clearTimeout(searchTimer.current)

    function commitSearch() {
      const search = text.trim() || undefined
      void navigate({
        replace: !immediate,
        search: (previous) => previous.search === search ? previous : { ...previous, search, page: undefined },
      })
    }

    if (immediate) commitSearch()
    else searchTimer.current = setTimeout(commitSearch, searchDebounceMs)
  }

  function updateFilter(field: 'status' | 'sort' | 'direction' | 'perPage', value: string | null) {
    if (value === null) return
    void navigate({
      search: (previous) => parseInboxSearch({
        ...previous,
        [field]: field === 'perPage' ? Number(value) : value,
        page: undefined,
      }),
    })
  }

  function clearFilters() {
    setSearchDraft('')
    clearTimeout(searchTimer.current)
    void navigate({ search: (previous) => ({ ...parseInboxSearch({}), perPage: previous.perPage }) })
  }

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">Submissions</h2>
        <Button variant="outline" type="button" aria-label="Refresh submissions" disabled={refreshing || changingView} onClick={refresh}>
          <RefreshCwIcon data-icon="inline-start" className={refreshing ? 'animate-spin motion-reduce:animate-none' : undefined} />
          Refresh
        </Button>
      </header>
      <div className="grid items-end gap-3 sm:grid-cols-2 xl:flex">
        <Field className="gap-1.5 sm:col-span-2 xl:min-w-48 xl:flex-1">
          <FieldLabel htmlFor="submission-search">Search submissions</FieldLabel>
          <InputGroup>
            <InputGroupInput
              ref={searchInput}
              id="submission-search"
              type="search"
              className="[&::-webkit-search-cancel-button]:appearance-none"
              maxLength={100}
              value={searchDraft}
              onChange={(event) => updateSearch(event.currentTarget.value)}
            />
            {searchDraft && (
              <InputGroupAddon align="inline-end" className="py-0">
                <InputGroupButton aria-label="Clear search" size="icon-xs" onClick={() => {
                  updateSearch('', true)
                  searchInput.current?.focus()
                }}>
                  <XIcon />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </Field>
        <Field className="gap-1.5 xl:w-36">
          <FieldLabel htmlFor="submission-status">Status</FieldLabel>
          <InboxSelect id="submission-status" options={statusOptions} value={filters.status ?? 'all'} onValueChange={(value) => updateFilter('status', value)} />
        </Field>
        <Field className="gap-1.5 xl:w-36">
          <FieldLabel htmlFor="submission-sort">Sort by</FieldLabel>
          <InboxSelect id="submission-sort" options={sortOptions} value={filters.sort ?? 'received'} onValueChange={(value) => updateFilter('sort', value)} />
        </Field>
        <Field className="gap-1.5 xl:w-36">
          <FieldLabel htmlFor="submission-direction">Direction</FieldLabel>
          <InboxSelect id="submission-direction" options={directionOptions} value={filters.direction ?? 'desc'} onValueChange={(value) => updateFilter('direction', value)} />
        </Field>
        <Button variant="outline" type="button" onClick={clearFilters}>
          Clear filters
        </Button>
      </div>

      {smallScreen && (
        <MobileSubmissions
          key={`${viewId}:${resultVersion}`}
          filters={filters}
          initialPage={data.page === 1 ? data : currentRefresh?.firstPage}
        />
      )}

      <div className="hidden flex-col gap-4 lg:flex" aria-busy={refreshing}>
        {data.submissions.length ? <SubmissionsTable submissions={data.submissions} /> : <EmptyInbox filtered={Boolean(filters.search || filters.status)} />}
        <nav aria-label="Submissions pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <FieldLabel htmlFor="submission-page-size">Rows per page</FieldLabel>
              <InboxSelect id="submission-page-size" className="w-auto" options={pageSizeOptions} value={String(data.perPage)} onValueChange={(value) => updateFilter('perPage', value)} />
            </div>
            <span className="text-muted-foreground">
              {data.total ? `${(data.page - 1) * data.perPage + 1}–${Math.min(data.page * data.perPage, data.total)} of ` : ''}
              {data.total} {data.total === 1 ? 'submission' : 'submissions'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span>Page {data.page} of {data.pageCount}</span>
            <PageLink disabled={data.page === 1} search={{ ...filters, page: data.page - 1 }}>Previous</PageLink>
            <PageLink disabled={data.page === data.pageCount} search={{ ...filters, page: data.page + 1 }}>Next</PageLink>
          </div>
        </nav>
      </div>
    </section>
  )
}

function InboxSelect({ id, options, value, onValueChange, className = 'w-full' }: {
  id: string
  options: { value: string; label: string }[]
  value: string
  onValueChange: (value: string | null) => void
  className?: string
}) {
  return (
    <Select items={options} value={value} onValueChange={onValueChange}>
      <SelectTrigger id={id} className={className}><SelectValue /></SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        <SelectGroup>
          {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function PageLink({ children, disabled, search }: { children: string; disabled: boolean; search: InboxSearch }) {
  return disabled
    ? <Button variant="outline" disabled>{children}</Button>
    : <Link to="/admin/submissions" search={search} className={buttonVariants({ variant: 'outline' })}>{children}</Link>
}

function EmptyInbox({ filtered }: { filtered: boolean }) {
  return (
    <Empty className="border bg-background">
      <EmptyHeader>
        <EmptyMedia variant="icon"><InboxIcon /></EmptyMedia>
        <EmptyDescription>{filtered ? 'No submissions match these filters.' : 'No contact submissions yet.'}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function MobileSubmissions({ filters, initialPage }: { filters: InboxSearch; initialPage?: InboxPage }) {
  const fetchPage = useServerFn(loadInbox)
  const [submissions, setSubmissions] = useState(initialPage?.submissions ?? [])
  const [nextPage, setNextPage] = useState(initialPage ? 2 : 1)
  const [pageCount, setPageCount] = useState(initialPage?.pageCount ?? 1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const sentinel = useRef<HTMLButtonElement>(null)
  const pending = useRef<AbortController | null>(null)

  useEffect(() => () => pending.current?.abort(), [])

  const loadMore = useCallback(async () => {
    if (pending.current || nextPage > pageCount) return
    const controller = new AbortController()
    pending.current = controller
    setLoading(true)
    setError(false)
    try {
      const data = await fetchPage({ data: { ...filters, page: nextPage }, signal: controller.signal })
      if (controller.signal.aborted) return
      setSubmissions((previous) => {
        const ids = new Set(previous.map((submission) => submission.id))
        return [...previous, ...data.submissions.filter((submission) => !ids.has(submission.id))]
      })
      toast.close('submissions-load-more-error')
      setNextPage(data.page + 1)
      setPageCount(data.pageCount)
    } catch {
      if (!controller.signal.aborted) {
        setError(true)
        toast.add({
          id: 'submissions-load-more-error',
          title: 'Could not load submissions. Try again.',
          type: 'error',
        })
      }
    } finally {
      if (pending.current === controller) pending.current = null
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [fetchPage, filters, nextPage, pageCount])

  useEffect(() => {
    if (loading || error || !sentinel.current || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) void loadMore()
    }, { rootMargin: '240px' })
    observer.observe(sentinel.current)
    return () => observer.disconnect()
  }, [error, loading, loadMore])

  return (
    <div className="flex flex-col gap-4 lg:hidden" aria-busy={loading}>
      {submissions.length > 0 && <SubmissionCards submissions={submissions} />}
      {nextPage > pageCount && submissions.length === 0 && <EmptyInbox filtered={Boolean(filters.search || filters.status)} />}
      {nextPage <= pageCount && (
        <Button ref={sentinel} type="button" variant="outline" disabled={loading} onClick={loadMore}>
          {loading ? 'Loading submissions…' : error ? 'Try again' : 'Load more submissions'}
        </Button>
      )}
    </div>
  )
}

const column = createColumnHelper<Submission>()
const columns = [
  column.accessor('name', { header: 'Name' }),
  column.accessor('email', { header: 'Email' }),
  column.accessor('message', { header: 'Message' }),
  column.accessor('status', {
    header: 'Status',
    cell: ({ getValue }) => submissionStatuses[getValue()],
  }),
  column.accessor('submittedAt', {
    header: 'Received (UTC)',
    cell: ({ getValue }) => <SubmissionTime value={getValue()} />,
  }),
]

function SubmissionTime({ value }: { value: string }) {
  return <time dateTime={value}>{dateTime.format(new Date(value))} UTC</time>
}

function SubmissionsTable({ submissions }: { submissions: Submission[] }) {
  const table = useReactTable({
    data: submissions,
    columns,
    getRowId: (submission) => submission.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  })

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table aria-label="Contact submissions" className="table-fixed">
        <colgroup>
          <col className="w-[17%]" />
          <col className="w-[21%]" />
          <col />
          <col className="w-24" />
          <col className="w-40" />
        </colgroup>
        <TableHeader className="bg-muted/40">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id}>
              {group.headers.map((header) => (
                <TableHead key={header.id} scope="col" className="px-4">
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow key={row.id}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className="px-4 py-3 align-top wrap-anywhere whitespace-pre-wrap">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function SubmissionCards({ submissions }: { submissions: Submission[] }) {
  return (
    <ul role="list" aria-label="Contact submissions" className="flex flex-col gap-3 lg:hidden">
      {submissions.map(({ id, name, email, message, status, submittedAt }) => (
        <li key={id} className="min-w-0">
          <Card>
            <CardHeader className="wrap-anywhere">
              <h3 className="font-medium">{name}</h3>
              <p className="text-muted-foreground">{email}</p>
              <div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                <span>{submissionStatuses[status]}</span>
                <SubmissionTime value={submittedAt} />
              </div>
            </CardHeader>
            <CardContent className="wrap-anywhere whitespace-pre-wrap">{message}</CardContent>
          </Card>
        </li>
      ))}
    </ul>
  )
}
