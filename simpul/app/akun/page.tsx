'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { sb, STATUS } from '@/lib/sb'
export default function Akun() {
  const r = useRouter(); const s = sb(); const [u, setU] = useState<any>(null); const [p, setP] = useState<any>(null); const [evs, setEvs] = useState<any[]>([]); const [mine, setMine] = useState<any[]>([]); const [claims, setClaims] = useState<any[]>([]); const [err, setErr] = useState('')
  useEffect(() => { (async () => {
    const { data: { user } } = await s.auth.getUser(); if (!user) return r.replace('/login?next=/akun'); setU(user)
    const [a, b, c, d] = await Promise.all([s.from('profiles').select('*').single(), s.from('event_members').select('events(name,slug)'), s.from('items').select('id,title,type,status,events(slug)').eq('reporter_id', user.id).order('created_at', { ascending: false }), s.from('claims').select('id,status,claimant_id,items(title)').order('created_at', { ascending: false })])
    setP(a.data); setEvs((b.data || []).map((x: any) => x.events)); setMine(c.data || []); setClaims(d.data || []) })() }, [])
  async function set(k: string, v: boolean) { setP({ ...p, [k]: v }); const { error } = await s.from('profiles').update({ [k]: v }).eq('id', u.id); if (error) setErr(error.message) }
  if (!p) return <p className="py-10 text-center text-zinc-500">Memuat…</p>
  const active = claims.filter(c => !['completed', 'rejected'].includes(c.status))
  const Row = ({ k, label }: { k: string; label: string }) => <label className="flex justify-between items-center p-4 text-sm font-medium">{label}<input type="checkbox" className="w-5 h-5 accent-[#7C5DFA]" checked={!!p[k]} onChange={e => set(k, e.target.checked)} /></label>
  return (<div className="space-y-5 pt-2"><h1 className="text-3xl font-extrabold">Profil</h1>
    <div className="card p-5 flex items-center gap-4"><div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#9D8DF1] to-[#6D5BD0] text-white text-2xl font-extrabold flex items-center justify-center">{(p.full_name || '?')[0].toUpperCase()}</div><div><b className="text-lg">{p.full_name}</b><p className="text-xs text-zinc-500">{u.email} · {p.role}</p></div></div>
    <div className="grid grid-cols-3 gap-2 text-center">{[[mine.length, 'laporan'], [evs.length, 'event'], [active.length, 'klaim aktif']].map(([n, l]) => <div key={l as string} className="card p-3"><div className="text-2xl font-extrabold">{n}</div><div className="text-[11px]">{l}</div></div>)}</div>
    <section className="space-y-2"><h2 className="font-bold">Chat & klaim aktif</h2>{active.length === 0 && <p className="text-sm text-zinc-400">Belum ada.</p>}{active.map(c => <Link key={c.id} href={`/claim/${c.id}`} className="card p-4 flex justify-between text-sm"><b>{c.items?.title}</b><span>{c.claimant_id === u.id ? 'Klaimku' : 'Barang temuanku'} · {c.status}</span></Link>)}</section>
    <section className="space-y-2"><h2 className="font-bold">Event diikuti</h2>{evs.map((e: any) => <Link key={e.slug} href={`/e/${e.slug}`} className="card p-4 block text-sm font-semibold">{e.name}</Link>)}</section>
    <section className="space-y-2"><h2 className="font-bold">Laporan saya</h2>{mine.map(i => <Link key={i.id} href={`/e/${i.events?.slug}`} className="card p-4 flex justify-between text-sm"><span>{i.type === 'lost' ? 'Hilang' : 'Ditemukan'} · {i.title}</span><b>{STATUS[i.status]}</b></Link>)}</section>
    <section><h2 className="font-bold mb-2">Pengaturan</h2><div className="card divide-y"><Row k="notify_match" label="Peringatan kecocokan dan klaim" /><Row k="hide_contact" label="Sembunyikan kontak hingga terverifikasi" /></div>{err && <p className="text-rose-600 text-sm">{err}</p>}</section>
    <button className="btn2 w-full" onClick={async () => { await s.auth.signOut(); r.push('/'); r.refresh() }}>Keluar Akun</button></div>)
}
