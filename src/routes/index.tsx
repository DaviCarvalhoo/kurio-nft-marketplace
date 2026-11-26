import { createFileRoute } from '@tanstack/react-router'
import { catalogSearchSchema } from '@/contracts'
import { HomePage } from '@/features/catalog/components/home-page'
export const Route = createFileRoute('/')({
  validateSearch: (search) => catalogSearchSchema.parse(search),
  component: Index,
})
function Index() {
  return <HomePage search={Route.useSearch()} />
}
