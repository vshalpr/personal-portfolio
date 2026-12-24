import { sql } from '@vshalpr/database'
import { forms, formSubmissions } from '@vshalpr/forms'
import { contactForm } from '../contact-form'
import type { InboxSearch, Submission } from '../submissions'
import { getDatabase } from './auth.server'

export async function readInbox(filters: InboxSearch) {
  const perPage = filters.perPage ?? 20
  const name = sql`coalesce(${formSubmissions.values} ->> 'name', '')`
  const email = sql`coalesce(${formSubmissions.values} ->> 'email', '')`
  const message = sql`coalesce(${formSubmissions.values} ->> 'message', '')`
  const sort = filters.sort === 'name' ? sql`lower(${name})`
    : filters.sort === 'email' ? sql`lower(${email})` : sql`${formSubmissions.submittedAt}`
  const direction = filters.direction === 'asc' ? sql`asc` : sql`desc`
  const source = sql`
    from ${formSubmissions}
    join ${forms} on ${forms.id} = ${formSubmissions.formId}
    where ${forms.key} = ${contactForm.key}
  `
  const status = filters.status ? sql`and ${formSubmissions.status} = ${filters.status}` : sql``
  const search = filters.search
    ? sql`and (strpos(lower(${name}), lower(${filters.search})) > 0
      or strpos(lower(${email}), lower(${filters.search})) > 0
      or strpos(lower(${message}), lower(${filters.search})) > 0)`
    : sql``

  return getDatabase().transaction(async (tx) => {
    const count = await tx.execute<{ total: string }>(sql`select count(*) as total ${source} ${status} ${search}`)
    const total = Number(count.rows[0]?.total ?? 0)
    const pageCount = Math.max(1, Math.ceil(total / perPage))
    const page = Math.min(filters.page ?? 1, pageCount)
    const result = await tx.execute<Submission>(sql`
      select ${formSubmissions.id} as id, ${name} as name, ${email} as email,
        ${message} as message, ${formSubmissions.status} as status,
        to_char(${formSubmissions.submittedAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as "submittedAt"
      ${source} ${status} ${search}
      order by ${sort} ${direction}, ${formSubmissions.id} ${direction}
      limit ${perPage} offset ${(page - 1) * perPage}
    `)
    return {
      submissions: result.rows,
      page,
      perPage,
      pageCount,
      total,
    }
  }, { isolationLevel: 'repeatable read', accessMode: 'read only' })
}
