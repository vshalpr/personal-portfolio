import { createFileRoute, Link, Outlet, useMatch } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import { ChevronRightIcon, ChevronsUpDownIcon, FileTextIcon, InboxIcon, LayoutDashboardIcon, LogOutIcon, MoonIcon, PanelTopIcon, SunIcon, UserRoundIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import { SheetClose } from '@/components/ui/sheet'
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar,
} from '@/components/ui/sidebar'
import { Spinner } from '@/components/ui/spinner'
import { toast, Toaster } from '@/components/ui/toast'
import { requireDashboardOwner } from '../server/auth.server'
import dashboardStyles from '../styles.css?url'

const themeCookie = 'portfolio-admin-theme'
const ownerName = 'Vishal Pawar'

const requireOwner = createServerFn().handler(async () => {
  const user = await requireDashboardOwner()
  return {
    dashboardTheme: getCookie(themeCookie) === 'light' ? 'light' as const : 'dark' as const,
    ownerEmail: user.email,
  }
})

export const Route = createFileRoute('/admin')({
  beforeLoad: () => requireOwner(),
  headers: () => ({ 'Cache-Control': 'private, no-store' }),
  head: () => ({ links: [{ rel: 'stylesheet', href: dashboardStyles }] }),
  preload: false,
  component: DashboardShell,
})

function DashboardShell() {
  const home = useMatch({ from: '/admin/home', shouldThrow: false })
  const submissions = useMatch({ from: '/admin/submissions', shouldThrow: false })
  const pageTitle = home ? 'Home page' : submissions ? 'Submissions' : 'Overview'
  const { dashboardTheme } = Route.useRouteContext()
  const [theme, setTheme] = useState(dashboardTheme)

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    document.cookie = `${themeCookie}=${nextTheme}; Path=/; Max-Age=31536000; SameSite=Lax`
    setTheme(nextTheme)
  }

  return (
    <SidebarProvider data-dashboard-theme={theme}>
      <DashboardNavigation />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <SidebarTrigger aria-label="Toggle dashboard navigation" />
            <Separator orientation="vertical" className="h-5" />
            <h1 className="sr-only">Dashboard</h1>
            <span className="hidden text-sm text-muted-foreground sm:inline">Dashboard</span>
            <ChevronRightIcon aria-hidden="true" className="hidden size-3 text-muted-foreground sm:inline" />
            <span className="text-sm font-medium">{pageTitle}</span>
          </div>
          <Button variant="ghost" size="icon-sm" type="button" aria-label="Dark mode" aria-pressed={theme === 'dark'} onClick={toggleTheme}>
            {theme === 'dark' ? <SunIcon aria-hidden="true" /> : <MoonIcon aria-hidden="true" />}
          </Button>
        </header>
        <div className="flex min-w-0 flex-1 flex-col gap-4 px-4 pb-4">
          <Outlet />
        </div>
      </SidebarInset>
      <Toaster />
    </SidebarProvider>
  )
}

const dashboardLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboardIcon },
  { to: '/admin/home', label: 'Home page', icon: FileTextIcon },
  { to: '/admin/submissions', label: 'Submissions', icon: InboxIcon },
] as const

function DashboardNavigation() {
  const { isMobile, setOpenMobile } = useSidebar()

  return (
    <Sidebar variant="inset">
      <SidebarHeader className="flex h-16 flex-row items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <PanelTopIcon aria-hidden="true" className="size-4" />
          </span>
          <div className="grid text-sm leading-tight">
            <span className="font-medium">Portfolio</span>
            <span className="text-xs text-muted-foreground">Admin workspace</span>
          </div>
        </div>
        {isMobile && (
          <SheetClose render={<Button variant="ghost" size="icon-sm" aria-label="Close navigation" />}>
            <XIcon />
          </SheetClose>
        )}
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <nav aria-label="Dashboard">
            <SidebarMenu>
              {dashboardLinks.map(({ to, label, icon: Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    render={
                      <Link
                        to={to}
                        activeOptions={{ exact: true, includeSearch: false }}
                        activeProps={{ 'aria-current': 'page', 'data-active': '' }}
                        preload={false}
                        onClick={() => setOpenMobile(false)}
                      />
                    }
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </nav>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <OwnerAccount />
      </SidebarFooter>
    </Sidebar>
  )
}

function OwnerAccount() {
  const { ownerEmail } = Route.useRouteContext()
  const { isMobile } = useSidebar()
  const [pending, setPending] = useState(false)

  async function signOut() {
    setPending(true)
    try {
      const response = await fetch('/api/auth/sign-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      })
      if (!response.ok) throw new Error('Sign-out failed')
      window.location.replace('/admin/login')
    } catch {
      toast.add({
        id: 'sign-out-error',
        title: 'Could not sign out. Try again.',
        type: 'error',
      })
      setPending(false)
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <Popover>
          <PopoverTrigger render={<SidebarMenuButton size="lg" type="button" />}>
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
              <UserRoundIcon aria-hidden="true" />
            </span>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate font-medium">{ownerName}</span>
              <span className="truncate text-xs text-muted-foreground">{ownerEmail}</span>
            </span>
            <ChevronsUpDownIcon aria-hidden="true" className="ml-auto" />
          </PopoverTrigger>
          <PopoverContent side={isMobile ? 'top' : 'right'} align="end" sideOffset={8} className="w-56">
            <PopoverHeader>
              <PopoverTitle>{ownerName}</PopoverTitle>
              <PopoverDescription className="break-all text-xs">{ownerEmail}</PopoverDescription>
            </PopoverHeader>
            <Separator />
            <AlertDialog onOpenChange={(_open, details) => {
              if (pending) details.cancel()
            }}>
              <AlertDialogTrigger render={<Button className="w-full justify-start" variant="ghost" type="button" />}>
                <LogOutIcon data-icon="inline-start" />
                Sign out
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sign out of the dashboard?</AlertDialogTitle>
                  <AlertDialogDescription>You’ll need to sign in again to access the dashboard.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
                  <AlertDialogAction variant="destructive" type="button" disabled={pending} onClick={signOut}>
                    {pending && <Spinner data-icon="inline-start" />}
                    Sign out
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </PopoverContent>
        </Popover>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
