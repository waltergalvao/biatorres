// The same posts as the Instagram feed (src/data/feed.ts), redrawn for TikTok at 1080×1920 (9:16)
// by src/components/social/TikTokArtboard.tsx. Same slides, captions and posting order, with one
// change: the welcome row is a photo split across three posts, which TikTok cannot show, so only
// its centre post (oi-beatriz) goes out, as one image.
//
// Rendered at /social (TikTok view) and /social/tiktok/[slug] (real size, for export).

import { feed, type FeedPost } from './feed'

export const TIKTOK_SIZE = { width: 1080, height: 1920 } as const

/**
 * Where TikTok draws over a photo post, in px of the 1080×1920 image: the tabs at the top, the
 * like/comment/share column on the right, the handle and caption at the bottom. Text and anything
 * that matters stays inside; photos still run full bleed under them.
 */
export const TIKTOK_SAFE = { top: 160, right: 140, bottom: 380, left: 64 } as const

/** Left out on TikTok: the two side posts of the welcome row. */
const skip = new Set(['oi-tetos', 'oi-escuta'])

/** The TikTok posts in posting order, renumbered from 1. */
export const tiktokFeed: FeedPost[] = feed.filter((p) => !skip.has(p.slug)).map((p, i) => ({ ...p, order: i + 1 }))

/** The profile grid: newest first. */
export const tiktokGrid: FeedPost[] = [...tiktokFeed].reverse()

export const findTikTokPost = (slug: string) => tiktokFeed.find((p) => p.slug === slug)
