'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { sb } from '@/lib/sb'
export default function Discover() {
  const [ev, setEv] = useState<any[]>([]); const [q, setQ] = useState(''); const [err, setErr] = useState('')
  useEffect(() => { sb().from('events').select('id,slug,name,venue,city,starts_on,ends_on').order('starts_on').then(({ data, error }) => error ? setErr(error.message) : setEv(data || [])) }, [])
  const list = ev.filter(e => (e.name + e.venue + e.city).toLowerCase().includes(q.toLowerCase()))
  return (<div className="space-y-6">
    <h1 className="text-4xl font-extrabold leading-tight pt-4">Kehilangan sesuatu saat di <span className="text-[#7C5DFA]">event?</span></h1>
    <p className="text-zinc-600">Gabung komunitas event-mu, laporkan barang hilang atau ditemukan, dan biarkan <b>SIMPUL</b> mencocokkan.</p>
    <input className="inp" placeholder="Cari eventmu!" value={q} onChange={e => setQ(e.target.value)} />
    {err && <p className="text-rose-600 text-sm">{err}</p>}
    {!err && list.length === 0 && <p className="card p-6 text-center text-zinc-500">Belum ada acara.</p>}
    {list.map(e => (<Link key={e.id} href={`/e/${e.slug}`} className="card p-5 block"><h2 className="text-xl font-bold">{e.name}</h2><p className="text-sm text-zinc-500">{e.starts_on} – {e.ends_on} · {e.venue}, {e.city}</p></Link>))}
  </div>)
}
