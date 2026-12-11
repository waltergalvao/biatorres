import Image from 'next/image'
import { ArrowRight, Check } from 'lucide-react'
import { POST_SIZE, SOCIAL_HANDLE } from '@/data/social'
import type { ChipImage, FeedImage, FeedPost, Slide } from '@/data/feed'
import { principles } from '@/data/about'
import { PostArtboard } from './PostArtboard'
import { WhatsAppIcon } from '../WhatsAppIcon'
import { Monogram } from '../Monogram'

/**
 * One slide of a feed post at its real size (1080×1350). Same language as the service posts in
 * PostArtboard: linen ground, Fraunces titles with an italic gold word, rounded photos, the brand
 * bar on top. The welcome banner and the last slide of each carousel are dark.
 *
 * The profile grid shows a 3:4 crop (about 34 px off each side), so text stays 64 px or more
 * from the left and right edges.
 */

/**
 * Background of the studio portrait, sampled from the photo: about #1b191c at its side edges,
 * darker in the corners. The side tiles fade from that edge color outwards, so the three tiles
 * read as one dark backdrop.
 */
const PORTRAIT_EDGE = '#1b191c'
const PORTRAIT_OUTER = '#141215'
const bannerBg = (side: 'left' | 'right') =>
  `linear-gradient(to ${side === 'left' ? 'right' : 'left'}, ${PORTRAIT_OUTER}, ${PORTRAIT_EDGE})`
const PORTRAIT = { src: '/images/beatriz-retrato-2026.jpg', alt: 'Beatriz Torres sorrindo, de camisa branca, sobre fundo escuro' }

const { width: W, height: H } = POST_SIZE

export function FeedArtboard({ post, index, id }: { post: FeedPost; index: number; id?: string }) {
  const slide = post.slides[index]
  const page = { index, total: post.slides.length, label: post.label }
  switch (slide.kind) {
    case 'service':
      return <PostArtboard post={slide.post} id={id} />
    case 'hello':
      return <Hello id={id} />
    case 'portrait':
      return <Portrait id={id} />
    case 'method':
      return <Method id={id} />
    case 'cover':
      return <Cover slide={slide} page={page} id={id} />
    case 'photo':
      return <PhotoSlide slide={slide} page={page} id={id} />
    case 'compare':
      return <Compare slide={slide} page={page} id={id} />
    case 'details':
      return <Details slide={slide} page={page} id={id} />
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
        {page.index === 0 && <span>Arraste para o lado</span>}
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

function Photo({
  image,
  className,
  sizes,
  position,
}: {
  image: FeedImage | ChipImage
  className: string
  sizes: string
  position?: string
}) {
  const chip = 'chip' in image ? image.chip : ''
  return (
    <div className={`absolute overflow-hidden bg-sand ${className}`}>
      {/* Beatriz's photos are already exported at about the post size: send them as they are. */}
      <Image src={image.src} alt={image.alt} fill unoptimized sizes={sizes} className="object-cover" style={{ objectPosition: position }} />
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

function Eyebrow({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <p className={`text-[16px] font-semibold uppercase tracking-[0.2em] ${dark ? 'text-ochre' : 'text-clay'}`}>{children}</p>
  )
}

/* ── Welcome banner: three tiles that read as one image in the top row of the grid ──────────── */

/** Gold rule at the same height on both side tiles; it runs into the portrait's edges. */
function BannerRule({ side }: { side: 'left' | 'right' }) {
  return (
    <div
      aria-hidden
      className={`absolute top-[1222px] h-[2px] bg-clay-soft/50 ${side === 'left' ? 'left-[88px] right-0' : 'left-0 right-[88px]'}`}
    />
  )
}

function Hello({ id }: { id?: string }) {
  return (
    <Frame id={id} dark bg={bannerBg('left')}>
      <Monogram weight={3} className="absolute left-[88px] top-[96px] h-[132px] w-auto text-clay-soft" />
      <div className="absolute left-[88px] right-[88px] top-[470px]">
        <Eyebrow dark>Boas-vindas</Eyebrow>
        <p className="mt-8 font-display text-[124px] leading-[0.98] tracking-[-0.03em]">
          Olá, eu sou a
          <br />
          <em className="italic text-clay-soft">Beatriz.</em>
        </p>
        <p className="mt-12 max-w-[800px] text-[32px] leading-[1.4] text-mist">
          Arquiteta de interiores. Faço projetos para studios, primeiro apê e apartamentos de até 60&nbsp;m², online, para qualquer
          cidade.
        </p>
      </div>
      <BannerRule side="left" />
      <p className="absolute left-[88px] top-[1252px] text-[22px] font-semibold text-clay-soft">{SOCIAL_HANDLE}</p>
    </Frame>
  )
}

function Portrait({ id }: { id?: string }) {
  return (
    <Frame id={id} dark bg={PORTRAIT_EDGE}>
      {/* The portrait is 1080×1350 already: no crop, no resampling. */}
      <Image src={PORTRAIT.src} alt={PORTRAIT.alt} fill unoptimized priority sizes="1080px" className="object-cover" />
    </Frame>
  )
}

/** The three principles of the about page, each cut to one line for the image. */
const method: { title: string; text: string }[] = principles.map((p) => ({
  title: p.title,
  text: {
    Escuta: 'Antes de desenhar, entendo a sua rotina e o que fica ou sai.',
    Medida: 'Confiro cada móvel e cada passagem antes de você comprar ou quebrar.',
    Clareza: 'Você sabe o que vai receber antes de começar.',
  }[p.title] ?? p.text,
}))

/** Dimension line, the way an architect draws one: the line, an end tick and the figure on top. */
function DimensionLine() {
  return (
    <>
      <div aria-hidden className="absolute left-0 right-[88px] top-[1222px] h-[2px] bg-clay-soft/50" />
      <div aria-hidden className="absolute right-[88px] top-[1196px] h-[54px] w-[2px] translate-x-1/2 bg-clay-soft/50" />
      <div aria-hidden className="absolute right-[88px] top-[1209px] h-[2px] w-[30px] translate-x-1/2 -rotate-45 bg-clay-soft" />
      <p className="absolute right-[120px] top-[1160px] font-display text-[30px] italic leading-none text-clay-soft">cada centímetro conta</p>
    </>
  )
}

function Method({ id }: { id?: string }) {
  return (
    <Frame id={id} dark bg={bannerBg('right')}>
      <div className="absolute left-[88px] right-[88px] top-[150px]">
        <Eyebrow dark>Como eu projeto</Eyebrow>
        <ol className="mt-10">
          {method.map((m, i) => (
            <li key={m.title} className="border-t border-linen/15 pb-12 pt-10">
              <p className="flex items-baseline gap-6">
                <span className="w-[44px] text-[18px] font-semibold tracking-[0.18em] text-ochre tabular">0{i + 1}</span>
                <span className="font-display text-[128px] leading-[0.9] tracking-[-0.03em]">
                  {m.title}
                  <span className="text-clay-soft">.</span>
                </span>
              </p>
              <p className="ml-[68px] mt-4 max-w-[760px] text-[28px] leading-[1.35] text-mist">{m.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <DimensionLine />
      <p className="absolute right-[88px] top-[1252px] text-[22px] font-semibold text-clay-soft">Arquitetura &amp; interiores</p>
    </Frame>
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
