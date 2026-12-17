import Image from 'next/image'
import { ArrowRight, Check } from 'lucide-react'
import { POST_SIZE, SOCIAL_HANDLE } from '@/data/social'
import type { ChipImage, FeedImage, FeedPost, Slide } from '@/data/feed'
import { PostArtboard } from './PostArtboard'
import { OiFileira } from './OiFileira'
import { WhatsAppIcon } from '../WhatsAppIcon'
import { Monogram } from '../Monogram'

/**
 * One slide of a feed post at its real size (1080×1350). Same language as the service posts in
 * PostArtboard: linen ground, Fraunces titles with an italic gold word, rounded photos, the brand
 * bar on top. The last slide of each carousel is dark; the welcome row is its own design (OiFileira).
 *
 * The profile grid shows a 3:4 crop (about 34 px off each side), so text stays 64 px or more
 * from the left and right edges.
 */

const { width: W, height: H } = POST_SIZE

export function FeedArtboard({ post, index, id }: { post: FeedPost; index: number; id?: string }) {
  const slide = post.slides[index]
  const page = { index, total: post.slides.length, label: post.label }
  switch (slide.kind) {
    case 'service':
      return <PostArtboard post={slide.post} id={id} />
    case 'oi':
      return <OiFileira part={slide.part} id={id} />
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

function Frame({ id, dark, bg, children }: { id?: string; dark?: boolean; bg?: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      data-artboard
      className={`relative overflow-hidden font-sans ${dark ? 'bg-ink text-linen' : 'bg-linen text-ink'}`}
      style={{ width: W, height: H, ...(bg ? { background: bg } : {}) }}
    >
      {children}
    </div>
  )
}

function Header({ label, dark }: { label: string; dark?: boolean }) {
  return (
    <div className="absolute inset-x-16 top-14 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Monogram weight={2.4} className={`h-[52px] w-auto ${dark ? 'text-clay-soft' : 'text-clay'}`} />
        <p className="font-display text-[26px] font-medium tracking-[-0.01em]">Beatriz Torres</p>
      </div>
      <p className={`text-[15px] font-semibold uppercase tracking-[0.18em] ${dark ? 'text-ochre' : 'text-clay'}`}>{label}</p>
    </div>
  )
}

function Footer({ page, dark }: { page: Page; dark?: boolean }) {
  const last = page.index === page.total - 1
  return (
    <div
      className={`absolute inset-x-16 bottom-14 flex items-center justify-between border-t pt-6 text-[20px] font-semibold ${
        dark ? 'border-linen/15' : 'border-line'
      }`}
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

export function Photo({
  image,
  className,
  sizes,
  position,
  style,
}: {
  image: FeedImage | ChipImage
  className: string
  sizes: string
  position?: string
  /** Box position, for callers that place it in px (TikTokArtboard). */
  style?: React.CSSProperties
}) {
  const chip = 'chip' in image ? image.chip : ''
  // Drawings are shown whole, on white, with a margin; photos fill the frame.
  const whole = image.fit === 'contain'
  return (
    <div className={`absolute overflow-hidden ${whole ? 'bg-white' : 'bg-sand'} ${className}`} style={style}>
      {/* Beatriz's photos are already exported at about the post size: send them as they are. */}
      <div className={whole ? (chip ? 'absolute inset-x-8 bottom-8 top-[84px]' : 'absolute inset-6') : 'absolute inset-0'}>
        <Image src={image.src} alt={image.alt} fill unoptimized sizes={sizes} className={whole ? 'object-contain' : 'object-cover'} style={{ objectPosition: position }} />
      </div>
      {chip && <Chip>{chip}</Chip>}
    </div>
  )
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute left-6 top-6 rounded-full bg-linen/90 px-5 py-2.5 text-[18px] font-semibold text-ink backdrop-blur-sm">
      {children}
    </span>
  )
}

export function Eyebrow({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[16px] font-semibold uppercase tracking-[0.2em] ${dark ? 'text-ochre' : 'text-clay'}`}>{children}</p>
  )
}

/* ── Carousel slides ─────────────────────────────────────────────────────────────────────── */

function Cover({ slide, page, id }: { slide: Of<'cover'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <Photo image={{ ...slide.image, chip: slide.chip }} className="left-16 right-16 top-[140px] h-[790px] rounded-[36px]" sizes="952px" />
      <p className="absolute left-16 right-16 top-[962px] font-display text-[88px] leading-[0.98] tracking-[-0.025em]">
        {slide.title[0]}
        <br />
        <em className="italic text-clay">{slide.title[1]}</em>
      </p>
      <p className="absolute left-16 top-[1150px] text-[24px] text-ink-soft">{slide.facts}</p>
      <Footer page={page} />
    </Frame>
  )
}

/** Finished project cover: the room fills the slide, with a tag and the title low on the photo. */
function Project({ slide, page, id }: { slide: Of<'project'>; page: Page; id?: string }) {
  return (
    <Frame id={id} dark>
      <Image src={slide.image.src} alt={slide.image.alt} fill unoptimized sizes="1080px" className="object-cover" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[260px] bg-gradient-to-b from-ink/80 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[700px] bg-gradient-to-t from-ink/95 via-ink/60 to-transparent" />
      <Header label={page.label} dark />
      <div className="absolute inset-x-16 bottom-[158px]">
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

/**
 * Travel cover: the photo fills the slide. In these photos Beatriz stands in the lower half, so
 * the place and the title sit at the top, over a dark fade, and a lighter fade carries the footer.
 */
function Place({ slide, page, id }: { slide: Of<'place'>; page: Page; id?: string }) {
  return (
    <Frame id={id} dark>
      <Image src={slide.image.src} alt={slide.image.alt} fill unoptimized sizes="1080px" className="object-cover" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[620px] bg-gradient-to-b from-ink/90 via-ink/60 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[260px] bg-gradient-to-t from-ink/80 to-transparent" />
      <Header label={page.label} dark />
      <div className="absolute left-16 right-16 top-[172px]">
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
      <Photo image={slide.image} className="left-16 right-16 top-[140px] h-[880px] rounded-[36px]" sizes="952px" />
      <p className="absolute left-16 right-16 top-[1056px] text-[32px] leading-[1.38]">{slide.text}</p>
      <Footer page={page} />
    </Frame>
  )
}

function Compare({ slide, page, id }: { slide: Of<'compare'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <div className="absolute left-16 right-16 top-[156px]">
        <Eyebrow>{slide.eyebrow}</Eyebrow>
        <p className="mt-3 font-display text-[64px] leading-none tracking-[-0.02em]">{slide.title}</p>
      </div>
      <Photo image={slide.left} className="left-16 top-[296px] h-[660px] w-[464px] rounded-[28px]" sizes="464px" />
      <Photo image={slide.right} className="right-16 top-[296px] h-[660px] w-[464px] rounded-[28px]" sizes="464px" />
      {/* Arrow across the gap: from the 3D to the finished room. */}
      <span className="absolute left-1/2 top-[594px] flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-ink text-linen">
        <ArrowRight size={30} strokeWidth={2.2} aria-hidden />
      </span>
      <p className="absolute left-16 right-16 top-[996px] text-[32px] leading-[1.38]">{slide.text}</p>
      <Footer page={page} />
    </Frame>
  )
}

function Details({ slide, page, id }: { slide: Of<'details'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      <div className="absolute left-16 right-16 top-[156px]">
        <Eyebrow>{slide.eyebrow}</Eyebrow>
        <p className="mt-3 font-display text-[64px] leading-none tracking-[-0.02em]">{slide.title}</p>
      </div>
      <Photo image={slide.image} className="left-16 top-[296px] h-[880px] w-[520px] rounded-[28px]" sizes="520px" />
      <ul className="absolute left-[624px] right-16 top-[296px] space-y-12">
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

/**
 * A drawing of the project above the finished room, the same wall in both. The drawings are wide
 * and low-resolution, so they get the most room: no title block, the name goes above the text.
 */
function Drawing({ slide, page, id }: { slide: Of<'drawing'>; page: Page; id?: string }) {
  return (
    <Frame id={id}>
      <Header label={page.label} />
      {slide.photo ? (
        <>
          <Photo image={slide.drawing} className="left-16 right-16 top-[140px] h-[470px] rounded-[28px] border border-line" sizes="952px" />
          <Photo image={slide.photo} className="left-16 right-16 top-[628px] h-[372px] rounded-[28px]" sizes="952px" position={slide.photoPosition} />
        </>
      ) : (
        <Photo image={slide.drawing} className="left-16 right-16 top-[140px] h-[860px] rounded-[28px] border border-line" sizes="952px" />
      )}
      <div className="absolute left-16 right-16 top-[1032px]">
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
      <ol className="absolute left-16 right-16 top-[176px] border-t border-line">
        {slide.steps.map((s) => (
          <li key={s.n} className="flex h-[328px] gap-10 border-b border-line pt-10 last:border-b-0">
            <span aria-hidden className="w-[120px] shrink-0 font-display text-[120px] font-light italic leading-[0.8] text-clay">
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
      <div className="absolute left-16 right-16 top-[220px]">
        <Eyebrow dark>{slide.eyebrow}</Eyebrow>
        <p className="mt-8 font-display text-[104px] leading-[0.98] tracking-[-0.03em]">
          {slide.title[0]}
          <br />
          <em className="italic text-clay-soft">{slide.title[1]}</em>
        </p>
        <p className="mt-10 max-w-[860px] text-[32px] leading-[1.4] text-mist">{slide.text}</p>
      </div>
      <div className="absolute left-16 right-16 top-[720px] rounded-[28px] border border-linen/15 px-10 pb-10 pt-9">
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
      <p className="absolute left-16 top-[1110px] flex items-center gap-4 text-[26px] font-semibold text-clay-soft">
        <WhatsAppIcon className="h-8 w-8" />
        WhatsApp no link da bio
      </p>
      <Footer page={page} dark />
    </Frame>
  )
}
