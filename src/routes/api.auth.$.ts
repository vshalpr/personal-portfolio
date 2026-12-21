import { createFileRoute } from '@tanstack/react-router'
import { getRequestIP } from '@tanstack/react-start/server'
import { getAuth } from '../server/auth.server'

const publicAuthActions = new Set(['sign-in/email', 'sign-out'])

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      POST: ({ request, params }) => {
        if (!params._splat || !publicAuthActions.has(params._splat)) {
          return new Response(null, { status: 404 })
        }
        const headers = new Headers(request.headers)
        // Better Auth reads this header by default. Only pass it a runtime address.
        headers.delete('x-forwarded-for')
        const clientIP = getRequestIP()
        if (clientIP) headers.set('x-forwarded-for', clientIP)

        // Vite wraps the Node request. Cloning gives us a native Request.
        return getAuth().handler(new Request(request.clone(), { headers }))
      },
    },
  },
})
