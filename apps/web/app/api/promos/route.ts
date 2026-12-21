import { apiError } from '@/lib/server/api'
import { database } from '@/lib/server/runtime'
import { activePromos } from '@/lib/queries/engagement'

export async function GET(request: Request): Promise<Response> {
  try {
    const promos = await activePromos(database())
    return Response.json({ promos }, { headers: { 'cache-control': 'no-store' } })
  } catch (error) {
    return apiError(error, request)
  }
}
