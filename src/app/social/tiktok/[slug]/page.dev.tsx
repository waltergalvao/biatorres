import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { TikTokArtboard } from '@/components/social/TikTokArtboard'
import { DownloadPost } from '@/components/social/DownloadPosts'
import { slideId } from '@/data/feed'
import { findTikTokPost, tiktokFeed } from '@/data/tiktok'

// One TikTok post at its real size (1080×1920): every slide, stacked, and the caption.
// `npm run social:export` screenshots each [data-artboard] here into social-export/tiktok/.
// Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Post TikTok', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return tiktokFeed.map((p) => ({ slug: p.slug }))
}

const pad = (n: number) => String(n).padStart(2, '0')

export default function TikTokPostPage({ params }: { params: { slug: string } }) {
  const post = findTikTokPost(params.slug)
  if (!post) notFound()
  const base = `${pad(post.order)}-${post.slug}`
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep p-10">
      <div className="mx-auto mb-6 flex max-w-[1080px] items-center justify-between gap-4">
        <Link href="/social?view=tiktok" className="link-draw text-[15px]">
          ← Todos os posts
        </Link>
        <p className="font-display text-[22px] text-ink">
          TikTok · {post.order}º · {post.label}
        </p>
      </div>
      <div className="flex flex-col items-center gap-10">
        {post.slides.map((_, i) => (
          <div key={i} data-file={post.slides.length > 1 ? `${base}/${i + 1}.png` : `${base}.png`}>
            <TikTokArtboard post={post} index={i} id={`post-tiktok-${slideId(post, i)}`} />
            <DownloadPost slug={`tiktok-${slideId(post, i)}`} className="mt-3" />
          </div>
        ))}
        <div className="w-[1080px] rounded-[16px] bg-paper p-8">
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-clay">Legenda</p>
          <p data-caption className="mt-3 whitespace-pre-line text-[17px] leading-relaxed text-ink">
            {post.caption}
          </p>
        </div>
      </div>
    </div>
  )
}
