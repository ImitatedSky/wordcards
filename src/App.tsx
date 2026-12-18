import { useEffect } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { BookOpen, GraduationCap, Home, Search, Settings } from 'lucide-react'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { ThemeToggle } from './components/common/ThemeToggle'
import { cn } from '@/lib/utils'
import { useStorage } from '@/storage/useStorage'
import { notifyAvailable, syncNotifyDecks } from '@/features/notify/bridge'

const NAV_ITEMS = [
  { to: '/', label: '首頁', icon: Home, end: true },
  { to: '/lookup', label: '查字', icon: Search, end: false },
  { to: '/vocab', label: '單字', icon: BookOpen, end: false },
  { to: '/grammar', label: '文法', icon: GraduationCap, end: false },
  { to: '/settings', label: '設定', icon: Settings, end: false },
] as const

/**
 * App 裡的單字通知抽的是牌組的副本（鬧鐘響時讀不到 IndexedDB），
 * 打開 App 和切回 App 時各同步一次，上次改過的牌組就會跟上。
 *
 * 不在離開時同步：WebView 一進背景 JavaScript 就被暫停，讀 IndexedDB 的非同步工作
 * 跑不完（BlueStacks 實測副本沒更新）。
 */
function useNotifyDeckSync() {
  const storage = useStorage()
  useEffect(() => {
    if (!notifyAvailable()) return
    void syncNotifyDecks(storage)
    const onShow = () => {
      if (document.visibilityState === 'visible') void syncNotifyDecks(storage)
    }
    document.addEventListener('visibilitychange', onShow)
    return () => document.removeEventListener('visibilitychange', onShow)
  }, [storage])
}

export default function App() {
  useNotifyDeckSync()
  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* 手機沒有頁首：導航在底部，主題在設定頁 */}
      <header className="hidden border-b border-border md:block">
        <nav aria-label="主導航" className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <Link
            to="/"
            className="rounded-lg px-1 text-xl font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Words
          </Link>

          <div className="flex items-center gap-1">
            <ul className="flex items-center gap-1">
              {NAV_ITEMS.filter((i) => i.to !== '/').map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        'flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors',
                        'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )
                    }
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <ThemeToggle />
          </div>
        </nav>
      </header>

      {/* 下方留白給手機的底部導航 */}
      <main className="pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-10">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      <nav
        aria-label="底部導航"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <ul className="flex items-stretch">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-14 flex-col items-center justify-center gap-0.5 py-1.5 text-xs transition-colors',
                    'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    isActive ? 'font-bold text-primary' : 'font-medium text-muted-foreground',
                  )
                }
              >
                <Icon className="size-5" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
