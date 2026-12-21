import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { createAuth } from '@vshalpr/auth'
import { createDatabaseClient, closeDatabaseClient, sql } from '@vshalpr/database'

const { DATABASE_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET } = process.env
if (!DATABASE_URL || !BETTER_AUTH_URL || !BETTER_AUTH_SECRET) {
  throw new Error('Set DATABASE_URL, BETTER_AUTH_URL, and BETTER_AUTH_SECRET first.')
}
if (!process.stdin.isTTY || !process.stdout.isTTY) {
  throw new Error('Run this command in an interactive terminal.')
}

let hidden = false
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk)
    done()
  },
})
const terminal = createInterface({ input: process.stdin, output, terminal: true })
terminal.on('SIGINT', () => {
  terminal.close()
  process.stdout.write('\n')
  process.exit(130)
})

const name = (await terminal.question('Owner name: ')).trim()
const email = (await terminal.question('Owner email: ')).trim()
process.stdout.write('Owner password (hidden): ')
hidden = true
const password = await terminal.question('')
hidden = false
process.stdout.write('\n')
terminal.close()

if (!name || !email || password.length < 8 || password.length > 128) {
  throw new Error('Enter a name, an email address, and a password of 8–128 characters.')
}

const db = createDatabaseClient(DATABASE_URL)
try {
  const created = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(742591, 2)`)
    const existing = await tx.execute(sql`
      select role from users where role like '%super_admin%'
    `)
    // Match ReLicore's normalization of comma-separated roles.
    if (existing.rows.some(({ role }) => role.split(',').some((token) => token.trim() === 'super_admin'))) {
      return false
    }

    const auth = createAuth({
      db: tx,
      baseURL: BETTER_AUTH_URL,
      secret: BETTER_AUTH_SECRET,
      allowSignUp: false,
    })
    await auth.api.createUser({ body: { name, email, password, role: 'super_admin' } })
    return true
  })
  if (created) {
    console.log('Owner account created.')
  } else {
    console.error('An owner account already exists.')
    process.exitCode = 1
  }
} catch {
  console.error('Could not provision the owner. Check the database, auth configuration, and email address.')
  process.exitCode = 1
} finally {
  await closeDatabaseClient(db)
}
