import './globals.css'
import Link from 'next/link'
export const metadata = { title: 'SIMPUL — Lost & Found Komunitas Event' }
export default function L({ children }: { children: React.ReactNode }) {
  return (<html lang="id"><head><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&display=swap" rel="stylesheet" /></head>
    <body><header className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between"><Link href="/" className="text-2xl font-extrabold text-[#3B2D66]">simpul</Link><Link href="/akun" className="text-sm font-bold">Akun</Link></header>
    <main className="max-w-3xl mx-auto px-4 pb-16">{children}</main></body></html>)
}
