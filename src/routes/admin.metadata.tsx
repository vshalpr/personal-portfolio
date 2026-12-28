import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/admin/metadata')({
  beforeLoad: () => {
    throw redirect({ to: '/admin/home', search: { section: 'metadata' }, replace: true })
  },
})
