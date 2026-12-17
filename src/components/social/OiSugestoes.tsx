import type { CSSProperties, ReactNode } from 'react'
import Image from 'next/image'
import { Caveat, Italiana, Montserrat } from 'next/font/google'
import { POST_SIZE } from '@/data/social'
import { CREAM, INK, PHOTO, Rich, curve } from './OiPost'

/**
 * Three suggested takes on “Oi, eu sou a Beatriz”, after a design review of the first one. All three
 * keep the photo full-bleed and fix the same things: fewer notes (four, not six), bigger type that
 * still reads on a phone, one colour for all the notes, and arrows that each point at something.
 *
 * Points on the photo (post coordinates, photo at cover scale): left eye 476,604 · ear and earring
 * 394,782 · smile 668,724 · the lit tree above her head · the light shirt from about y 900 down.
 * Text stays 64 px or more from the left and right edges (the profile grid crops to 3:4).
 */

const italiana = Italiana({ subsets: ['latin'], weight: '400', display: 'swap' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['300', '400', '700'], display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], weight: ['400', '700'], display: 'swap' })

const { width: W, height: H } = POST_SIZE
const BUTTER = '#F2D16B'
const SHADOW = '0 1px 2px rgba(0,0,0,0.75), 0 0 22px rgba(0,0,0,0.6)'

type Pt = [number, number]
type Note = { text: string; left: number; top: number; width: number; arrow?: { from: Pt; to: Pt; bend: number } }

export const oiSugestoes = [
  {
    slug: 'limpa',
    n: 1,
    name: 'Limpa',
    idea: 'A mesma ideia, arrumada: 4 notas maiores, todas claras, título no alto e uma assinatura discreta na camisa.',
  },
  {
    slug: 'titulo-na-camisa',
    n: 2,
    name: 'Título na camisa',
    idea: 'O nome desce para a camisa clara, em tinta escura e com a fonte da marca (Fraunces). A árvore fica livre no alto.',
  },
  {
    slug: 'rabisco',
    n: 3,
    name: 'Rabisco',
    idea: 'Tudo à mão: letra cursiva, palavras-chave em amarelo, ondinhas na orelha, balão de fala e um adesivo.',
  },
] as const

export type OiSugestaoSlug = (typeof oiSugestoes)[number]['slug']

function Frame({ id, shade, src = PHOTO.src, children, style }: { id?: string; shade: string; src?: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div id={id} data-artboard className="relative overflow-hidden bg-ink" style={{ width: W, height: H, color: CREAM, ...style }}>
      <Image src={src} alt={PHOTO.alt} fill unoptimized priority sizes="1080px" className="object-cover" />
      <div className={`absolute inset-x-0 top-0 bg-gradient-to-b to-transparent ${shade}`} />
      {children}
    </div>
  )
}

function Arrows({ notes, color, width = 2, head = 12 }: { notes: Note[]; color: string; width?: number; head?: number }) {
  const id = `oi-head-${color.slice(1)}-${width}`
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0" width={W} height={H}>
      <defs>
        <marker id={id} viewBox="0 0 12 12" refX="10" refY="6" markerWidth={head} markerHeight={head} orient="auto-start-reverse" markerUnits="userSpaceOnUse">
          <path d="M1 1 L 10 6 L 1 11" fill="none" stroke={color} strokeWidth={1.8 * (width / 2)} strokeLinecap="round" strokeLinejoin="round" />
        </marker>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.55" />
        </filter>
      </defs>
      {notes
        .filter((n) => n.arrow)
        .map((n) => (
          <path
            key={n.text}
            d={curve(n.arrow!.from, n.arrow!.to, n.arrow!.bend)}
            fill="none"
            stroke={color}
            strokeWidth={width}
            strokeLinecap="round"
            markerEnd={`url(#${id})`}
            filter={`url(#${id}-shadow)`}
          />
        ))}
    </svg>
  )
}

