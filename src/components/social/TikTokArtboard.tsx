import Image from 'next/image'
import { ArrowRight, Check } from 'lucide-react'
import { unsplash } from '@/lib/site'
import { SOCIAL_HANDLE } from '@/data/social'
import type { FeedPost, Slide } from '@/data/feed'
import { TIKTOK_SAFE, TIKTOK_SIZE } from '@/data/tiktok'
import { Eyebrow, Photo } from './FeedArtboard'
import { OiTikTok } from './OiSugestoes'
import { WhatsAppIcon } from '../WhatsAppIcon'
import { Monogram } from '../Monogram'

/**
 * One slide of a feed post redrawn for TikTok at 1080×1920 (9:16): the same photos, texts and
 * look as FeedArtboard, laid out for the taller frame. Text stays inside TIKTOK_SAFE (clear of the
 * tabs on top, the buttons on the right and the caption at the bottom); photos on full-bleed
 * slides run under them. The profile grid shows a 3:4 crop from the middle (y 240 to 1680), so
 * titles sit below y 240.
 */

const { width: W, height: H } = TIKTOK_SIZE
const S = TIKTOK_SAFE
/** Text column: from the left margin to the button column. */
const col = { left: S.left, right: S.right }
/** The footer sits just above the caption area. */
const FOOTER_BOTTOM = S.bottom + 24

export function TikTokArtboard({ post, index, id }: { post: FeedPost; index: number; id?: string }) {
  const slide = post.slides[index]
  const page = { index, total: post.slides.length, label: post.label }
  switch (slide.kind) {
    case 'service':
      return <Service slide={slide} id={id} />
    case 'oi':
      return <OiTikTok id={id} />
    case 'cover':
      return <Cover slide={slide} page={page} id={id} />
    case 'project':
      return <Project slide={slide} page={page} id={id} />
    case 'place':
      return <Place slide={slide} page={page} id={id} />
    case 'photo':
      return <PhotoSlide slide={slide} page={page} id={id} />
    case 'compare':
      return <Compare slide={slide} page={page} id={id} />
    case 'details':
      return <Details slide={slide} page={page} id={id} />
    case 'drawing':
      return <Drawing slide={slide} page={page} id={id} />
    case 'steps':
      return <Steps slide={slide} page={page} id={id} />
    case 'cta':
      return <Cta slide={slide} page={page} id={id} />
  }
}

type Page = { index: number; total: number; label: string }
type Of<K extends Slide['kind']> = Extract<Slide, { kind: K }>

/* ── Building blocks ─────────────────────────────────────────────────────────────────────── */

function Frame({ id, dark, children }: { id?: string; dark?: boolean; children: React.ReactNode }) {
  return (
    <div id={id} data-artboard className={`relative overflow-hidden font-sans ${dark ? 'bg-ink text-linen' : 'bg-linen text-ink'}`} style={{ width: W, height: H }}>
      {children}
    </div>
  )
}

function Header({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <div className="absolute flex items-center justify-between" style={{ ...col, top: S.top + 24 }}>
      <div className="flex items-center gap-4">
        <Monogram weight={2.4} className={`h-[52px] w-auto ${dark ? 'text-clay-soft' : 'text-clay'}`} />
        <p className="font-display text-[26px] font-medium tracking-[-0.01em]">Beatriz Torres</p>
      </div>
      <p className={`text-[15px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-ochre' : 'text-clay'}`}>{label}</p>
    </div>
  )
}

/** Same as the Instagram footer: "Arraste para o lado" only on the first slide of a carousel. */
function Footer({ page, dark }: { page: Page; dark?: boolean }) {
  const last = page.index === page.total - 1
  return (
    <div
      className={`absolute flex items-center justify-between border-t pt-6 text-[20px] font-semibold ${dark ? 'border-linen/15' : 'border-line'}`}
      style={{ ...col, bottom: FOOTER_BOTTOM }}
    >
      <p className={dark ? 'text-clay-soft' : 'text-clay'}>{SOCIAL_HANDLE}</p>
      <p className={`flex items-center gap-3 tabular ${dark ? 'text-mist' : 'text-ink-soft'}`}>
        {page.index === 0 && !last && <span>Arraste para o lado</span>}
        {page.index > 0 && (
          <span>
            {page.index + 1} / {page.total}
          </span>
        )}
        {!last && <ArrowRight size={24} strokeWidth={2.2} aria-hidden className={dark ? 'text-clay-soft' : 'text-clay'} />}
      </p>
    </div>
  )
}

