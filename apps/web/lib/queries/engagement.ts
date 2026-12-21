import type { DatabaseClient } from '@war-ticket/database'
import { DomainError } from '@war-ticket/domain'

export function activePromos(sql: DatabaseClient) {
  return sql<{
    code: string; title: string; minimum_spend: number; remaining_quota: number
    ends_at: Date; discount_type: 'PERCENT' | 'FIXED'; discount_value: number; max_discount: number | null
  }[]>`
    select code, title, discount_type, discount_value, max_discount, minimum_spend,
           quota - redeemed as remaining_quota, ends_at
    from public.promo_campaigns
    where enabled and starts_at <= now() and ends_at > now() and redeemed < quota
    order by ends_at, code limit 50
  `
}

export function visibleMessages(sql: DatabaseClient, cursor?: number) {
  return sql<{ id: string; body: string; created_at: Date; author: string }[]>`
    select m.id::text as id, m.body, m.created_at, coalesce(profile.full_name, 'Anggota') as author
    from public.community_messages m left join public.profiles profile on profile.id = m.user_id
    where m.moderation_status = 'VISIBLE' and (${cursor ?? null}::bigint is null or m.id < ${cursor ?? null})
    order by m.id desc limit 50
  `
}

export async function postMessage(sql: DatabaseClient, userId: string, body: string) {
  return sql.begin(async tx => {
    await tx`select pg_advisory_xact_lock(hashtextextended('community:' || ${userId}::text, 0))`
    const recent = await tx`
      select 1 from public.community_messages
      where user_id = ${userId} and created_at > statement_timestamp() - interval '1 minute' limit 5
    `
    if (recent.length >= 5) {
      throw new DomainError('RATE_LIMITED', 'Batas lima pesan per menit tercapai. Coba lagi sebentar lagi.')
    }
    const [message] = await tx`
      insert into public.community_messages (user_id, body)
      values (${userId}, ${body}) returning id, body, created_at
    `
    return message
  })
}