function Notes({ notes, className, strong, style }: { notes: Note[]; className: string; strong?: string; style?: CSSProperties }) {
  return (
    <>
      {notes.map((n) => (
        <p key={n.text} className={`absolute text-center ${className}`} style={{ left: n.left, top: n.top, width: n.width, textShadow: SHADOW, ...style }}>
          <Rich text={n.text} strong={strong} />
        </p>
      ))}
    </>
  )
}

/* 1 · Limpa ------------------------------------------------------------------------------------- */

const limpaNotes: Note[] = [
  {
    text: 'Arquiteta de interiores, **de olho em cada centímetro**',
    left: 64,
    top: 340,
    width: 250,
    arrow: { from: [262, 486], to: [470, 600], bend: 34 },
  },
  {
    text: '**Escuta primeiro**, desenha depois',
    left: 64,
    top: 650,
    width: 210,
    arrow: { from: [236, 800], to: [384, 786], bend: 18 },
  },
  {
    // Uppercase “colecionadora” is too wide for the column at this size.
    text: '**Coleciona tetos:** em viagem, só olha pra cima',
    left: 786,
    top: 340,
    width: 230,
    // Straight up into the tree, like her on a trip.
    arrow: { from: [901, 328], to: [901, 236], bend: 12 },
  },
  {
    text: 'Explica tudo **sem arquitetês**',
    left: 786,
    top: 616,
    width: 230,
    arrow: { from: [806, 730], to: [680, 726], bend: -20 },
  },
]

function Limpa({ id }: { id?: string }) {
  return (
    <Frame id={id} shade="h-[560px] from-black/70 via-black/35" style={{ fontFamily: montserrat.style.fontFamily }}>
      <div className="absolute inset-x-0 top-[70px] text-center" style={{ textShadow: '0 2px 24px rgba(0,0,0,0.55)' }}>
        <p className="text-[54px] font-light leading-none tracking-[0.01em]">Oi, eu sou a</p>
        <p className="mt-3 text-[156px] leading-[0.9] tracking-[0.03em]" style={{ fontFamily: italiana.style.fontFamily }}>
          BEATRIZ
        </p>
      </div>
      <Arrows notes={limpaNotes} color={CREAM} />
      <Notes notes={limpaNotes} className="text-[28px] font-normal uppercase leading-[1.3] tracking-[0.02em]" />
      <p className="absolute inset-x-0 bottom-[64px] text-center text-[20px] font-normal uppercase tracking-[0.24em]" style={{ color: INK }}>
        Arquitetura de interiores
      </p>
    </Frame>
  )
}

/* 2 · Título na camisa -------------------------------------------------------------------------- */

const camisaNotes: Note[] = [
  {
    text: 'Arquiteta de interiores, **de olho em cada centímetro**',
    left: 64,
    top: 312,
    width: 250,
    arrow: { from: [262, 470], to: [470, 600], bend: 30 },
  },
  {
    text: '**Escuta primeiro**, desenha depois',
    left: 64,
    top: 650,
    width: 210,
    arrow: { from: [244, 770], to: [384, 786], bend: 16 },
  },
  {
    text: '**Colecionadora de tetos:** em viagem, só olha pra cima',
    left: 786,
    top: 250,
    width: 230,
    arrow: { from: [901, 236], to: [901, 140], bend: 12 },
  },
  {
    text: 'Explica tudo **sem arquitetês**',
    left: 786,
    top: 590,
    width: 230,
    arrow: { from: [806, 690], to: [680, 724], bend: -20 },
  },
]

function TituloNaCamisa({ id }: { id?: string }) {
  return (
    <Frame id={id} shade="h-[520px] from-black/45 via-black/20">
      {/* A pale wash the colour of the shirt evens out its folds under the name. */}
      <div className="absolute inset-x-0 bottom-0 h-[460px] bg-gradient-to-t from-[#D9E2EC]/60 via-[#D9E2EC]/25 to-transparent" />
      <Arrows notes={camisaNotes} color={CREAM} />
      <Notes notes={camisaNotes} className="font-sans text-[30px] leading-[1.22]" strong="font-display italic font-normal text-[34px]" />
      <div className="absolute inset-x-0 top-[1070px] text-center" style={{ color: INK }}>
        <p className="font-display text-[56px] italic leading-none">Oi, eu sou a</p>
        <p className="font-display mt-1 text-[168px] leading-[0.95] tracking-[-0.02em]">Beatriz</p>
      </div>
    </Frame>
  )
}

