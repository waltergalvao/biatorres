import type { Metadata } from 'next'
import Link from 'next/link'
import { OiPost } from '@/components/social/OiPost'

// “Oi, eu sou a Beatriz” at its real size, in a [data-file] wrapper so it can be screenshotted to
// PNG. Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Oi, eu sou a Beatriz', robots: { index: false, follow: false } }

export default function OiPage() {
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep p-10">
      <div className="mx-auto mb-6 flex max-w-[1080px] items-center justify-between gap-4">
        <Link href="/social/apresentacao" className="link-draw text-[15px]">
          ← Todas as versões
        </Link>
        <p className="font-display text-[22px] text-ink">Oi, eu sou a Beatriz</p>
      </div>
      <div className="flex justify-center">
        <div data-file="oi-eu-sou-a-beatriz.png">
          <OiPost />
        </div>
      </div>
    </div>
  )
}
