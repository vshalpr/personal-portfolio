import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { appendResponseHeader, getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server'
import { useState } from 'react'
import { getAuth, getDashboardSession } from '../server/auth.server'

const requireOwner = createServerFn().handler(async () => {
  setResponseHeader('Cache-Control', 'private, no-store')
  const { response: session, headers } = await getDashboardSession(getRequestHeaders())
  for (const cookie of headers.getSetCookie()) {
    appendResponseHeader('Set-Cookie', cookie)
  }
  const user = session?.user
  const role = user && 'role' in user ? user.role : undefined
  if (!user || typeof role !== 'string' || !getAuth().isSuperAdmin({ userId: user.id, role })) {
    throw redirect({ to: '/admin/login' })
  }
})

export const Route = createFileRoute('/admin')({
  beforeLoad: () => requireOwner(),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  preload: false,
  component: Dashboard,
})

function Dashboard() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signOut() {
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/auth/sign-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) throw new Error('Sign-out failed')
      window.location.replace('/admin/login')
    } catch {
      setError('Could not sign out. Try again.')
      setPending(false)
    }
  }

  return (
    <main>
      <h1>Dashboard</h1>
      <button type="button" disabled={pending} onClick={signOut}>Sign out</button>
      {error && <p role="alert">{error}</p>}
    </main>
  )
}
