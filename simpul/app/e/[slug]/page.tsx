'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { sb, STATUS, score } from '@/lib/sb'
import Scanner from '@/components/Scanner'
const CATS = ['Dompet', 'Elektronik', 'Tas', 'Kacamata', 'Lainnya']
export default function EventPage() {
  const { slug } = useParams<{ slug: string }>(); const r = useRouter(); const s = sb()
  const [ev, setEv] = useState<any>(null); const [uid, setUid] = useState<string | null>(null); const [member, setMember] = useState(false); const [admin, setAdmin] = useState(false)
  const [items, setItems] = useState<any[]>([]); const [tab, setTab] = useState<'lost' | 'found'>('lost'); const [q, setQ] = useState(''); const [cat, setCat] = useState('')
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [show, setShow] = useState<'' | 'report'>(''); const [claimFor, setClaimFor] = useState<string | null>(null); const [urls, setUrls] = useState<Record<string, string>>({})
  const load = useCallback(async () => {
    const { data: e } = await s.from('events').select('*').eq('slug', slug).single(); setEv(e); if (!e) return
    const { data: { user } } = await s.auth.getUser(); setUid(user?.id ?? null); if (!user) return
    const [m, a] = await Promise.all([s.from('event_members').select('event_id').eq('event_id', e.id), s.from('event_staff').select('event_id').eq('event_id', e.id)])
    setMember(!!m.data?.length); setAdmin(!!a.data?.length)
    if (m.data?.length) { const { data } = await s.from('items').select('*').eq('event_id', e.id).order('created_at', { ascending: false }); setItems(data || []); const cq = new URLSearchParams(location.search).get('claim'); if (cq) setClaimFor(cq); const ph = (data || []).filter((i: any) => i.photo_path).map((i: any) => i.photo_path); if (ph.length) { const { data: sg } = await s.storage.from('item-photos').createSignedUrls(ph, 3600); setUrls(Object.fromEntries((sg || []).map((x: any) => [x.path, x.signedUrl]))) } }
  }, [slug])
  useEffect(() => { load() }, [load])
  async function join(c = code) { setMsg(''); const { error } = await s.rpc('join_event', { p_code: c }); if (error) return setMsg(error.message); load() }
  async function report(ev2: React.FormEvent<HTMLFormElement>) {
    ev2.preventDefault(); const f = new FormData(ev2.currentTarget); const type = f.get('type') as string
    let photo_path: string | null = null; const file = f.get('photo') as File; if (file && file.size) { if (file.size > 5e6) return setMsg('Foto maksimal 5 MB'); photo_path = `${uid}/${crypto.randomUUID()}`; const up = await s.storage.from('item-photos').upload(photo_path, file); if (up.error) return setMsg(up.error.message) }
    const { data, error } = await s.from('items').insert({ photo_path, event_id: ev.id, type, title: f.get('title'), category: f.get('category'), color: f.get('color'), brand: f.get('brand'), zone: f.get('zone'), description: f.get('description'), storage_location: type === 'found' ? f.get('storage') : null }).select().single()
    if (error) return setMsg(error.message)
    if (type === 'found' && f.get('hidden')) await s.from('item_secrets').insert({ item_id: data.id, hidden_detail: f.get('hidden') })
    r.push(`/e/${slug}/match/${data.id}`)
  }
  async function claim(ev2: React.FormEvent<HTMLFormElement>) {
    ev2.preventDefault(); const f = new FormData(ev2.currentTarget); const at = f.get('at') as string
    const { data, error } = await s.rpc('submit_claim', { p_item: claimFor, p_message: f.get('message'), p_pickup: at ? new Date(at).toISOString() : null })
    if (error) return setMsg(error.message); r.push('/claim/' + data)
  }
  if (!ev) return <p className="py-10 text-center text-zinc-500">Memuat…</p>
  const mine = items.filter(i => i.reporter_id === uid)
  const shown = items.filter(i => i.type === tab && (!cat || i.category === cat) && (i.title + i.color + i.zone + i.description).toLowerCase().includes(q.toLowerCase()))
  const matchFor = (it: any) => mine.map(m => ({ m, ...score(m, it) })).filter(x => x.pct >= 50).sort((a, b) => b.pct - a.pct)[0]
  return (<div className="space-y-5 pt-2">
    <div className="rounded-3xl p-6 text-white bg-gradient-to-br from-indigo-700 via-blue-600 to-cyan-400"><h1 className="text-3xl font-extrabold">{ev.name}</h1><p className="text-sm opacity-90">{ev.starts_on} – {ev.ends_on} · {ev.venue}, {ev.city}</p></div>
    <section className="card p-5 space-y-3"><h2 className="font-bold">Info Acara</h2><p className="text-sm text-zinc-600">{ev.description}</p><p className="text-sm">📍 Posko: <b>{ev.info_desk}</b></p>
      <div className="flex flex-wrap gap-2">{(ev.map_pins || []).map((p: any, i: number) => <span key={i} className="px-3 py-1 rounded-full bg-purple-100 text-xs font-semibold">{p.label}</span>)}</div>
      {(ev.rundown || []).map((x: any, i: number) => <div key={i} className="flex justify-between text-sm border-t pt-2"><span>{x.act} <i className="text-zinc-400">{x.stage}</i></span><b>{x.time}</b></div>)}
      {(ev.announcements || []).map((a: any, i: number) => <p key={i} className="text-sm bg-amber-50 border border-amber-200 rounded-xl p-3">📢 {a.text}</p>)}</section>
    {admin && <Link className="btn2 inline-block" href={`/admin/${slug}`}>Event Admin Dashboard</Link>}
    {!uid ? <div className="card p-6 text-center space-y-3"><p>Masuk untuk bergabung ke komunitas Lost & Found acara ini.</p><Link className="btn inline-block" href={`/login?next=/e/${slug}`}>Masuk / Daftar</Link></div>
    : !member ? <div className="card p-6 space-y-3 text-center"><h2 className="font-bold text-lg">Gabung Komunitas Event</h2><p className="text-sm text-zinc-600">Masukkan Kode Acara (dari poster/QR di venue).</p>
        <div className="flex gap-2"><input className="inp uppercase text-center font-bold tracking-widest" value={code} onChange={e => setCode(e.target.value)} placeholder="KODE ACARA" /><button className="btn" onClick={() => join()}>Gabung</button></div><Scanner onCode={c => { setCode(c); join(c) }} />{msg && <p className="text-rose-600 text-sm">{msg}</p>}</div>
    : <>
      <button className="btn w-full" onClick={() => setShow(show ? '' : 'report')}>{show ? 'Tutup' : '+ Laporkan Barang'}</button>
      {show === 'report' && <form onSubmit={report} className="card p-5 space-y-3">
        <div className="flex gap-4 text-sm font-semibold"><label><input type="radio" name="type" value="lost" defaultChecked /> Kehilangan</label><label><input type="radio" name="type" value="found" /> Menemukan</label></div>
        <input className="inp" name="title" required placeholder="Nama barang (cth: Dompet hitam)" />
        <div className="grid grid-cols-2 gap-2"><select className="inp" name="category">{CATS.map(c => <option key={c}>{c}</option>)}</select><input className="inp" name="color" required placeholder="Warna" /></div>
        <div className="grid grid-cols-2 gap-2"><input className="inp" name="brand" placeholder="Merek (opsional)" /><input className="inp" name="zone" required placeholder="Area terakhir" /></div>
        <textarea className="inp" name="description" required rows={2} placeholder="Ciri umum & kronologi (jangan cantumkan KTP/nomor kartu/nama orang lain)" />
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2"><p className="text-xs font-bold">Khusus penemu (tidak ditampilkan ke publik)</p><input className="inp" name="hidden" placeholder="Ciri khusus tersembunyi, mis. isi dompet" /><select className="inp" name="storage"><option>Dititipkan di Posko Lost & Found</option><option>Masih dipegang penemu</option></select></div>
        <input type="file" name="photo" accept="image/*" className="text-xs" /><p className="text-xs bg-amber-100 rounded-xl p-2">🔒 Privasi (UU 27/2022): jangan membagikan data pribadi sensitif.</p>{msg && <p className="text-rose-600 text-sm">{msg}</p>}<button className="btn w-full">Kirim Laporan</button></form>}
      <div className="flex gap-2">{(['lost', 'found'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2 rounded-full font-bold text-sm ${tab === t ? 'bg-stone-900 text-white' : 'bg-white'}`}>{t === 'lost' ? 'Hilang' : 'Ditemukan'} ({items.filter(i => i.type === t).length})</button>)}</div>
      <div className="flex gap-2"><input className="inp" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} /><select className="inp !w-40" value={cat} onChange={e => setCat(e.target.value)}><option value="">Semua kategori</option>{CATS.map(c => <option key={c}>{c}</option>)}</select></div>
      {shown.length === 0 && <p className="card p-6 text-center text-zinc-500 text-sm">Belum ada laporan di sini.</p>}
      {shown.map(it => { const mt = matchFor(it); return (<div key={it.id} className="card p-4 space-y-2">
        {mt && <div className="text-xs bg-amber-100 rounded-xl p-2"><b>Potensi Cocok {mt.pct}%</b> dengan laporanmu “{mt.m.title}” — {mt.why.join(', ')}. <i>Ini hanya saran, bukan bukti kepemilikan.</i></div>}
        {it.photo_path && urls[it.photo_path] && <img src={urls[it.photo_path]} alt={it.title} className="w-full h-40 object-cover rounded-2xl" />}
        <div className="flex justify-between"><h3 className="font-bold">{it.title}</h3><span className="text-[11px] px-2 py-1 rounded-full bg-purple-100 font-bold">{STATUS[it.status]}</span></div>
        <p className="text-xs text-zinc-500">{it.category} · {it.color}{it.brand ? ' · ' + it.brand : ''} · 📍 {it.zone}</p><p className="text-sm text-zinc-700">{it.description}</p>
        {it.storage_location && <p className="text-xs text-emerald-700 font-semibold">{it.storage_location}</p>}
        {it.type === 'found' && it.reporter_id !== uid && !['verified', 'completed'].includes(it.status) && <button className="btn2 text-xs" onClick={() => setClaimFor(it.id)}>Ajukan Klaim</button>}
        {it.reporter_id === uid && <p className="text-xs text-zinc-400">Laporanmu</p>}</div>) })}
      {claimFor && <form onSubmit={claim} className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center p-4 z-50"><div className="card p-5 w-full max-w-md space-y-3 !bg-white">
        <h2 className="font-extrabold text-lg">Klaim barangmu</h2><p className="text-xs text-zinc-500">Detail rahasia barang tidak diminta di sini — penemu akan memverifikasinya lewat chat.</p>
        <textarea className="inp" name="message" rows={2} placeholder="Pesan singkat (opsional)" /><label className="text-xs font-semibold">Rencana waktu pengambilan</label><input className="inp" type="datetime-local" name="at" />
        {msg && <p className="text-rose-600 text-sm">{msg}</p>}<button className="btn w-full">Kirim Klaim</button><button type="button" className="w-full text-sm underline" onClick={() => setClaimFor(null)}>Batalkan</button></div></form>}
    </>}
  </div>)
}