/** A box in the text column: `top` and `height` in px, full column width unless `left`/`width` say otherwise. */
const box = (top: number, height: number, x: { left?: number; width?: number } = {}) =>
  x.width ? { top, height, left: x.left ?? S.left, width: x.width } : { top, height, ...col }

/* ── Slides ──────────────────────────────────────────────────────────────────────────────── */

/** A service post (PostArtboard), stretched to 9:16: bigger photo, the rest below it. */
function Service({ slide, id }: { slide: Of<'service'>; id?: string }) {
  const post = slide.post
  return (
    <Frame id={id}>
      <div className="absolute flex items-center justify-between" style={{ ...col, top: S.top + 24 }}>
        <div className="flex items-center gap-4">
          <Monogram weight={2.6} className="h-[64px] w-auto text-clay" />
          <div className="leading-none">
            <p className="font-display text-[30px] font-medium tracking-[-0.01em]">Beatriz Torres</p>
            <p className="mt-1.5 text-[13px] font-semibold uppercase tracking-[0.24em] text-ink-soft">Arquitetura &amp; interiores</p>
          </div>
        </div>
        <p className="text-[15px] font-semibold uppercase tracking-[0.18em] text-clay">Projeto de interiores</p>
      </div>

      <div className="absolute overflow-hidden rounded-[36px] bg-sand" style={box(290, 680)}>
        <Image src={unsplash(post.image)} alt={post.imageAlt} fill priority sizes="876px" quality={85} className="object-cover" />
        <span className="absolute left-7 top-7 rounded-full bg-linen/90 px-5 py-2.5 text-[17px] font-semibold text-ink backdrop-blur-sm">{post.tag}</span>
      </div>

      <div
        className="absolute w-[420px] rounded-[28px] bg-ink px-9 pb-9 pt-8 text-linen shadow-[0_30px_60px_-30px_rgb(var(--color-ink)/0.7)]"
        style={{ right: S.right + 40, top: 750 }}
      >
        <p className="text-[15px] font-semibold uppercase tracking-[0.18em] text-ochre">{post.card.eyebrow}</p>
        <p className="mt-4 font-display text-[36px] leading-[1.12] tracking-[-0.015em]">{post.card.text}</p>
      </div>

      <p className="absolute w-[520px] font-display text-[92px] leading-[0.98] tracking-[-0.025em]" style={{ left: S.left, top: 1010 }}>
        {post.title[0]}
        <br />
        <em className="italic text-clay">{post.title[1]}</em>
      </p>

      <ul className="absolute grid grid-cols-2 gap-x-8 gap-y-5" style={{ ...col, top: 1236 }}>
        {post.features.map((f) => (
          <li key={f} className="flex items-start gap-3 text-[22px] leading-snug">
            <Check size={26} strokeWidth={2.2} aria-hidden className="mt-0.5 shrink-0 text-clay" />
            {f}
          </li>
        ))}
      </ul>

      <div className="absolute flex items-center justify-between border-t border-line pt-7" style={{ ...col, bottom: FOOTER_BOTTOM }}>
        <p className="flex items-center gap-3 text-[22px] font-semibold">
          <WhatsAppIcon className="h-8 w-8 text-whatsapp" />
          {post.cta}
        </p>
        <p className="text-[20px] font-semibold text-clay">{SOCIAL_HANDLE}</p>
      </div>
    </Frame>
  )
}

function Cover({ slide, page, id }: { slide: Of<'cover'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <Photo image={{ ...slide.image, chip: slide.chip }} className="rounded-[36px]" sizes="876px" style={box(280, 800)} />
      <p className="absolute font-display text-[88px] leading-[0.98] tracking-[-0.025em]" style={{ ...col, top: 1124 }}>
        {slide.title[0]}
        <br />
        <em className="italic text-clay">{slide.title[1]}</em>
      </p>
      <p className="absolute text-[24px] text-ink-soft" style={{ left: S.left, top: 1316 }}>
        {slide.facts}
      </p>
      <Footer page={page} />
    </Frame>
  )
}

