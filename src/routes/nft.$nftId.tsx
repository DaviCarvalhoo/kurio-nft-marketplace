import { createFileRoute } from '@tanstack/react-router'
import { DetailPage } from '@/features/catalog/components/detail-page'
export const Route = createFileRoute('/nft/$nftId')({ component: Page })
function Page() {
  return <DetailPage id={Route.useParams().nftId} />
}
