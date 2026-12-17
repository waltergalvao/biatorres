import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { IntroTile, findIntroVariant, introVariants } from '@/components/social/IntroVariants'

// One version of the welcome row at its real size, the three posts stacked, each in a [data-file]
// wrapper so it can be screenshotted to PNG. Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Apresentação', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return introVariants.map((v) => ({ variant: v.slug }))
}

const NAMES = ['1-ola', '2-retrato', '3-como-eu-projeto']

export default function ApresentacaoVariantPage({ params }: { params: { variant: string } }) {
  const v = findIntroVariant(params.variant)
  if (!v) notFound()
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep p-10">
      <div className="mx-auto mb-6 flex max-w-[1080px] items-center justify-between gap-4">
        <Link href="/social/apresentacao" className="link-draw text-[15px]">
          ← Todas as versões
        </Link>
        <p className="font-display text-[22px] text-ink">
          {v.n} · {v.name}
        </p>
      </div>
      <div className="flex flex-col items-center gap-10">
        {([0, 1, 2] as const).map((i) => (
          <div key={i} data-file={`${v.n}-${v.slug}/${NAMES[i]}.png`}>
            <IntroTile variant={v.slug} index={i} />
          </div>
        ))}
      </div>
    </div>
  )
}