/** Finished project cover: the room fills the frame, the tag and the title low, above the caption. */
function Project({ slide, page, id }: { slide: Of<'project'>; page: Page; id?: string }) {
  return (
    <Frame id={id} dark>
      <Image src={slide.image.src} alt={slide.image.alt} fill unoptimized sizes="1080px" className="object-cover" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-ink/80 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[1100px] bg-gradient-to-t from-ink via-ink/75 to-transparent" />
      <Header label={page.label} dark />
      <div className="absolute" style={{ ...col, bottom: FOOTER_BOTTOM + 104 }}>
        <p className="inline-flex items-center gap-3 rounded-full bg-clay-soft px-6 py-3 text-[22px] font-semibold text-ink">
          <Check size={26} strokeWidth={2.6} aria-hidden />
          {slide.tag}
        </p>
        <p className="mt-8 font-display text-[96px] leading-[0.98] tracking-[-0.025em]">
          {slide.title[0]}
          <br />
          <em className="italic text-clay-soft">{slide.title[1]}</em>
        </p>
      </div>
      <Footer page={page} dark />
    </Frame>
  )
}

/** Crops of the full-bleed photos that need one: Beatriz moved away from the button column. */
const crop: Record<string, string> = { '/images/viagens/park-guell-colunas.jpg': '65% 50%' }

/** Travel cover: the photo fills the frame; Beatriz stands in the lower half, so the title goes on top. */
function Place({ slide, page, id }: { slide: Of<'place'>; page: Page; id?: string }) {
  return (
    <Frame id={id} dark>
      <Image src={slide.image.src} alt={slide.image.alt} fill unoptimized sizes="1080px" className="object-cover" style={{ objectPosition: crop[slide.image.src] }} />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[820px] bg-gradient-to-b from-ink/90 via-ink/60 to-transparent" />
      {/* Dark enough under the footer for it to read over a white shirt. */}
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[780px] bg-gradient-to-t from-ink/90 via-ink/65 to-transparent" />
      <Header label={page.label} dark />
      <div className="absolute" style={{ ...col, top: 300 }}>
        <Eyebrow dark>{slide.place}</Eyebrow>
        <p className="mt-6 font-display text-[88px] leading-[0.98] tracking-[-0.025em]">
          {slide.title[0]}
          <br />
          <em className="italic text-clay-soft">{slide.title[1]}</em>
        </p>
      </div>
      <Footer page={page} dark />
    </Frame>
  )
}

function PhotoSlide({ slide, page, id }: { slide: Of<'photo'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <Photo image={slide.image} className="rounded-[36px]" sizes="876px" style={box(280, 960)} />
      <p className="absolute text-[32px] leading-[1.38]" style={{ ...col, top: 1276 }}>
        {slide.text}
      </p>
      <Footer page={page} />
    </Frame>
  )
}

function Compare({ slide, page, id }: { slide: Of<'compare'>; page: Page; id?: string }) {
  const half = (W - S.left - S.right - 24) / 2
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <div className="absolute" style={{ ...col, top: 290 }}>
        <Eyebrow>{slide.eyebrow}</Eyebrow>
        <p className="mt-3 font-display text-[64px] leading-none tracking-[-0.02em]">{slide.title}</p>
      </div>
      <Photo image={slide.left} className="rounded-[28px]" sizes={`${half}px`} style={box(430, 800, { width: half })} />
      <Photo image={slide.right} className="rounded-[28px]" sizes={`${half}px`} style={box(430, 800, { left: S.left + half + 24, width: half })} />
      {/* Arrow across the gap: from the drawing to the finished room. */}
      <span
        className="absolute flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-linen"
        style={{ left: S.left + half + 12, top: 430 + 400 - 32 }}
      >
        <ArrowRight size={30} strokeWidth={2.2} aria-hidden />
      </span>
      <p className="absolute text-[32px] leading-[1.38]" style={{ ...col, top: 1270 }}>
        {slide.text}
      </p>
      <Footer page={page} />
    </Frame>
  )
}

