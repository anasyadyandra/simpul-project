'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { sb } from '@/lib/sb'
export default function Login() {
  const r = useRouter(); const [mode, setMode] = useState<'in' | 'up'>('in'); const [f, setF] = useState({ name: '', email: '', pw: '' }); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [user, setUser] = useState<any>(null)
  const s = sb()
  useState(() => { s.auth.getUser().then(({ data }) => setUser(data.user)) })
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg('')
    const { error } = mode === 'up' ? await s.auth.signUp({ email: f.email, password: f.pw, options: { data: { full_name: f.name } } }) : await s.auth.signInWithPassword({ email: f.email, password: f.pw })
    setBusy(false)
    if (error) return setMsg(error.message)
    if (mode === 'up') { const { data } = await s.auth.getSession(); if (!data.session) return setMsg('Cek email untuk konfirmasi, lalu masuk.') }
    r.push(new URLSearchParams(location.search).get('next') || '/'); r.refresh()
  }
  if (user) return (<div className="card p-6 mt-6 space-y-3"><p>Masuk sebagai <b>{user.email}</b></p><button className="btn2" onClick={async () => { await s.auth.signOut(); setUser(null); r.refresh() }}>Keluar Akun</button></div>)
  return (<form onSubmit={go} className="card p-6 mt-6 space-y-4">
    <h1 className="text-2xl font-extrabold">{mode === 'in' ? 'Masuk' : 'Daftar'} ke SIMPUL</h1>
    {mode === 'up' && <input className="inp" required placeholder="Nama lengkap" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />}
    <input className="inp" type="email" required placeholder="Email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
    <input className="inp" type="password" required minLength={6} placeholder="Kata sandi (min. 6)" value={f.pw} onChange={e => setF({ ...f, pw: e.target.value })} />
    {msg && <p className="text-sm text-rose-600">{msg}</p>}
    <button className="btn w-full" disabled={busy}>{busy ? 'Memproses…' : mode === 'in' ? 'Masuk' : 'Daftar'}</button>
    <button type="button" className="text-sm underline" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>{mode === 'in' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}</button>
  </form>)
}
