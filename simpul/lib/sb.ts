import { createBrowserClient } from '@supabase/ssr'
let c: ReturnType<typeof createBrowserClient>
export const sb = () => (c ??= createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!))
export const STATUS: Record<string,string> = { reported:'Dilaporkan', potential_match:'Potensi Cocok', claim_submitted:'Klaim Diajukan', confirming:'Konfirmasi Detail', verified:'Terverifikasi', completed:'Selesai' }
// Potential Match berbasis aturan atribut sederhana (hanya saran, bukan bukti kepemilikan)
export function score(a: any, b: any) {
  if (!a || !b || a.type === b.type) return { pct: 0, why: [] as string[] }
  const n = (s?: string) => (s || '').toLowerCase().trim(); let p = 0; const why: string[] = []
  if (n(a.category) && n(a.category) === n(b.category)) { p += 40; why.push('Kategori sama') }
  if (n(a.color) && n(b.color) && (n(a.color).includes(n(b.color)) || n(b.color).includes(n(a.color)))) { p += 25; why.push('Warna cocok') }
  if (n(a.zone) && n(b.zone) && (n(a.zone).includes(n(b.zone)) || n(b.zone).includes(n(a.zone)))) { p += 20; why.push('Area berdekatan') }
  if (n(a.brand) && n(a.brand) === n(b.brand)) { p += 10; why.push('Merek sama') }
  if (Math.abs(+new Date(a.created_at) - +new Date(b.created_at)) < 6 * 3600e3) { p += 5; why.push('Waktu berdekatan') }
  return { pct: Math.min(p, 100), why }
}
