import { createFileRoute } from '@tanstack/react-router'
import { readPublishedPage } from '../server/home-content.server'

const cacheHeaders = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
}

export const Route = createFileRoute('/api/static-pages/public/$pageKey')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const page = await readPublishedPage(params.pageKey)
        if (!page) {
          return Response.json(
            {
              error: {
                code: 'STATIC_PAGE_NOT_FOUND',
                message: 'Published static page not found',
              },
            },
            { status: 404, headers: cacheHeaders },
          )
        }

        return Response.json(
          { data: page },
          {
            status: 200,
            headers: {
              ...cacheHeaders,
              'Cache-Tag': `static-page:${page.pageKey}`,
            },
          },
        )
      },
    },
  },
})
