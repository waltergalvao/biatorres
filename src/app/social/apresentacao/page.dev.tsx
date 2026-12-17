import type { Metadata } from 'next'
import Link from 'next/link'
import { IntroTile, introVariants } from '@/components/social/IntroVariants'
import { POST_SIZE } from '@/data/social'

// Four versions of the welcome row of the grid (hello · portrait · how I work), side by side, to
// choose one. Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Apresentação', robots: { index: false, follow: false } }

/** The profile grid shows each post cropped to 3:4. */
const TILE = { width: 300, height: 400 }
const TILE_SCALE = TILE.height / POST_SIZE.height
const SCALE = 0.29
const INDEXES = [0, 1, 2] as const

export default function ApresentacaoPage() {
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep px-6 py-12 md:px-12">
      <p className="eyebrow">Interno</p>
      <h1 className="mt-3 font-display text-display-sm text-ink">A fileira de apresentação: 4 versões</h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
        Os três posts “Olá”, “Retrato” e “Como eu projeto”, em quatro linguagens diferentes. Cada versão aparece como fica na grade do
        perfil e, embaixo, post a post.
      </p>

      <ol className="mt-12 space-y-20">
        {introVariants.map((v) => (
          <li key={v.slug} id={`versao-${v.slug}`} data-variant={v.slug} className="max-w-[1060px] rounded-[20px] bg-linen p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-display text-[34px] leading-none text-ink">
                {v.n} · {v.name}
              </h2>
              <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-clay">{v.mood}</p>
            </div>
            <p className="mt-4 max-w-[760px] text-[16px] leading-relaxed text-ink">{v.idea}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-8 gap-y-3 text-[14px] text-ink-soft">
              <p>
                <span className="font-semibold text-ink">Fontes:</span> {v.fonts}
              </p>
              <ul className="flex flex-wrap items-center gap-3">
                {v.palette.map((c) => (
                  <li key={c.hex} className="flex items-center gap-2">
                    <span className="h-5 w-5 rounded-full border border-ink/15" style={{ background: c.hex }} />
                    {c.name}
                  </li>
                ))}
              </ul>
            </div>

            {/* The row as it looks in the profile grid. */}
            <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.18em] text-ink-soft">Na grade do perfil</p>
            <div className="mt-3 inline-grid grid-cols-3 gap-[3px] bg-white p-[3px]">
              {INDEXES.map((i) => (
                <div key={i} className="relative overflow-hidden" style={TILE}>
                  <div
                    className="absolute top-0"
                    style={{ left: (TILE.width - POST_SIZE.width * TILE_SCALE) / 2, transform: `scale(${TILE_SCALE})`, transformOrigin: 'top left' }}
                  >
                    <IntroTile variant={v.slug} index={i} />
                  </div>
                </div>
              ))}
            </div>

            {/* Each post whole, as it opens. */}
            <p className="mt-8 text-[12px] font-semibold uppercase tracking-[0.18em] text-ink-soft">Post a post · 1080×1350</p>
            <ul className="mt-3 flex flex-wrap gap-4">
              {INDEXES.map((i) => (
                <li key={i}>
                  <div className="overflow-hidden rounded-[8px]" style={{ width: POST_SIZE.width * SCALE, height: POST_SIZE.height * SCALE }}>
                    <div style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left' }}>
                      <IntroTile variant={v.slug} index={i} />
                    </div>
                  </div>
                  <p className="mt-2 text-[13px] text-ink-soft">{['Olá', 'Retrato', 'Como eu projeto'][i]}</p>
                </li>
              ))}
            </ul>
            <Link data-variant-link href={`/social/apresentacao/${v.slug}`} className="link-draw mt-4 inline-block text-[14px]">
              ver no tamanho real
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
