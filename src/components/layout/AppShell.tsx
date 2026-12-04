import { NavLink, Outlet } from 'react-router-dom'
import { ArchiveRestore, BookOpen, LayoutDashboard, LockKeyhole } from 'lucide-react'
import { cn } from '@/lib/cn'
import { LogoMark } from './LogoMark'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/books', label: 'Library', icon: BookOpen },
  { to: '/backup', label: 'Backup', icon: ArchiveRestore },
]

export function AppShell() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-40 border-b border-ink/8 bg-paper-100/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-[1360px] items-center justify-between gap-3 px-4 sm:h-[76px] sm:px-7">
          <NavLink
            to="/"
            className="group flex min-w-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
            aria-label="Visual Learning Book home"
          >
            <span className="text-clay-600 transition-transform duration-300 group-hover:-rotate-3">
              <LogoMark className="h-8 w-8 sm:h-9 sm:w-9" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-serif text-[17px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[19px]">
                Visual Learning Book
              </span>
              <span className="mt-1 hidden font-sans text-[8px] font-bold uppercase tracking-[0.22em] text-ink-faint sm:block">
                A private library of days
              </span>
            </span>
          </NavLink>

          <div className="flex items-center gap-2 sm:gap-4">
            <nav className="flex items-center gap-0.5 rounded-full border border-ink/8 bg-paper-50/60 p-1 shadow-[0_1px_0_rgba(255,255,255,.6)_inset]">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-1.5 rounded-full px-2.5 py-2 font-sans text-[11.5px] font-semibold transition sm:px-3.5 sm:text-[12px]',
                        isActive
                          ? 'bg-ink text-paper-50 shadow-sm'
                          : 'text-ink-muted hover:bg-ink/5 hover:text-ink',
                      )
                    }
                  >
                    <Icon className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden />
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sr-only sm:hidden">{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
            <span className="hidden items-center gap-1.5 rounded-full bg-forest-100/70 px-3 py-1.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.12em] text-forest-700 lg:inline-flex">
              <LockKeyhole className="h-3 w-3" /> Local &amp; private
            </span>
          </div>
        </div>
      </header>

      <main className="relative flex-1">
        <Outlet />
      </main>

      <footer className="mx-auto mt-10 w-full max-w-[1360px] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 sm:px-7">
        <div className="flex flex-col items-center justify-between gap-2 border-t border-ink/8 pt-5 text-center sm:flex-row sm:text-left">
          <p className="font-serif text-[13px] italic text-ink-faint">
            Every day, one page closer.
          </p>
          <p className="font-sans text-[10px] font-medium uppercase tracking-[0.14em] text-ink-faint">
            Stored only on this device · Works offline
          </p>
        </div>
      </footer>
    </div>
  )
}
