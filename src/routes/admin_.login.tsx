import { createFileRoute } from '@tanstack/react-router'
import { useState, type SubmitEvent } from 'react'

export const Route = createFileRoute('/admin_/login')({
  component: Login,
})

function Login() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  async function signIn(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    setError('')

    const fields = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fields.get('email'),
          password: fields.get('password'),
        }),
      })
      if (!response.ok) throw new Error('Sign-in failed')
      window.location.replace('/admin')
    } catch {
      setError('Could not sign in. Check your email and password and try again.')
      setPending(false)
    }
  }

  return (
    <main>
      <h1>Owner sign-in</h1>
      <form method="post" onSubmit={signIn}>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" disabled={pending}>Sign in</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </main>
  )
}
