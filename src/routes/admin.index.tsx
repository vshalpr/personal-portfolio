import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowUpRightIcon, PanelTopIcon } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'

export const Route = createFileRoute('/admin/')({
  component: DashboardOverview,
})

function DashboardOverview() {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold tracking-tight">Overview</h2>
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon"><PanelTopIcon aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>Public portfolio</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Link to="/" preload={false} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            View site <ArrowUpRightIcon data-icon="inline-end" />
          </Link>
        </EmptyContent>
      </Empty>
    </section>
  )
}
