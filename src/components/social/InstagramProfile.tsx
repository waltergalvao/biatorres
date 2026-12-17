'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import Image from 'next/image'
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Compass,
  Film,
  Grid3x3,
  Heart,
  House,
  Instagram,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Search,
  Send,
  Settings,
  SquarePlus,
  SquareUserRound,
  X,
} from 'lucide-react'
import { DownloadPost } from './DownloadPosts'
import { StoryViewer, type IgStory } from './StoryViewer'

/**
 * The /social review page drawn as the Instagram profile on a computer: the grid cropped to 3:4,
 * and a click opens the post the way Instagram does (carousel on the left, caption and the pinned
 * comment on the right). Posts with versions get a side menu; the chosen version shows in the post
 * and in the grid, and is remembered in this browser.
 *
 * The artboards are rendered on the server and arrive here as nodes, at their real 1080 × 1350.
 */

const W = 1080
const H = 1350

/** One version of a post. The first option of each post is the one in src/data/feed.ts. */
export type IgOption = {
  key: string
  name: string
  note?: string
  /** Its own caption, when the version changes the text too. */
  caption?: string
  /** Options that share a group switch together on every post that has them (a row banner). */
  group?: string
  slides: ReactNode[]
  /** Ids for the PNG download, one per slide; only the version in feed.ts has them. */
  downloads?: string[]
}

export type IgPost = { slug: string; order: number; label: string; caption: string; options: IgOption[] }

export type IgProfile = {
  handle: string
  name: string
  category: string
  bio: string[]
  link: string
  avatar: string
  /** With `stories`, a click on the cover opens them. */
  highlights: { label: string; src: string; stories?: IgStory[] }[]
}

