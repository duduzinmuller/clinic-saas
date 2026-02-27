import { SidebarProvider, SidebarTrigger } from '@/app/components/ui/sidebar'

import { AppSidebar } from './_components/app-sidebar'

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar />
      <main className="w-full">
        <SidebarTrigger />
        {children}
      </main>
    </SidebarProvider>
  )
}
