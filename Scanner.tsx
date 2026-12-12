'use client'
import { useEffect, useRef, useState } from 'react'
export default function Scanner({ onCode }: { onCode: (c: string) => void }) {
  const v = useRef<HTMLVideoElement>(null); const [on, setOn] = useState(false); const [err, setErr] = useState('')
  useEffect(() => {
    if (!on) return; let stop = false; let stream: MediaStream | undefined
    ;(async () => { try {
      const BD = (window as any).BarcodeDetector; if (!BD) throw new Error('Pemindai QR tidak didukung browser ini — masukkan kode manual.')
      const det = new BD({ formats: ['qr_code'] })
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); v.current!.srcObject = stream; await v.current!.play()
      while (!stop) { const r = await det.detect(v.current!); if (r[0]) { onCode(String(r[0].rawValue).split('/').pop()!.trim()); setOn(false); break } await new Promise(x => setTimeout(x, 300)) }
    } catch (e: any) { setErr(e.message || 'Kamera tidak dapat dibuka'); setOn(false) } })()
    return () => { stop = true; stream?.getTracks().forEach(t => t.stop()) }
  }, [on])
  return (<div className="space-y-2"><button type="button" className="w-full py-3 rounded-2xl bg-purple-100 font-bold text-sm" onClick={() => { setErr(''); setOn(!on) }}>{on ? 'Tutup kamera' : '📷 Scan QR Code Acara'}</button>
    {on && <video ref={v} className="w-full rounded-2xl bg-black" playsInline muted />}{err && <p className="text-xs text-rose-600">{err}</p>}</div>)
}
