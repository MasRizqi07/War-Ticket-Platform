import { handleNotification } from '@/lib/server/midtrans-notification'

export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  return handleNotification(request, (await context.params).orderId)
}
