import type { Metadata } from 'next'
import Link from 'next/link'
import { OiSugestao, oiSugestoes } from '@/components/social/OiSugestoes'

// The three suggested takes on “Oi, eu sou a Beatriz”, at real size, each in a [data-file] wrapper
// so it can be screenshotted to PNG. Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Oi, eu sou a Beatriz: sugestões', robots: { index: false, follow: false } }

export default function OiSugestoesPage() {
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep p-10">
      <div className="mx-auto mb-8 flex max-w-[1080px] items-center justify-between gap-4">
        <Link href="/social/apresentacao/oi" className="link-draw text-[15px]">
          ← O post atual
        </Link>
        <p className="font-display text-[22px] text-ink">Oi, eu sou a Beatriz: 3 sugestões</p>
      </div>
      <div className="flex flex-col items-center gap-16">
        {oiSugestoes.map((s) => (
          <section key={s.slug} className="w-[1080px]">
            <h2 className="font-display text-[28px] text-ink">
              {s.n}. {s.name}
            </h2>
            <p className="mb-4 mt-1 max-w-[760px] text-[16px] text-ink/75">{s.idea}</p>
            <div data-file={`oi-sugestao-${s.n}-${s.slug}.png`}>
              <OiSugestao slug={s.slug} />
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
