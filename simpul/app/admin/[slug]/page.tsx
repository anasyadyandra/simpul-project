'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { sb, STATUS } from '@/lib/sb'
export default function Admin() {
  const { slug } = useParams<{ slug: string }>(); const s = sb()
  const [ev, setEv] = useState<any>(null); const [claims, setClaims] = useState<any[]>([]); const [items, setItems] = useState<any[]>([]); const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [filter, setFilter] = useState('')
  async function load() {
    const { data: e } = await s.from('events').select('id,name').eq('slug', slug).single(); setEv(e); if (!e) return
    const [c, i] = await Promise.all([s.from('claims').select('*, items(title,zone,storage_location)').eq('event_id', e.id).order('created_at', { ascending: false }), s.from('items').select('id,status,type').eq('event_id', e.id)])
    setClaims(c.data || []); setItems(i.data || [])
  }
  useEffect(() => { load() }, [slug])
  async function done(e: React.FormEvent) { e.preventDefault(); const { error } = await s.rpc('complete_handover', { p_event: ev.id, p_code: code }); setMsg(error ? error.message : 'Serah terima dikonfirmasi ✓'); if (!error) { setCode(''); load() } }
  async function act(fn: string, id: string) { const { error } = await s.rpc(fn, { p_claim: id }); if (error) setMsg(error.message); else load() }
  if (!ev) return <p className="py-10 text-center text-zinc-500">Memuat… (khusus petugas/penyelenggara)</p>
  const shown = claims.filter(c => !filter || c.status === filter)
  return (<div className="space-y-5 pt-2"><h1 className="text-2xl font-extrabold">Admin · {ev.name}</h1>
    <div className="grid grid-cols-3 gap-2 text-center">{['reported', 'claim_submitted', 'completed'].map(k => <div key={k} className="card p-3"><div className="text-2xl font-extrabold">{items.filter(i => i.status === k).length}</div><div className="text-[11px]">{STATUS[k]}</div></div>)}</div>
    <form onSubmit={done} className="card p-5 space-y-3"><h2 className="font-bold">Konfirmasi Serah Terima</h2><div className="flex gap-2"><input className="inp text-center font-bold tracking-widest" maxLength={4} value={code} onChange={e => setCode(e.target.value)} placeholder="Kode 4 digit" /><button className="btn">Konfirmasi</button></div>{msg && <p className="text-sm">{msg}</p>}</form>
    <select className="inp" value={filter} onChange={e => setFilter(e.target.value)}><option value="">Semua klaim</option>{['submitted', 'confirming', 'verified', 'completed', 'rejected'].map(x => <option key={x}>{x}</option>)}</select>
    {shown.map(c => <div key={c.id} className="card p-4 space-y-2 text-sm"><div className="flex justify-between"><b>{c.items?.title}</b><span className="text-xs px-2 py-1 rounded-full bg-purple-100 font-bold">{c.status}</span></div><p className="text-xs text-zinc-500">{c.items?.zone} · {c.items?.storage_location}</p>
      <div className="flex gap-2 flex-wrap"><a className="btn2 text-xs" href={`/claim/${c.id}`}>Buka chat</a>
        {['submitted', 'confirming'].includes(c.status) && <button className="btn2 text-xs" onClick={() => act('approve_claim', c.id)}>Ambil alih: setujui</button>}
        {c.status === 'verified' && <button className="btn2 text-xs" onClick={() => act('admin_force_complete', c.id)}>Selesaikan tanpa kode</button>}</div></div>)}
  </div>)
}
