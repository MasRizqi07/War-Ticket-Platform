import { handleNotification } from '@/lib/server/midtrans-notification'

export function POST(request: Request) {
  return handleNotification(request)
}