function Details({ slide, page, id }: { slide: Of<'details'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <div className="absolute" style={{ ...col, top: 290 }}>
        <Eyebrow>{slide.eyebrow}</Eyebrow>
        <p className="mt-3 font-display text-[64px] leading-none tracking-[-0.02em]">{slide.title}</p>
      </div>
      <Photo image={slide.image} className="rounded-[28px]" sizes="876px" style={box(430, 620)} />
      <ul className="absolute space-y-6" style={{ ...col, top: 1090 }}>
        {slide.items.map((item) => (
          <li key={item} className="flex items-start gap-4 text-[30px] leading-[1.3]">
            <Check size={30} strokeWidth={2.2} aria-hidden className="mt-0.5 shrink-0 text-clay" />
            {item}
          </li>
        ))}
      </ul>
      <Footer page={page} />
    </Frame>
  )
}

/** A drawing of the project above the finished room; the taller frame gives both more room. */
function Drawing({ slide, page, id }: { slide: Of<'drawing'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      {slide.photo ? (
        <>
          <Photo image={slide.drawing} className="rounded-[28px] border border-line" sizes="876px" style={box(280, 500)} />
          <Photo image={slide.photo} className="rounded-[28px]" sizes="876px" position={slide.photoPosition} style={box(800, 430)} />
        </>
      ) : (
        <Photo image={slide.drawing} className="rounded-[28px] border border-line" sizes="876px" style={box(280, 800)} />
      )}
      <div className="absolute" style={{ ...col, top: slide.photo ? 1266 : 1116 }}>
        <Eyebrow>
          {slide.eyebrow} · {slide.title}
        </Eyebrow>
        <p className="mt-3 text-[32px] leading-[1.38]">{slide.text}</p>
      </div>
      <Footer page={page} />
    </Frame>
  )
}

function Steps({ slide, page, id }: { slide: Of<'steps'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <ol className="absolute border-t border-line" style={{ ...col, top: 300 }}>
        {slide.steps.map((s) => (
          <li key={s.n} className="flex h-[360px] gap-10 border-b border-line pt-11 last:border-b-0">
            <span aria-hidden className="w-[110px] shrink-0 font-display text-[120px] font-light italic leading-[0.8] text-clay">
              {s.n}
            </span>
            <div>
              <p className="font-display text-[50px] leading-tight tracking-[-0.015em]">{s.title}</p>
              <p className="mt-4 text-[30px] leading-[1.4] text-ink-soft">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Footer page={page} />
    </Frame>
  )
}

function Cta({ slide, page, id }: { slide: Of<'cta'>; page: Page; id?: string }) {
  return (
    <Frame id={id} dark>
      <Header label={page.label} dark />
      <div className="absolute" style={{ ...col, top: 330 }}>
        <Eyebrow dark>{slide.eyebrow}</Eyebrow>
        <p className="mt-8 font-display text-[100px] leading-[0.98] tracking-[-0.03em]">
          {slide.title[0]}
          <br />
          <em className="italic text-clay-soft">{slide.title[1]}</em>
        </p>
        <p className="mt-10 text-[32px] leading-[1.4] text-mist">{slide.text}</p>
      </div>
      <div className="absolute rounded-[28px] border border-linen/15 px-10 pb-10 pt-9" style={{ ...col, top: 900 }}>
        <p className="text-[16px] font-semibold uppercase tracking-[0.18em] text-ochre">Para começar, me mande</p>
        <ul className="mt-7 space-y-5">
          {slide.send.map((item) => (
            <li key={item} className="flex items-start gap-4 text-[30px] leading-[1.3]">
              <Check size={32} strokeWidth={2.2} aria-hidden className="mt-0.5 shrink-0 text-clay-soft" />
              {item}
            </li>
          ))}
        </ul>
      </div>
      <p className="absolute flex items-center gap-4 text-[26px] font-semibold text-clay-soft" style={{ left: S.left, top: 1290 }}>
        <WhatsAppIcon className="h-8 w-8" />
        WhatsApp no link da bio
      </p>
      <Footer page={page} dark />
    </Frame>
  )
}
