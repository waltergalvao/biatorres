import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { FeedArtboard } from '@/components/social/FeedArtboard'
import { DownloadPost } from '@/components/social/DownloadPosts'
import { feed, findFeedPost, slideId } from '@/data/feed'

// One post at its real size: every slide of a carousel, stacked, and the caption.
// `npm run social:export` screenshots each [data-artboard] here and saves it under the
// [data-file] name. Internal: not linked from the site and not indexed.
export const metadata: Metadata = { title: 'Post', robots: { index: false, follow: false } }

export function generateStaticParams() {
  return feed.map((p) => ({ slug: p.slug }))
}

const pad = (n: number) => String(n).padStart(2, '0')

export default function SocialPostPage({ params }: { params: { slug: string } }) {
  const post = findFeedPost(params.slug)
  if (!post) notFound()
  const base = `${pad(post.order)}-${post.slug}`
  return (
    <div data-no-zoom className="min-h-screen bg-sand-deep p-10">
      <div className="mx-auto mb-6 flex max-w-[1080px] items-center justify-between gap-4">
        <Link href="/social" className="link-draw text-[15px]">
          ← Todos os posts
        </Link>
        <p className="font-display text-[22px] text-ink">
          {post.order}º · {post.label}
        </p>
      </div>
      <div className="flex flex-col items-center gap-10">
        {post.slides.map((_, i) => (
          <div key={i} data-file={post.slides.length > 1 ? `${base}/${i + 1}.png` : `${base}.png`}>
            <FeedArtboard post={post} index={i} id={`post-${slideId(post, i)}`} />
            <DownloadPost slug={slideId(post, i)} className="mt-3" />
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
