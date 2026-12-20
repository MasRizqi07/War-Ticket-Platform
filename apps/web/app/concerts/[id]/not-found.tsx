import Link from 'next/link'

export default function ConcertNotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="container-shell min-h-[65vh] py-14">
      <h1 className="font-display text-5xl">Konser tidak ditemukan</h1>
      <Link className="text-link mt-4" href="/concerts">Lihat konser lain</Link>
    </main>
  )
}
