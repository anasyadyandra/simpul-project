'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { sb, score } from '@/lib/sb'
export default function Match() {
  const { slug, id } = useParams<{ slug: string; id: string }>(); const s = sb()
  const [me, setMe] = useState<any>(null); const [list, setList] = useState<any[] | null>(null); const [uid, setUid] = useState(''); const [dis, setDis] = useState<string[]>([])
  useEffect(() => { (async () => {
    const { data: { user } } = await s.auth.getUser(); const u = user?.id || ''; setUid(u)
    setDis(JSON.parse(localStorage.getItem('dismiss:' + u) || '[]'))
    const { data: it } = await s.from('items').select('*').eq('id', id).single(); setMe(it); if (!it) return setList([])
    const { data: all } = await s.from('items').select('*').eq('event_id', it.event_id).neq('type', it.type).not('status', 'in', '(verified,completed)')
    setList((all || []).map(o => ({ o, ...score(it, o) })).filter(x => x.pct >= 50).sort((a, b) => b.pct - a.pct).slice(0, 5)) })() }, [id])
  function dismiss(oid: string) { const n = [...dis, id + ':' + oid]; setDis(n); localStorage.setItem('dismiss:' + uid, JSON.stringify(n)) }
  if (!list || !me) return <p className="py-10 text-center text-zinc-500">Mencari laporan yang mirip…</p>
  const shown = list.filter(x => !dis.includes(id + ':' + x.o.id))
  return (<div className="space-y-5 pt-2">
    <Link href={`/e/${slug}`} className="text-xs font-semibold">← Kembali ke acara</Link>
    <h1 className="text-3xl font-extrabold leading-tight">{shown.length ? <>Kami menerima laporan yang <span className="text-[#7C5DFA]">mirip</span></> : 'Laporan terkirim ✓'}</h1>
    <p className="text-sm text-zinc-600">{shown.length ? 'Seseorang melaporkan barang yang mirip dengan laporanmu. Bandingkan ciri yang dicocokkan.' : 'Belum ada laporan yang mirip. Kamu akan menemukannya di feed saat ada laporan baru yang cocok.'}</p>
    {shown.map(x => (<div key={x.o.id} className="space-y-3">
      <div className="card p-4 bg-gradient-to-br from-rose-50 to-white"><span className="text-[11px] font-bold px-2 py-1 rounded-full bg-rose-200">{me.type === 'lost' ? 'HILANG' : 'DITEMUKAN'}</span><h3 className="font-bold mt-1">{me.title}</h3><p className="text-xs text-zinc-500">{me.zone} · laporanmu</p></div>
      <div className="mx-auto -my-5 relative z-10 w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center font-extrabold text-[#7C5DFA]">{x.pct}%</div>
      <div className="card p-4 bg-gradient-to-br from-emerald-50 to-white"><span className="text-[11px] font-bold px-2 py-1 rounded-full bg-emerald-200">{x.o.type === 'found' ? 'DITEMUKAN' : 'HILANG'}</span><h3 className="font-bold mt-1">{x.o.title}</h3><p className="text-xs text-zinc-500">{x.o.zone} · {x.o.color}</p><p className="text-sm mt-1">{x.o.description}</p></div>
      <div className="flex flex-wrap gap-2">{x.why.map((w: string) => <span key={w} className="px-3 py-1 rounded-full bg-emerald-100 text-xs font-bold">✓ {w}</span>)}</div>
      <p className="text-[11px] text-zinc-500">Ini hanya saran berdasarkan atribut umum, bukan bukti kepemilikan. Kepemilikan diverifikasi lewat chat.</p>
      {me.type === 'lost' ? <Link href={`/e/${slug}?claim=${x.o.id}`} className="btn block text-center shadow-md">Mulai verifikasi dan klaim</Link> : <p className="text-sm bg-amber-50 border border-amber-200 rounded-xl p-3">Pemilik laporan ini bisa mengajukan klaim; kamu akan mendapat chat begitu klaim masuk.</p>}
      <button className="w-full py-3 rounded-full border-2 border-stone-900 font-bold text-sm" onClick={() => dismiss(x.o.id)}>Ini bukan milikku</button></div>))}
    <Link href={`/e/${slug}`} className="btn2 block text-center">Lihat feed komunitas</Link></div>)
}
