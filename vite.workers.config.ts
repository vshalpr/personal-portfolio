import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    cloudflare({
      config: (config) => ({
        ...config,
        worker: {
          ...config.worker,
          name: 'portfolio-relicore-smoke',
          entrypoint: './checks/workers/entry.mjs',
          compatibilityDate: '2026-12-16',
        },
      }),
      persistState: false,
      viteEnvironment: { name: 'ssr' },
    }),
    tailwindcss(),
    tanstackStart(),
    react(),
  ],
})
