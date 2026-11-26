import { createFileRoute } from '@tanstack/react-router'
import { MocksPage } from '@/features/dev/components/mocks-page'
export const Route = createFileRoute('/dev/mocks')({ component: MocksPage })
