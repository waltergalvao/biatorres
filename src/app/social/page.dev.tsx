import type { Metadata } from 'next'
import Link from 'next/link'
import { FeedArtboard } from '@/components/social/FeedArtboard'
import { DownloadAll, DownloadPost } from '@/components/social/DownloadPosts'
import { POST_SIZE } from '@/data/social'
import { FIRST_COMMENT, feed, findFeedPost, grid, slideId } from '@/data/feed'

// The first nine Instagram posts for review: the profile grid as it will look, then each post
// in posting order with its slides, its caption and download buttons. Internal: not linked from
// the site and not indexed.
export const metadata: Metadata = { title: 'Posts', robots: { index: false, follow: false } }

const SCALE = 0.3
/** The profile grid shows each post cropped to 3:4. */
const TILE = { width: 300, height: 400 }
const TILE_SCALE = TILE.height / POST_SIZE.height

const allSlides = feed.flatMap((post) => post.slides.map((_, i) => slideId(post, i)))

export default function SocialIndexPage() {
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep px-6 py-12 md:px-12">
      <p className="eyebrow">Interno</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-display-sm text-ink">Os 9 primeiros posts do Instagram</h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
            {POST_SIZE.width}×{POST_SIZE.height} px (4:5). Publique na ordem numerada: o Instagram põe o post mais novo no alto à
            esquerda, então o último a sair é o primeiro da grade.
          </p>
        </div>
        <DownloadAll slugs={allSlides} />
      </div>

      {/* The phone goes in the first comment of every post, pinned, and not in the images. */}
      <div className="mt-8 max-w-[640px] rounded-[16px] bg-paper p-6">
        <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-clay">Primeiro comentário, fixado em todos os posts</p>
        <p data-comment className="mt-3 text-[15px] leading-relaxed text-ink">
          {FIRST_COMMENT}
        </p>
      </div>

      {/* The grid as it looks on the profile once all nine are out. */}
      <section className="mt-12">
        <h2 className="font-display text-[26px] text-ink">A grade do perfil</h2>
        <div id="grade" className="mt-5 inline-grid grid-cols-3 gap-[3px] bg-white p-[3px]">
          {grid.flat().map((slug) => {
            const post = findFeedPost(slug)!
            return (
              <div key={slug} className="relative overflow-hidden" style={TILE}>
                <div
                  className="absolute top-0"
                  style={{
                    left: (TILE.width - POST_SIZE.width * TILE_SCALE) / 2,
                    transform: `scale(${TILE_SCALE})`,
                    transformOrigin: 'top left',
                  }}
                >
                  <FeedArtboard post={post} index={0} />
                </div>
                <span className="absolute bottom-2 right-2 rounded-full bg-ink/80 px-2.5 py-1 text-[12px] font-semibold text-linen">
                  {post.order}º
                </span>
              </div>
            )
          })}
        </div>
      </section>

      {/* Each post in posting order. */}
      <ol className="mt-16 space-y-16">
        {feed.map((post) => (
          <li key={post.slug}>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="font-display text-[26px] text-ink">
                {post.order}º · {post.label}
              </h2>
              <p className="text-[14px] text-ink-soft">
                {post.slides.length > 1 ? `Carrossel de ${post.slides.length} imagens` : 'Imagem única'} ·{' '}
                <Link data-post href={`/social/${post.slug}`} className="link-draw">
                  ver no tamanho real
                </Link>
              </p>
            </div>
            <ul className="mt-5 flex gap-5 overflow-x-auto pb-4">
              {post.slides.map((_, i) => (
                <li key={i} className="shrink-0">
                  <div
                    className="overflow-hidden rounded-[10px] shadow-[0_20px_40px_-24px_rgb(var(--color-ink)/0.6)]"
                    style={{ width: POST_SIZE.width * SCALE, height: POST_SIZE.height * SCALE }}
                  >
                    {/* Full-size artboard, scaled down for the preview; the download captures it at 1080×1350. */}
                    <div style={{ transform: `scale(${SCALE})`, transformOrigin: 'top left' }}>
                      <FeedArtboard post={post} index={i} id={`post-${slideId(post, i)}`} />
                    </div>
                  </div>
                  <DownloadPost slug={slideId(post, i)} className="mt-3" />
                </li>
              ))}
            </ul>
            <div className="mt-4 max-w-[640px] rounded-[16px] bg-paper p-6">
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-clay">Legenda</p>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-ink">{post.caption}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
