import type { DatabaseClient } from '@war-ticket/database'
import type { ConcertWithTiers } from '@/lib/types/database'
import type { parseFilters } from '@/lib/catalog'

export const pageSize = 24

interface CatalogOptions {
  id?: string
  featured?: boolean
  filters?: ReturnType<typeof parseFilters>
  page?: number
}

interface CatalogPage {
  concerts: ConcertWithTiers[]
  cities: string[]
  total: number
}

export async function publishedConcerts(sql: DatabaseClient, options: CatalogOptions = {}): Promise<CatalogPage> {
  const f = options.filters
  const order = f?.sort === 'title' ? sql`title,` : f?.sort === 'price' ? sql`price nulls last,` : sql``
  const limit = options.featured ? 4 : options.page ? pageSize : null
  const [result] = await sql<CatalogPage[]>`
    with published as (
      select c.id, e.title, c.artist, c.venue, c.city, e.starts_at as date, c.category,
             c.description, c.tags, c.image_url, c.is_featured, c.created_at, e.updated_at,
             e.tenant_id, exists (
               select 1 from ticketing.sales_sessions s
               where s.event_id=e.id and s.tenant_id=e.tenant_id
                 and s.status in ('OPEN','PRE_QUEUE') and s.pre_queue_opens_at <= now()
                 and s.sales_close_at > now()
             ) as on_sale
      from public.concerts c join ticketing.events e on e.id=c.id and e.tenant_id=c.tenant_id
      where e.approval_status='PUBLISHED'
    ), candidates as (
      select p.*, tiers.items as ticket_tiers, tiers.price,
             case when p.date <= now() then 'ended'
                  when not p.on_sale then 'closed'
                  when tiers.items is null then 'pending'
                  when tiers.price is null then 'soldout' else 'available' end as state
      from published p
      cross join lateral (
        select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'price', t.price,
                 'capacity', t.capacity, 'sold', t.sold, 'remaining', t.remaining,
                 'sort_order', t.price, 'concert_id', p.id,
                 'created_at', t.created_at, 'perks', '[]'::jsonb) order by t.price,t.id) as items,
               min(t.price) filter (where t.remaining > 0 and p.date > now() and p.on_sale) as price
        from (
          select tt.id, tt.name, tt.created_at,
            case when tt.inventory_mode='GENERAL_ADMISSION' then coalesce(ip.capacity,0) else seats.capacity end as capacity,
            case when tt.inventory_mode='GENERAL_ADMISSION' then coalesce(ip.sold,0) else seats.sold end as sold,
            case when tt.inventory_mode='ASSIGNED_SEAT' then coalesce(seats.lowest,tt.price) else tt.price end as price,
            case when tt.inventory_mode='GENERAL_ADMISSION' then coalesce(ip.capacity-ip.sold-ip.held,0)
                 else seats.remaining end as remaining
          from ticketing.ticket_types tt
          left join ticketing.inventory_pools ip on ip.ticket_type_id=tt.id and ip.tenant_id=p.tenant_id and ip.event_id=p.id
          left join lateral (
            select count(*) as capacity, count(*) filter (where es.status='SOLD') as sold,
                   count(*) filter (where es.status='AVAILABLE') as remaining,
                   min(coalesce(es.price_override,tt.price)) filter (where es.status='AVAILABLE') as lowest
            from ticketing.event_seats es
            where es.ticket_type_id=tt.id and es.event_id=p.id and es.tenant_id=p.tenant_id
          ) seats on true
          where tt.event_id=p.id and tt.tenant_id=p.tenant_id
            and (tt.sale_start_at is null or tt.sale_start_at<=now())
            and (tt.sale_end_at is null or tt.sale_end_at>now())
        ) t
      ) tiers
      where (${options.id ?? null}::uuid is null or p.id=${options.id ?? null}::uuid)
        and (not ${!!options.featured} or (p.is_featured and p.date > now()))
        and (${f?.city ?? ''}='' or p.city=${f?.city ?? ''})
        and (${f?.category ?? ''}='' or p.category::text=${f?.category ?? ''})
        and strpos(lower(concat_ws(' ',p.title,p.artist,p.city,p.venue)),lower(${f?.q ?? ''})) > 0
    ), matched as (
      select * from candidates
      where (${f?.status ?? ''}='' or state=${f?.status ?? ''})
        and (${f?.minPrice || null}::bigint is null or price>=${f?.minPrice || null}::bigint)
        and (${f?.maxPrice || null}::bigint is null or price<=${f?.maxPrice || null}::bigint)
    ), page as (
      select * from matched
      order by ${order} (date <= now()), case when date>now() then date end, date desc, id
      limit ${limit} offset ${((options.page ?? 1)-1)*pageSize}
    )
    select coalesce((select jsonb_agg((to_jsonb(page) - 'tenant_id' - 'state' - 'price') ||
      jsonb_build_object('status',case when state='soldout' then 'soldout' else 'available' end,
                         'ticket_tiers',coalesce(ticket_tiers,'[]'::jsonb))) from page),'[]'::jsonb) concerts,
      array(select distinct city from published order by city) cities,
      (select count(*)::integer from matched) total
  `
  if (!result) throw new Error('Katalog gagal dimuat.')
  return result
}
