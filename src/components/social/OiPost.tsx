import Image from 'next/image'
import { Italiana, Montserrat } from 'next/font/google'
import { POST_SIZE } from '@/data/social'

/**
 * “Oi, eu sou a Beatriz”: one post that introduces Beatriz with light, fun notes around her photo,
 * each with a thin curved arrow pointing at her. The photo fills the whole post.
 *
 * The profile grid crops the post to 3:4 (about 34 px off each side): text stays 64 px or more from
 * the left and right edges.
 */

const italiana = Italiana({ subsets: ['latin'], weight: '400', display: 'swap' })
const montserrat = Montserrat({ subsets: ['latin'], weight: ['300', '400', '700'], display: 'swap' })

const { width: W, height: H } = POST_SIZE
const GROUND = '#11130F'
export const CREAM = '#EFE8DC'

export const PHOTO = {
  src: '/images/apresentacao/beatriz-camisa-azul.jpg',
  alt: 'Selfie de Beatriz sorrindo, de camisa azul-clara, à noite, num jardim com uma árvore iluminada',
}

/** Ink for the notes that sit on the light shirt. */
export const INK = '#1F2721'

/**
 * A note: plain text, with **bold** for the part that matters. The photo fills the post: notes over
 * the night garden are cream, the ones over the light-blue shirt (`onShirt`) are ink.
 */
type Note = {
  text: string
  left: number
  top: number
  width: number
  onShirt?: boolean
  arrow: { from: [number, number]; to: [number, number]; bend: number }
}

/**
 * The notes. What they say comes from what Beatriz has shared: her travel photos (most of them of
 * ceilings), CASACOR and Expo Revestir, and the three words of how she works.
 */
const notes: Note[] = [
  {
    text: 'Arquiteta de interiores, **de olho em cada centímetro**',
    left: 64,
    top: 350,
    width: 230,
    arrow: { from: [250, 476], to: [476, 604], bend: 40 },
  },
  {
    text: '**Escuta primeiro**, desenha depois',
    left: 64,
    top: 650,
    width: 200,
    arrow: { from: [236, 774], to: [388, 780], bend: 22 },
  },
  {
    text: 'Garimpa referências em **Casacor e feiras de design**',
    left: 64,
    top: 1080,
    width: 230,
    onShirt: true,
    arrow: { from: [290, 1150], to: [430, 1084], bend: -24 },
  },
  {
    text: 'Não abre mão de **uma luz quentinha** à noite',
    left: 796,
    top: 350,
    width: 220,
    arrow: { from: [812, 352], to: [736, 300], bend: -20 },
  },
  {
    text: 'Explica tudo **sem arquitetês**',
    left: 796,
    top: 610,
    width: 220,
    arrow: { from: [812, 700], to: [670, 724], bend: -22 },
  },
  {
    text: '**Colecionadora de tetos:** em viagem, só olha pra cima',
    left: 796,
    top: 1080,
    width: 220,
    onShirt: true,
    // The arrow points up, like her on a trip.
    arrow: { from: [906, 1066], to: [906, 980], bend: 16 },
  },
]

/** **bold** → <strong>, styled by `strong`. */
export function Rich({ text, strong = 'font-bold' }: { text: string; strong?: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((part, k) =>
        part.startsWith('**') ? (
          <strong key={k} className={strong}>
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={k}>{part}</span>
        ),
      )}
    </>
  )
}

/** A quadratic curve from → to, bowed sideways by `bend` px, with an open arrowhead at `to`. */
export function curve(from: [number, number], to: [number, number], bend: number) {
  const [x1, y1] = from
  const [x2, y2] = to
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const len = Math.hypot(x2 - x1, y2 - y1) || 1
  const cx = mx + (-(y2 - y1) / len) * bend
  const cy = my + ((x2 - x1) / len) * bend
  return `M ${x1} ${y1} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`
}

export function OiPost({ id }: { id?: string }) {
  const sans = { fontFamily: montserrat.style.fontFamily }
  return (
    <div id={id} data-artboard className="relative overflow-hidden" style={{ width: W, height: H, background: GROUND, color: CREAM, ...sans }}>
      {/* The photo fills the post; a soft shade at the top lets the title read over the lit tree. */}
      <Image src={PHOTO.src} alt={PHOTO.alt} fill unoptimized priority sizes="1080px" className="object-cover" />
      <div className="absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-black/70 via-black/35 to-transparent" />

      <div className="absolute inset-x-0 top-[70px] text-center" style={{ textShadow: '0 2px 24px rgba(0,0,0,0.55)' }}>
        <p className="text-[54px] font-light leading-none tracking-[0.01em]">Oi, eu sou a</p>
        <p className="mt-3 text-[156px] leading-[0.9] tracking-[0.03em]" style={{ fontFamily: italiana.style.fontFamily }}>
          BEATRIZ
        </p>
      </div>

      <svg aria-hidden className="pointer-events-none absolute inset-0" width={W} height={H}>
        <defs>
          {[CREAM, INK].map((c) => (
            <marker key={c} id={`oi-arrow-${c.slice(1)}`} viewBox="0 0 12 12" refX="10" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse" markerUnits="userSpaceOnUse">
              <path d="M1 1 L 10 6 L 1 11" fill="none" stroke={c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          ))}
          <filter id="oi-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#000" floodOpacity="0.5" />
          </filter>
        </defs>
        {notes.map((n) => {
          const c = n.onShirt ? INK : CREAM
          return (
            <path
              key={n.text}
              d={curve(n.arrow.from, n.arrow.to, n.arrow.bend)}
              fill="none"
              stroke={c}
              strokeWidth={2}
              markerEnd={`url(#oi-arrow-${c.slice(1)})`}
              filter={n.onShirt ? undefined : 'url(#oi-shadow)'}
            />
          )
        })}
      </svg>

      {notes.map((n) => (
        <p
          key={n.text}
          className="absolute text-center text-[23px] font-normal uppercase leading-[1.32] tracking-[0.02em]"
          style={{
            left: n.left,
            top: n.top,
            width: n.width,
            color: n.onShirt ? INK : CREAM,
            textShadow: n.onShirt ? 'none' : '0 1px 2px rgba(0,0,0,0.8), 0 2px 16px rgba(0,0,0,0.85), 0 0 34px rgba(0,0,0,0.5)',
          }}
        >
          <Rich text={n.text} />
        </p>
      ))}
    </div>
  )
}
