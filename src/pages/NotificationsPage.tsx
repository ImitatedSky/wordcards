import { BackLink } from '@/components/common/BackLink'
import { NotifySettings } from '@/features/notify/NotifySettings'
import { notifyAvailable } from '@/features/notify/bridge'

export function NotificationsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4 sm:p-6">
      <BackLink to="/settings">設定</BackLink>
      {notifyAvailable() ? (
        <NotifySettings />
      ) : (
        <>
          <h1 className="text-xl font-bold">單字通知</h1>
          <p className="text-sm text-muted-foreground">
            單字通知只在 Android App（Routina Words）裡可以使用，網頁版關掉分頁就無法發通知。
          </p>
        </>
      )}
    </div>
  )
}