/* 3 · Rabisco ----------------------------------------------------------------------------------- */

const rabiscoNotes: Note[] = [
  {
    text: 'de olho em **cada centímetro**',
    left: 64,
    top: 360,
    width: 250,
  },
  {
    text: '**escuta primeiro**, desenha depois',
    left: 64,
    top: 640,
    width: 230,
  },
]

/** A four-point sparkle. */
function Sparkle({ x, y, r, color = BUTTER }: { x: number; y: number; r: number; color?: string }) {
  const k = r * 0.22
  return <path d={`M${x} ${y - r} Q${x + k} ${y - k} ${x + r} ${y} Q${x + k} ${y + k} ${x} ${y + r} Q${x - k} ${y + k} ${x - r} ${y} Q${x - k} ${y - k} ${x} ${y - r}Z`} fill={color} />
}

/** How far the photo of the welcome row sits above the original one (baked into oi-fileira-*.jpg). */
const LIFT = 160

/** The shade of the three posts of the welcome row: light at the top, dark under the name. */
export function OiShade() {
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-black/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[620px] bg-gradient-to-t from-black/80 via-black/45 to-transparent" />
    </>
  )
}

function Rabisco({ id }: { id?: string }) {
  const hand = { fontFamily: caveat.style.fontFamily }
  return (
    <Frame id={id} src="/images/apresentacao/oi-fileira-centro.jpg" shade="hidden" style={hand}>
      <OiShade />
      {/* The notes keep their places on her face, so they go up with the photo. */}
      <div className="absolute inset-0" style={{ transform: `translateY(-${LIFT}px)` }}>
        <svg aria-hidden className="pointer-events-none absolute inset-0" width={W} height={H}>
          {/* Sound waves at her ear. */}
          <g fill="none" stroke={BUTTER} strokeWidth={4} strokeLinecap="round">
            <path d="M366 742 Q 352 770 366 798" />
            <path d="M346 728 Q 324 770 346 812" />
          </g>
          {/* Speech bubble with its tail to her smile. */}
          <path
            d="M820 596 H 980 Q 1018 596 1018 634 V 680 Q 1018 718 980 718 H 812 L 716 736 L 790 706 Q 782 700 782 680 V 634 Q 782 596 820 596 Z"
            fill="rgba(17,19,15,0.35)"
            stroke={CREAM}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <Sparkle x={150} y={600} r={18} />
        </svg>
        <Notes notes={rabiscoNotes} className="text-[44px] leading-[1.02]" strong="font-bold text-[#F2D16B]" />
        <p className="absolute left-[782px] top-[614px] w-[236px] text-center text-[37px] leading-[1.05]" style={{ textShadow: SHADOW }}>
          explica tudo <span className="font-bold" style={{ color: BUTTER }}>sem arquitetês</span>
        </p>
      </div>

      {/* The name low on the shirt, with the sticker under it, almost at the edge of the post. */}
      <div className="absolute inset-x-0 top-[1002px] text-center" style={{ textShadow: '0 2px 22px rgba(0,0,0,0.55)' }}>
        <p className="text-[66px] leading-none">oi, eu sou a</p>
        <p className="text-[170px] font-bold leading-[0.95]">Beatriz!</p>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0" width={W} height={H}>
        <path d="M300 1212 C 430 1196, 640 1194, 790 1206 S 760 1218, 700 1224" fill="none" stroke={BUTTER} strokeWidth={7} strokeLinecap="round" />
        <Sparkle x={884} y={1074} r={26} />
        <Sparkle x={844} y={1124} r={13} />
      </svg>
      <p className="absolute bottom-[34px] left-1/2 -translate-x-1/2 -rotate-2 whitespace-nowrap rounded-[15px] px-6 py-2.5 text-[38px] font-bold leading-none shadow-[0_8px_24px_rgba(0,0,0,0.18)]" style={{ background: BUTTER, color: INK }}>
        arquiteta de interiores
      </p>
    </Frame>
  )
}

