import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'

type Props = {
  title: string
  description?: string
}

export function ConstructionPage({ title, description }: Props) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md text-center">
        <h1 className="mb-2 text-xl font-bold">{title}</h1>
        <p className="mb-6 text-muted-foreground">
          {description ?? '此功能尚未開放，未來版本會推出。'}
        </p>
        <Link to="/" className={buttonVariants({ variant: 'outline' })}>
          回到首頁
        </Link>
      </div>
    </div>
  )
}
