import { httpServerHandler } from 'cloudflare:node'
import start from '@tanstack/react-start/server-entry'
import { createCMS } from '@vshalpr/core'

// This synthetic module exercises the published Core HTTP path without a database.
const cms = createCMS({
  port: 3456,
  modules: [{
    name: 'workers-smoke',
    routes: [],
    schema: {},
    permissions: [],
    sidebarItems: [],
    adminPages: [],
    async onInit({ app }) {
      app.get('/api/relicore-smoke', (_request, response) => {
        response.json({ ok: true, service: 'relicore-core' })
      })
    },
  }],
})

const relicore = httpServerHandler({ port: 3456 })

export default {
  async fetch(request, env, context) {
    if (new URL(request.url).pathname === '/api/relicore-smoke') {
      await cms
      return relicore.fetch(request, env, context)
    }
    return start.fetch(request)
  },
}