export function OiSugestao({ slug, id }: { slug: OiSugestaoSlug; id?: string }) {
  if (slug === 'limpa') return <Limpa id={id} />
  if (slug === 'titulo-na-camisa') return <TituloNaCamisa id={id} />
  return <Rabisco id={id} />
}


/* Rabisco for TikTok (1080×1920) ----------------------------------------------------------------- */

/**
 * The centre photo of the welcome row fills the 9:16 frame: scaled by 1920/1350 and cropped
 * 228 px on each side. The ear waves keep their place on the photo; the notes move into the
 * room left around her head, clear of TikTok's buttons (right 140 px) and caption (bottom 380 px).
 */
const TT = { width: 1080, height: 1920 }
const TT_SCALE = TT.height / H
const TT_DX = -(W * TT_SCALE - TT.width) / 2

export function OiTikTok({ id }: { id?: string }) {
  const hand = { fontFamily: caveat.style.fontFamily }
  return (
    <div id={id} data-artboard className="relative overflow-hidden bg-ink" style={{ ...TT, color: CREAM, ...hand }}>
      <Image src="/images/apresentacao/oi-fileira-centro.jpg" alt={PHOTO.alt} fill unoptimized priority sizes="1080px" className="object-cover" />
      <div className="absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-black/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[920px] bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      <svg aria-hidden className="pointer-events-none absolute inset-0" width={TT.width} height={TT.height}>
        {/* Sound waves at her ear, in the photo's own coordinates. */}
        <g transform={`translate(${TT_DX} 0) scale(${TT_SCALE}) translate(0 -${LIFT})`} fill="none" stroke={BUTTER} strokeWidth={3.4} strokeLinecap="round">
          <path d="M366 742 Q 352 770 366 798" />
          <path d="M346 728 Q 324 770 346 812" />
        </g>
        {/* Speech bubble with its tail to her smile. */}
        <path
          d="M786 452 H 906 Q 940 452 940 486 V 566 Q 940 600 906 600 H 830 L 770 706 L 796 600 H 786 Q 752 600 752 566 V 486 Q 752 452 786 452 Z"
          fill="rgba(17,19,15,0.35)"
          stroke={CREAM}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <Sparkle x={130} y={560} r={20} />
      </svg>
      <Notes
        notes={[
          { text: 'de olho em **cada centímetro**', left: 48, top: 250, width: 230 },
          { text: '**escuta primeiro**, desenha depois', left: 40, top: 640, width: 210 },
        ]}
        className="text-[46px] leading-[1.02]"
        strong="font-bold text-[#F2D16B]"
      />
      <p className="absolute left-[760px] top-[470px] w-[172px] text-center text-[34px] leading-[1.02]" style={{ textShadow: SHADOW }}>
        explica tudo <span className="font-bold" style={{ color: BUTTER }}>sem arquitetês</span>
      </p>

      {/* The name on the shirt and the sticker under it, above TikTok's caption. */}
      <div className="absolute inset-x-0 top-[1110px] text-center" style={{ textShadow: '0 2px 22px rgba(0,0,0,0.55)' }}>
        <p className="text-[70px] leading-none">oi, eu sou a</p>
        <p className="text-[176px] font-bold leading-[0.95]">Beatriz!</p>
      </div>
      <svg aria-hidden className="pointer-events-none absolute inset-0" width={TT.width} height={TT.height}>
        <path d="M290 1350 C 420 1334, 640 1332, 795 1344 S 765 1356, 705 1362" fill="none" stroke={BUTTER} strokeWidth={7} strokeLinecap="round" />
        <Sparkle x={892} y={1180} r={26} />
        <Sparkle x={850} y={1232} r={13} />
      </svg>
      <p className="absolute left-1/2 top-[1410px] -translate-x-1/2 -rotate-2 whitespace-nowrap rounded-[15px] px-6 py-2.5 text-[40px] font-bold leading-none shadow-[0_8px_24px_rgba(0,0,0,0.18)]" style={{ background: BUTTER, color: INK }}>
        arquiteta de interiores
      </p>
    </div>
  )
}
