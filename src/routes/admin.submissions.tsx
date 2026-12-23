import { createFileRoute } from '@tanstack/react-router'
import { InboxIcon } from 'lucide-react'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty'

export const Route = createFileRoute('/admin/submissions')({
  component: DashboardSubmissions,
})

function DashboardSubmissions() {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-2xl font-semibold tracking-tight">Submissions</h2>
      <Empty className="border bg-background">
        <EmptyHeader>
          <EmptyMedia variant="icon"><InboxIcon /></EmptyMedia>
          <EmptyDescription>Contact form submissions will appear here once the form is connected.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </section>
  )
}
