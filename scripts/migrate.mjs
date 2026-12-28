import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { and, eq, or, sql } from 'drizzle-orm'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { formDefinitionSchema, forms, FormsRepository } from '@vshalpr/forms'
import { SeoRepository } from '@vshalpr/seo'
import pg from 'pg'
import { contactForm } from '../src/contact-form.ts'

const require = createRequire(import.meta.url)
const streams = [
  ['auth', '__drizzle_migrations'],
  ['permissions', '__drizzle_migrations_permissions'],
  ['media', '__drizzle_migrations_media'],
  ['static-pages', '__drizzle_migrations_static_pages'],
  ['forms', '__drizzle_migrations_forms'],
  ['seo', '__drizzle_migrations_seo'],
].map(([name, migrationsTable]) => {
  const entry = require.resolve(`@vshalpr/${name}`)
  const migrationsFolder = resolve(dirname(entry), '../src/migrations')
  return { name, migrationsTable, migrationsFolder, count: readMigrationFiles({ migrationsFolder }).length }
})

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error('Set DATABASE_URL to a direct PostgreSQL connection string.')
}

const emailTo = process.env.CONTACT_EMAIL_TO?.trim()
const notification = {
  enabled: Boolean(emailTo),
  recipients: emailTo ? [emailTo] : [],
}
if (!formDefinitionSchema.shape.notification.safeParse(notification).success) {
  throw new Error('Set CONTACT_EMAIL_TO to a single owner email address.')
}

const client = new pg.Client({ connectionString, connectionTimeoutMillis: 10_000 })
let activeStream = 'connection'
try {
  await client.connect()
  // Use ReLicore's lock and a single session so concurrent runners serialize.
  await client.query('select pg_advisory_lock(742591, 1)')
  const db = drizzle(client)
  for (const { name, migrationsTable, migrationsFolder, count } of streams) {
    activeStream = name
    await migrate(db, { migrationsSchema: 'drizzle', migrationsTable, migrationsFolder })
    console.log(`${name}: checked ${count} packaged migration(s)`)
  }
  activeStream = 'contact form setup'
  const repository = new FormsRepository(db)
  if (!(await repository.getFormByKey(contactForm.key))) {
    await repository.createForm({ ...contactForm, notification })
  } else {
    // Bump the form revision when its recipient changes so in-flight submissions
    // cannot commit a notification built from the previous settings.
    await db.update(forms).set({
      notificationEnabled: notification.enabled,
      notificationRecipients: notification.recipients,
      revision: sql`${forms.revision} + 1`,
      updatedAt: new Date(),
    }).where(and(
      eq(forms.key, contactForm.key),
      or(
        sql`${forms.notificationEnabled} is distinct from ${notification.enabled}`,
        sql`${forms.notificationRecipients} is distinct from ${JSON.stringify(notification.recipients)}::jsonb`,
      ),
    ))
  }
  console.log('contact: checked form definition')
  activeStream = 'SEO settings setup'
  await new SeoRepository(db).seedSettings({ defaultTitle: 'Portfolio' })
  console.log('seo: checked default settings')
} catch (error) {
  console.error(`Migration failed during ${activeStream}${error.code ? ` (code ${error.code})` : ''}.`)
  process.exitCode = 1
} finally {
  // Closing the session also releases its advisory lock.
  await client.end()
}
