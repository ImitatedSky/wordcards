import { BackLink } from '@/components/common/BackLink'
import { RootsCatalog } from '@/features/lookup/RootsCatalog'

export function RootsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4 sm:p-6">
      <BackLink to="/lookup">查字</BackLink>
      <h1 className="text-xl font-bold">字根字首字尾</h1>
      <RootsCatalog />
    </div>
  )
}
