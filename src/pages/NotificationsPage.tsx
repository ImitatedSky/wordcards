import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { NotifySettings } from '@/features/notify/NotifySettings'
import { notifyAvailable } from '@/features/notify/bridge'

export function NotificationsPage() {
  return (
    <div className="mx-auto max-w-md space-y-5 p-4 sm:p-6">
      <Link
        to="/settings"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        設定
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">單字通知</h1>
      {notifyAvailable() ? (
        <NotifySettings />
      ) : (
        <p className="text-sm text-muted-foreground">
          單字通知只在 Android App（Routina Words）裡可以使用，網頁版關掉分頁就無法發通知。
        </p>
      )}
    </div>
  )
}
