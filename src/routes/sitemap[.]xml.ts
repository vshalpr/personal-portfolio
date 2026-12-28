import { createFileRoute } from '@tanstack/react-router'
import { renderPortfolioSitemap } from '../server/home-metadata.server'

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: async () => {
        const sitemap = await renderPortfolioSitemap()
        if (sitemap === null) {
          return new Response('Sitemap origin is not configured.', {
            status: 503,
            headers: { 'Cache-Control': 'no-store' },
          })
        }

        return new Response(sitemap, {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=0, must-revalidate',
          },
        })
      },
    },
  },
})
