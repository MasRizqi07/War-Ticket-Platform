import { genres, statuses, sorts, type parseFilters } from '@/lib/catalog'

type Filters = ReturnType<typeof parseFilters>

export function SearchAndFilter({ filters, cities }: { filters: Filters; cities: string[] }) {
  const menus = [
    ['city', 'Kota', Object.fromEntries(cities.map(city => [city, city]))],
    ['category', 'Genre', genres],
    ['status', 'Status tiket', statuses],
    ['sort', 'Urutkan', sorts],
  ] as const
  return (
    <form action="/concerts" role="search" className="grid gap-4 border-y py-6 sm:grid-cols-2 lg:grid-cols-4">
      <label className="sm:col-span-2">Artis, konser, tempat, atau kota
        <input type="search" className="field mt-2" name="q" maxLength={120} defaultValue={filters.q} />
      </label>
      {menus.map(([name, label, options]) => (
        <label key={name}>{label}
          <select name={name} defaultValue={filters[name]} className="field mt-2">
            {name !== 'sort' && <option value="">Semua</option>}
            {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
      ))}
      <fieldset className="grid min-w-0 gap-x-4 gap-y-3 sm:col-span-2 sm:grid-cols-2">
        <legend className="mb-2">Harga awal tiket yang tersedia (Rp)</legend>
        <label>Minimum<input name="minPrice" className="field mt-2" type="number" inputMode="numeric" min="0" max="999999999999" defaultValue={filters.minPrice} /></label>
        <label>Maksimum<input name="maxPrice" className="field mt-2" type="number" inputMode="numeric" min="0" max="999999999999" defaultValue={filters.maxPrice} /></label>
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:col-span-2">
        <button className="gold-action">Terapkan filter</button>
        <button type="submit" form="clear-filters" className="text-link">Hapus filter</button>
      </div>
    </form>
  )
}
