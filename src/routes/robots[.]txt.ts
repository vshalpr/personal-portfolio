import { createFileRoute } from '@tanstack/react-router'
import { getCanonicalOrigin } from '../server/canonical-origin.server'

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const canonicalOrigin = getCanonicalOrigin()
        const isCanonical = canonicalOrigin !== null && new URL(request.url).origin === canonicalOrigin
        const rules = isCanonical
          ? [
              'User-agent: *',
              'Allow: /',
              'Disallow: /admin',
              'Disallow: /api',
              '',
              'Sitemap: ' + canonicalOrigin + '/sitemap.xml',
            ]
          : ['User-agent: *', 'Disallow: /']

        return new Response(rules.join('\n') + '\n', {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        })
      },
    },
  },
})
