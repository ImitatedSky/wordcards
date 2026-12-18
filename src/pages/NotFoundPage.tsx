import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">404</h1>
        <p className="mt-2 text-muted-foreground">找不到這個頁面。</p>
        <Link to="/" className={buttonVariants({ variant: 'outline' }) + ' mt-6'}>
          回首頁
        </Link>
      </div>
    </div>
  )
}
