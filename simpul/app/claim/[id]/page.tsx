'use client'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'next/navigation'
import { sb } from '@/lib/sb'
const STEPS = ['Klaim dikirim', 'Konfirmasi detail', 'Terverifikasi', 'Barang diambil']
const IDX: Record<string, number> = { submitted: 0, confirming: 1, verified: 2, completed: 3 }
export default function Claim() {
  const { id } = useParams<{ id: string }>(); const s = sb()
  const [c, setC] = useState<any>(null); const [msgs, setMsgs] = useState<any[]>([]); const [me, setMe] = useState(''); const [text, setText] = useState(''); const [secret, setSecret] = useState(''); const [err, setErr] = useState(''); const end = useRef<HTMLDivElement>(null)
  async function loadClaim() { const { data } = await s.from('claims').select('*, items(*)').eq('id', id).single(); setC(data); if (data) { const r = await s.from('item_secrets').select('hidden_detail').eq('item_id', data.item_id).maybeSingle(); setSecret(r.data?.hidden_detail || '') } }
  useEffect(() => {
    s.auth.getUser().then(({ data }) => setMe(data.user?.id || '')); loadClaim()
    s.from('messages').select('*').eq('claim_id', id).order('created_at').then(({ data }) => setMsgs(data || []))
    const ch = s.channel('claim-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `claim_id=eq.${id}` }, p => setMsgs(m => m.some(x => x.id === (p.new as any).id) ? m : [...m, p.new]))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'claims', filter: `id=eq.${id}` }, () => loadClaim()).subscribe()
    return () => { s.removeChannel(ch) }
  }, [id])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])
  async function send(e: React.FormEvent) { e.preventDefault(); const b = text.trim(); if (!b) return; setText(''); const { error } = await s.from('messages').insert({ claim_id: id, body: b }); if (error) setErr(error.message) }
  async function approve() { const { error } = await s.rpc('approve_claim', { p_claim: id }); if (error) setErr(error.message); else loadClaim() }
  if (!c) return <p className="py-10 text-center text-zinc-500">Memuat…</p>
  const it = c.items; const isFinder = it.reporter_id === me; const step = IDX[c.status] ?? 0
  const canApprove = (isFinder || false) && ['submitted', 'confirming'].includes(c.status)
  return (<div className="space-y-4 pt-2">
    <div className="card p-4"><b>{it.title}</b><p className="text-xs text-zinc-500">{it.zone} · {it.storage_location || ''}</p></div>
    <div className="card p-4"><div className="flex justify-between">{STEPS.map((l, i) => <div key={l} className="text-center flex-1"><div className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-sm font-bold ${i <= step ? 'bg-amber-300' : 'bg-zinc-200'}`}>{i + 1}</div><p className="text-[10px] mt-1">{l}</p></div>)}</div></div>
    {isFinder && secret && <p className="text-xs bg-emerald-50 border border-emerald-200 rounded-xl p-3">🔒 Ciri tersembunyi (hanya kamu yang melihat): <b>{secret}</b> — cocokkan dengan jawaban pemilik, jangan dibocorkan.</p>}
    {c.pickup_code && ['verified', 'completed'].includes(c.status) && !(!isFinder && c.claimant_id !== me) && <div className="rounded-3xl p-5 bg-amber-100"><p className="text-xs font-bold">KODE PENGAMBILAN · berlaku s/d {new Date(c.code_expires_at).toLocaleString('id-ID')}</p><p className="text-5xl font-extrabold tracking-widest text-[#3B2D66]">{c.pickup_code}</p><p className="text-xs">Tunjukkan ke petugas Info Desk. {c.status === 'completed' && '✅ Sudah diserahterimakan.'}</p></div>}
    <div className="card p-4 space-y-3 min-h-[320px] max-h-[460px] overflow-y-auto">
      {c.message && <p className="text-xs text-zinc-400 text-center">Pesan klaim: “{c.message}”</p>}
      {msgs.map(m => m.system ? <p key={m.id} className="text-xs text-center bg-emerald-100 rounded-xl p-2">{m.body}</p> : <div key={m.id} className={`flex ${m.sender_id === me ? 'justify-end' : ''}`}><div className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm ${m.sender_id === me ? 'bg-[#FDE68A]' : 'bg-white border'}`}>{m.body}</div></div>)}
      <p className="text-[11px] text-center text-zinc-400">🔒 Jangan bagikan nomor kartu atau ID melalui chat.</p><div ref={end} /></div>
    {err && <p className="text-rose-600 text-sm">{err}</p>}
    {canApprove && <button className="btn w-full" onClick={approve}>Setujui Klaim & Terbitkan Kode</button>}
    {c.status !== 'completed' && c.status !== 'rejected' && <form onSubmit={send} className="flex gap-2"><input className="inp" value={text} onChange={e => setText(e.target.value)} placeholder="Tulis pesan…" /><button className="btn">Kirim</button></form>}
    {c.status === 'rejected' && <p className="text-center text-sm text-zinc-500">Klaim ini ditutup.</p>}
  </div>)
}