const STORAGE = 'social-variacoes'
const BLUE = '#0095f6'
const font = { fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' }

/** A 1080 × 1350 artboard scaled into a box, cropped to the box. */
function Scaled({ node, width, height }: { node: ReactNode; width: number; height: number }) {
  const scale = Math.max(width / W, height / H)
  return (
    <div className="relative overflow-hidden" style={{ width, height }}>
      <div className="absolute top-0" style={{ left: (width - W * scale) / 2, width: W, height: H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        {node}
      </div>
    </div>
  )
}

/** Instagram's "more than one photo" mark. */
function CarouselMark() {
  return (
    <svg aria-label="Carrossel" viewBox="0 0 48 48" className="h-[22px] w-[22px] drop-shadow-[0_0_2px_rgba(0,0,0,0.5)]" fill="white">
      <path d="M34.8 29.7V11c0-2.9-2.3-5.2-5.2-5.2H11c-2.9 0-5.2 2.3-5.2 5.2v18.7c0 2.9 2.3 5.2 5.2 5.2h18.7c2.8-.1 5.1-2.4 5.1-5.2zM39.2 15v16.1c0 4.5-3.7 8.2-8.2 8.2H14.9c-.6 0-.9.7-.5 1.1 1 1.1 2.4 1.8 4.1 1.8h13.4c5.7 0 10.3-4.6 10.3-10.3V18.5c0-1.6-.7-3.1-1.8-4.1-.5-.4-1.2 0-1.2.6z" />
    </svg>
  )
}

/** Caption text with hashtags in Instagram's link colour. */
function Caption({ text }: { text: string }) {
  return (
    <>
      {text.split(/(#[0-9A-Za-zÀ-ÿ_]+)/).map((part, i) =>
        part.startsWith('#') ? (
          <span key={i} style={{ color: '#00376b' }}>
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

function Avatar({ src, size, ring }: { src: string; size: number; ring?: boolean }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full"
      style={{
        width: size + (ring ? 8 : 0),
        height: size + (ring ? 8 : 0),
        background: ring ? 'linear-gradient(45deg, #f9ce34, #ee2a7b, #6228d7)' : undefined,
      }}
    >
      <span className="relative block overflow-hidden rounded-full border-2 border-white bg-neutral-200" style={{ width: size + (ring ? 4 : 0), height: size + (ring ? 4 : 0) }}>
        <Image src={src} alt="" fill unoptimized sizes={`${size}px`} className="object-cover" />
      </span>
    </span>
  )
}

function useViewport() {
  const [vp, setVp] = useState({ w: 1440, h: 900 })
  useEffect(() => {
    // The warning bar on /social (SocialViews) takes --sim-bar off the top.
    const bar = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sim-bar')) || 0
    const read = () => setVp({ w: document.documentElement.clientWidth, h: window.innerHeight - bar() })
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  return vp
}

export function InstagramProfile({ posts, profile, firstComment }: { posts: IgPost[]; profile: IgProfile; firstComment: string }) {
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const [open, setOpen] = useState<number | null>(null)
  const [slide, setSlide] = useState(0)
  const [showOrder, setShowOrder] = useState(false)
  const [highlight, setHighlight] = useState<number | null>(null)
  const closeHighlight = useCallback(() => setHighlight(null), [])
  const vp = useViewport()

  useEffect(() => {
    try {
      setChosen(JSON.parse(localStorage.getItem(STORAGE) ?? '{}'))
    } catch {}
    // /social?post=<slug> opens straight on that post.
    const i = posts.findIndex((p) => p.slug === new URLSearchParams(window.location.search).get('post'))
    if (i >= 0) setOpen(i)
    // Only on load.
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const optionOf = useCallback(
    (post: IgPost) => post.options.find((o) => o.key === chosen[post.slug]) ?? post.options[0],
    [chosen],
  )

  const choose = (post: IgPost, option: IgOption) => {
    const next = { ...chosen, [post.slug]: option.key }
    // A row banner changes as a whole: every post with the same group gets the same version.
    if (option.group)
      for (const p of posts) if (p.options.some((o) => o.key === option.key && o.group === option.group)) next[p.slug] = option.key
    setChosen(next)
    localStorage.setItem(STORAGE, JSON.stringify(next))
    setSlide(0)
  }

  const current = open === null ? null : posts[open]
  const option = current ? optionOf(current) : null
  const slides = option?.slides ?? []

  const go = useCallback(
    (to: number | null) => {
      setOpen(to)
      setSlide(0)
    },
    [setOpen],
  )

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') go(null)
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(s + 1, slides.length - 1))
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(s - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, slides.length, go])

  // Like Instagram: under 1264 px the left menu is only icons, and the grid shrinks to fit.
  const compact = vp.w < 1264
  const gridW = Math.min(935, vp.w - (compact ? 72 : 244) - 32)
  const tileW = Math.floor((gridW - 8) / 3)
  const tileH = Math.round((tileW * 4) / 3)

  // The post box: media at 4:5 on the left, the caption panel on the right, and room for the versions menu.
  const panelW = compact ? 340 : 405
  const hasVersions = (current?.options.length ?? 0) > 1
  const side = hasVersions ? 260 : 0
  const mediaH = Math.floor(Math.max(360, Math.min(vp.h - 72, (vp.w - panelW - side - (compact ? 130 : 220)) / 0.8, 1000)))
  const mediaW = Math.floor(mediaH * 0.8)

  const versionsCount = useMemo(() => posts.filter((p) => p.options.length > 1).length, [posts])

  return (
    <div className="flex min-h-screen bg-white text-black" style={font}>
      {/* Instagram's left menu. Only the review options at the bottom do something. */}
      <aside
        style={{ top: 'var(--sim-bar, 0px)', height: 'calc(100vh - var(--sim-bar, 0px))' }}
        className={`sticky flex ${compact ? 'w-[72px] px-2' : 'w-[244px] px-3'} shrink-0 flex-col border-r border-[#dbdbdb] pb-5 pt-8`}>
        <div className="mb-8 flex items-center gap-3 px-3">
          <Instagram size={26} strokeWidth={1.8} />
          {!compact && <span className="text-[15px] font-semibold">Prévia do perfil</span>}
        </div>
        <nav className="flex flex-col gap-1 text-[16px]">
          {[
            [House, 'Página inicial'],
            [Search, 'Pesquisa'],
            [Compass, 'Explorar'],
            [Film, 'Reels'],
            [Send, 'Mensagens'],
            [Heart, 'Notificações'],
            [SquarePlus, 'Criar'],
          ].map(([Icon, label]) => {
            const I = Icon as typeof House
            return (
              <span key={label as string} className="flex items-center gap-4 rounded-lg px-3 py-3 text-black/80">
                <I size={26} strokeWidth={1.8} />
                {!compact && (label as string)}
              </span>
            )
          })}
          <span className="flex items-center gap-4 rounded-lg px-3 py-3 font-bold">
            <Avatar src={profile.avatar} size={26} />
            {!compact && 'Perfil'}
          </span>
        </nav>
        <div className={`mt-auto space-y-3 rounded-xl bg-[#fafafa] text-[#737373] ${compact ? 'p-2 text-[11px]' : 'p-3 text-[13px]'}`}>
          {!compact && <p className="font-semibold text-black">Revisão</p>}
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" aria-label="Mostrar a ordem de postagem" checked={showOrder} onChange={(e) => setShowOrder(e.target.checked)} />
            {compact ? '1º' : 'Mostrar a ordem de postagem'}
          </label>
          {!compact && versionsCount > 0 && <p>
            {versionsCount} posts têm variações: clique neles e escolha no menu ao lado. A escolha fica salva neste navegador.
          </p>}
          {versionsCount > 0 && Object.keys(chosen).length > 0 && (
            <button
              type="button"
              className="font-semibold"
              style={{ color: BLUE }}
              onClick={() => {
                setChosen({})
                localStorage.removeItem(STORAGE)
              }}
            >
              Voltar tudo para a versão atual
            </button>
          )}
        </div>
        <span className="mt-3 flex items-center gap-4 px-3 py-2 text-[16px] text-black/80">
          <Menu size={26} strokeWidth={1.8} />
          {!compact && 'Mais'}
        </span>
      </aside>

      <main className="flex-1 overflow-x-auto">
        <div className="mx-auto pt-[30px]" style={{ width: gridW }}>
          {/* Profile header */}
          <header className="mb-11 flex items-start">
            <div className="flex w-[291px] justify-center">
              <Avatar src={profile.avatar} size={150} ring />
            </div>
            <section className="flex-1 pt-1">
              <div className="flex items-center gap-2">
                <h1 className="mr-3 text-[20px]">{profile.handle}</h1>
                <span className="rounded-lg bg-[#efefef] px-4 py-[7px] text-[14px] font-semibold">Editar perfil</span>
                <span className="rounded-lg bg-[#efefef] px-4 py-[7px] text-[14px] font-semibold">Ver arquivo</span>
                <Settings size={24} strokeWidth={1.8} className="ml-2" />
              </div>
              <ul className="mt-5 flex gap-10 text-[16px]">
                <li>
                  <b className="font-semibold">{posts.length}</b> publicações
                </li>
                <li>
                  <b className="font-semibold">—</b> seguidores
                </li>
                <li>
                  <b className="font-semibold">—</b> seguindo
                </li>
              </ul>
              <div className="mt-5 text-[14px] leading-[18px]">
                <p className="font-semibold">{profile.name}</p>
                <p className="text-[#737373]">{profile.category}</p>
                {profile.bio.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p className="mt-0.5 font-semibold" style={{ color: '#00376b' }}>
                  {profile.link}
                </p>
              </div>
            </section>
          </header>

          {/* Highlights */}
          <ul className="mb-11 flex gap-[42px] px-[46px]">
            {profile.highlights.map((h, i) => (
              <li key={h.label}>
                <button type="button" disabled={!h.stories} onClick={() => setHighlight(i)} className="flex w-[87px] flex-col items-center gap-2">
                  <span className="rounded-full border border-[#dbdbdb] p-[3px]">
                    <span className="relative block h-[77px] w-[77px] overflow-hidden rounded-full bg-neutral-100">
                      <Image src={h.src} alt="" fill unoptimized sizes="77px" className="object-cover" />
                    </span>
                  </span>
                  <span className="text-[12px] font-semibold">{h.label}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* Tabs */}
          <div className="flex justify-center gap-[60px] border-t border-[#dbdbdb] text-[12px] font-semibold uppercase tracking-[1px]">
            <span className="-mt-px flex h-[52px] items-center gap-1.5 border-t border-black">
              <Grid3x3 size={12} strokeWidth={2.5} /> Publicações
            </span>
            <span className="flex h-[52px] items-center gap-1.5 text-[#737373]">
              <Clapperboard size={12} strokeWidth={2.5} /> Reels
            </span>
            <span className="flex h-[52px] items-center gap-1.5 text-[#737373]">
              <SquareUserRound size={12} strokeWidth={2.5} /> Marcados
            </span>
          </div>

          {/* The grid, newest first, cropped to 3:4 like the profile shows it. */}
          <div id="grade" className="grid grid-cols-3 gap-1 bg-white pb-16">
            {posts.map((post, i) => {
              const o = optionOf(post)
              return (
                <button
                  key={post.slug}
                  type="button"
                  onClick={() => go(i)}
                  className="group relative block overflow-hidden bg-neutral-100 text-left"
                  style={{ width: tileW, height: tileH }}
                  aria-label={`Abrir ${post.label}`}
                >
                  <Scaled node={o.slides[0]} width={tileW} height={tileH} />
                  <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/25" />
                  {o.slides.length > 1 && (
                    <span className="absolute right-2 top-2">
                      <CarouselMark />
                    </span>
                  )}
                  {post.options.length > 1 && (
                    <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {post.options.length} versões
                    </span>
                  )}
                  {showOrder && (
                    <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-semibold text-white">{post.order}º</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </main>

      {highlight !== null && profile.highlights[highlight].stories && (
        <StoryViewer
          label={profile.highlights[highlight].label}
          stories={profile.highlights[highlight].stories!}
          handle={profile.handle}
          avatar={profile.avatar}
          viewportHeight={vp.h}
          onClose={closeHighlight}
        />
      )}

      {/* The post, opened */}
      {current && option && (
        <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-6 bg-black/65" style={{ top: 'var(--sim-bar, 0px)' }} onClick={() => go(null)}>
          <button type="button" aria-label="Fechar" className="absolute right-4 top-4 text-white" onClick={() => go(null)}>
            <X size={30} strokeWidth={2} />
          </button>
          {open! > 0 && (
            <button
              type="button"
              aria-label="Post anterior"
              className="absolute left-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black"
              onClick={(e) => {
                e.stopPropagation()
                go(open! - 1)
              }}
            >
              <ChevronLeft size={20} />
            </button>
          )}
          {open! < posts.length - 1 && (
            <button
              type="button"
              aria-label="Próximo post"
              className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black"
              onClick={(e) => {
                e.stopPropagation()
                go(open! + 1)
              }}
            >
              <ChevronRight size={20} />
            </button>
          )}

          {/* Versions menu, only for posts that have them. */}
          {hasVersions && (
            <aside
              className="flex max-h-[calc(100vh-72px)] w-[240px] shrink-0 flex-col overflow-hidden rounded-xl bg-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="border-b border-[#dbdbdb] px-4 py-3">
                <p className="text-[15px] font-semibold">Variações</p>
                <p className="mt-0.5 text-[12px] text-[#737373]">A escolhida aparece no post e na grade.</p>
              </div>
              <ul className="flex-1 overflow-y-auto p-2">
                {current.options.map((o) => {
                  const active = o.key === option.key
                  return (
                    <li key={o.key}>
                      <button
                        type="button"
                        onClick={() => choose(current, o)}
                        className={`flex w-full items-center gap-3 rounded-lg p-2 text-left ${active ? 'bg-[#efefef]' : 'hover:bg-[#fafafa]'}`}
                      >
                        <span className="shrink-0 overflow-hidden rounded-[4px]" style={{ outline: active ? `2px solid ${BLUE}` : undefined }}>
                          <Scaled node={o.slides[0]} width={56} height={70} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold leading-tight">{o.name}</span>
                          {o.note && <span className="mt-0.5 block text-[12px] leading-tight text-[#737373]">{o.note}</span>}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </aside>
          )}

          <div className="flex overflow-hidden rounded-r-[4px] bg-white" style={{ height: mediaH }} onClick={(e) => e.stopPropagation()}>
            {/* Media */}
            <div className="relative bg-black" style={{ width: mediaW, height: mediaH }}>
              <Scaled node={slides[slide]} width={mediaW} height={mediaH} />
              {slide > 0 && (
                <button
                  type="button"
                  aria-label="Anterior"
                  onClick={() => setSlide(slide - 1)}
                  className="absolute left-3 top-1/2 flex h-[26px] w-[26px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black"
                >
                  <ChevronLeft size={18} />
                </button>
              )}
              {slide < slides.length - 1 && (
                <button
                  type="button"
                  aria-label="Próxima"
                  onClick={() => setSlide(slide + 1)}
                  className="absolute right-3 top-1/2 flex h-[26px] w-[26px] -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-black"
                >
                  <ChevronRight size={18} />
                </button>
              )}
              {slides.length > 1 && (
                <div className="absolute inset-x-0 bottom-4 flex justify-center gap-1">
                  {slides.map((_, i) => (
                    <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: i === slide ? BLUE : 'rgba(255,255,255,0.5)' }} />
                  ))}
                </div>
              )}
            </div>

            {/* Panel */}
            <div style={{ width: panelW }} className="flex shrink-0 flex-col border-l border-[#efefef]">
              <div className="flex items-center gap-3 border-b border-[#efefef] px-4 py-3.5">
                <Avatar src={profile.avatar} size={32} ring />
                <span className="text-[14px] font-semibold">{profile.handle}</span>
                <MoreHorizontal size={22} className="ml-auto" />
              </div>
              <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 text-[14px] leading-[18px]">
                <div className="flex gap-3">
                  <Avatar src={profile.avatar} size={32} ring />
                  <div className="min-w-0">
                    <p className="whitespace-pre-line">
                      <b className="mr-1 font-semibold">{profile.handle}</b>
                      <Caption text={option?.caption ?? current.caption} />
                    </p>
                    <p className="mt-3 text-[12px] text-[#737373]">
                      {current.order}º post · {option.name}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Avatar src={profile.avatar} size={32} />
                  <div className="min-w-0">
                    <p>
                      <b className="mr-1 font-semibold">{profile.handle}</b>
                      {firstComment}
                    </p>
                    <p className="mt-2 text-[12px] font-semibold text-[#737373]">Fixado</p>
                  </div>
                </div>
              </div>
              <div className="border-t border-[#efefef] px-4 pb-3 pt-2">
                <div className="flex items-center gap-4 py-1.5">
                  <Heart size={24} strokeWidth={1.8} />
                  <MessageCircle size={24} strokeWidth={1.8} className="-scale-x-100" />
                  <Send size={24} strokeWidth={1.8} />
                  <Bookmark size={24} strokeWidth={1.8} className="ml-auto" />
                </div>
                <p className="text-[14px] font-semibold">Seja o primeiro a curtir</p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.2px] text-[#737373]">
                  {slides.length > 1 ? `Imagem ${slide + 1} de ${slides.length}` : 'Imagem única'}
                </p>
                {option.downloads?.[slide] && <DownloadPost slug={option.downloads[slide]} className="mt-3 w-full justify-center" />}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
