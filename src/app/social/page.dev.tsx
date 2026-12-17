import type { Metadata } from 'next'
import { FeedArtboard } from '@/components/social/FeedArtboard'
import { InstagramProfile, type IgOption, type IgPost, type IgProfile } from '@/components/social/InstagramProfile'
import { SocialViews } from '@/components/social/SocialViews'
import { TikTokArtboard } from '@/components/social/TikTokArtboard'
import { TikTokProfile, type TtPost } from '@/components/social/TikTokProfile'
import { FIRST_COMMENT, feed, findFeedPost, grid, slideId, type FeedPost } from '@/data/feed'
import { StoryArtboard } from '@/components/social/StoryArtboard'
import { sobreMim } from '@/data/stories'
import { tiktokFeed, tiktokGrid } from '@/data/tiktok'
import { SITE_DOMAIN } from '@/lib/site'

// The Instagram posts for review, drawn as the Instagram profile: click a post to see it as it
// will look there, with the caption and the pinned comment. A post given more than one option in
// `versions` gets a side menu to compare them. Internal: not linked from the site and not indexed.
// A switch in the warning bar on top shows the same posts as the TikTok profile (src/data/tiktok.ts).
//
// `npm run social:export` reads this page: the hidden links (posting order, Instagram and TikTok),
// the first comment and #grade.
export const metadata: Metadata = { title: 'Instagram', robots: { index: false, follow: false } }

// TODO(owner): the real Instagram handle, once the profile exists.
const profile: IgProfile = {
  handle: 'beatriztorresarquitetura',
  name: 'Beatriz Torres',
  category: 'Arquiteta',
  bio: ['Arquitetura de interiores ✦ online, para qualquer cidade', 'Escuta, medida e clareza em cada projeto', '↓ Fale comigo no WhatsApp'],
  link: SITE_DOMAIN,
  avatar: '/images/beatriz-perfil-instagram.jpg',
  // Suggested highlights (story covers); the ones with `stories` open on a click. “Projetos” and “Antes e depois” come back
  // once there are about three finished projects with photos.
  highlights: [
    {
      label: 'Sobre mim',
      src: '/images/beatriz-retrato-2026.jpg',
      stories: sobreMim.map((s) => ({ slug: s.slug, node: <StoryArtboard story={s} id={`post-${s.slug}`} /> })),
    },
    { label: 'Como funciona', src: '/images/beatriz-obra.jpg' },
  ],
}

/** The version in src/data/feed.ts, with download ids. */
function current(post: FeedPost): IgOption {
  return {
    key: 'atual',
    name: 'Atual',
    note: 'A que está no feed',
    slides: post.slides.map((_, i) => <FeedArtboard key={i} post={post} index={i} id={`post-${slideId(post, i)}`} />),
    downloads: post.slides.map((_, i) => slideId(post, i)),
  }
}

/** Extra versions to compare, by post slug. Empty when every post is decided. */
const versions: Record<string, IgOption[]> = {}

function toIg(post: FeedPost): IgPost {
  return {
    slug: post.slug,
    order: post.order,
    label: post.label,
    caption: post.caption,
    options: [current(post), ...(versions[post.slug] ?? [])],
  }
}

/** A post redrawn at 9:16 for TikTok, with download ids. */
function toTikTok(post: FeedPost): TtPost {
  return {
    slug: post.slug,
    order: post.order,
    label: post.label,
    caption: post.caption,
    slides: post.slides.map((_, i) => <TikTokArtboard key={i} post={post} index={i} id={`post-tiktok-${slideId(post, i)}`} />),
    downloads: post.slides.map((_, i) => `tiktok-${slideId(post, i)}`),
  }
}

export default function SocialIndexPage() {
  const posts = grid.flat().map((slug) => toIg(findFeedPost(slug)!))
  return (
    <div data-no-zoom>
      <SocialViews
        instagram={<InstagramProfile posts={posts} profile={profile} firstComment={FIRST_COMMENT} />}
        tiktok={
          <TikTokProfile
            posts={tiktokGrid.map(toTikTok)}
            profile={{ handle: profile.handle, name: profile.name, bio: profile.bio, link: profile.link, avatar: profile.avatar }}
            firstComment={FIRST_COMMENT}
          />
        }
      />
      {/* For the export script: the posts in posting order and the pinned comment. */}
      <nav className="sr-only" aria-hidden>
        {feed.map((p) => (
          <a key={p.slug} data-post href={`/social/${p.slug}`} tabIndex={-1}>
            {p.label}
          </a>
        ))}
        {tiktokFeed.map((p) => (
          <a key={p.slug} data-tiktok-post href={`/social/tiktok/${p.slug}`} tabIndex={-1}>
            {p.label}
          </a>
        ))}
        <p data-comment>{FIRST_COMMENT}</p>
      </nav>
    </div>
  )
}
