import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { catalogSearchSchema, catalogSearchDefaults } from '@/contracts'
import { HomePage } from '@/features/catalog/components/home-page'
export const Route = createFileRoute('/')({
  validateSearch: catalogSearchSchema,
  search: { middlewares: [stripSearchParams(catalogSearchDefaults)] },
  component: Index,
})
function Index() {
  return <HomePage search={Route.useSearch()} />
}
