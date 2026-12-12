'use client'
import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { sb } from '@/lib/sb'
export default function Join() {
  const { code } = useParams<{ code: string }>(); const r = useRouter(); const [err, setErr] = useState('')
  useEffect(() => { (async () => {
    const s = sb(); const { data: { user } } = await s.auth.getUser(); if (!user) return r.replace(`/login?next=/join/${code}`)
    const { data, error } = await s.rpc('join_event', { p_code: code }); if (error) setErr(error.message); else r.replace('/e/' + data) })() }, [code])
  return <p className="py-16 text-center">{err ? <span className="text-rose-600">{err}</span> : 'Menggabungkan ke komunitas acara…'}</p>
}
