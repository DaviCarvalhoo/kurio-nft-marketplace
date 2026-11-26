import { createFileRoute } from '@tanstack/react-router'
import { CheckoutPage } from '@/features/orders/components/checkout-page'
import { requireAuth } from '@/lib/router-auth'
export const Route = createFileRoute('/checkout')({
  beforeLoad: requireAuth,
  component: CheckoutPage,
})
