import Image from 'next/image'
import { Bricolage_Grotesque, Caveat, Cormorant_Garamond, IBM_Plex_Mono, Instrument_Serif } from 'next/font/google'
import { POST_SIZE, SOCIAL_HANDLE } from '@/data/social'
import { Monogram } from '../Monogram'

/**
 * Four versions of the welcome row of the profile grid (hello · portrait · how I work), to choose
 * from. Each version is three posts that read as one strip: the left tile goes out last, so it
 * sits at the top left. Lines, routes and waves that cross the strip are drawn once in strip
 * coordinates (3 × 1080 wide) and each tile shows its third of it, so they meet at the seams.
 *
 * The profile grid crops each post to 3:4 (about 34 px off each side): text stays 64 px or more
 * from the left and right edges.
 */

const instrument = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], display: 'swap' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], display: 'swap' })
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], display: 'swap' })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], axes: ['opsz', 'wdth'], display: 'swap' })

const { width: W, height: H } = POST_SIZE
const STRIP = W * 3

const PHOTOS = {
  retrato: { src: '/images/beatriz-retrato-2026.jpg', alt: 'Beatriz Torres sorrindo, de camisa branca, sobre fundo escuro' },
  livro: { src: '/images/apresentacao/beatriz-livro.jpg', alt: 'Beatriz espiando por cima de um livro rosa chamado Arquitetura' },
  parkGuell: { src: '/images/viagens/park-guell-colunas.jpg', alt: 'Beatriz sorrindo entre as colunas da Sala Hipóstila do Park Güell, em Barcelona' },
  jeronimos: { src: '/images/viagens/jeronimos-lisboa.jpg', alt: 'Abóbadas de pedra do Mosteiro dos Jerónimos, em Lisboa, com Beatriz pequena lá embaixo' },
  sagrada: { src: '/images/apresentacao/sagrada-familia.jpg', alt: 'Beatriz em frente à Sagrada Família, em Barcelona' },
  machuPicchu: { src: '/images/apresentacao/machu-picchu.jpg', alt: 'Beatriz sorrindo em Machu Picchu, com as ruínas e a montanha atrás' },
}

export type IntroVariant = {
  slug: string
  n: number
  name: string
  mood: string
  idea: string
  fonts: string
  palette: { name: string; hex: string }[]
}

export const introVariants: IntroVariant[] = [
  {
    slug: 'revista',
    n: 1,
    name: 'Revista',
    mood: 'Editorial, calmo',
    idea: 'Como a abertura de uma entrevista de revista: muito espaço, uma serifa elegante e o retrato numa moldura em arco, a forma mais antiga da arquitetura. Uma linha fina atravessa os três posts.',
    fonts: 'Instrument Serif · Hanken Grotesk',
    palette: [
      { name: 'Papel', hex: '#F4EFE6' },
      { name: 'Terracota', hex: '#B4532A' },
      { name: 'Tinta', hex: '#1A1A1A' },
    ],
  },
  {
    slug: 'prancha',
    n: 2,
    name: 'Prancha de CAD',
    mood: 'Criativo, nerd de arquitetura',
    idea: 'A apresentação desenhada como uma prancha no AutoCAD: tela preta, grade, cores de camada, uma cota que atravessa os três posts, chamadas apontando para o retrato e o carimbo da prancha no fim. Quem é da área reconhece na hora; quem não é acha curioso.',
    fonts: 'IBM Plex Mono',
    palette: [
      { name: 'Tela', hex: '#1B191C' },
      { name: 'Ciano', hex: '#4FD1E8' },
      { name: 'Amarelo', hex: '#F2D14B' },
      { name: 'Magenta', hex: '#FF6BC1' },
    ],
  },
  {
    slug: 'caderno',
    n: 3,
    name: 'Caderno de viagem',
    mood: 'Criativo, pessoal',
    idea: 'Páginas de um caderno pontilhado: letra à mão, polaroides presas com fita, um carimbo e uma rota tracejada que sai do primeiro post e termina num alfinete no último. Apresenta você pelo que você olha quando viaja.',
    fonts: 'Caveat · Cormorant Garamond',
    palette: [
      { name: 'Papel kraft', hex: '#EFE4CF' },
      { name: 'Vermelho', hex: '#D2573A' },
      { name: 'Mostarda', hex: '#E2B13C' },
      { name: 'Sálvia', hex: '#7E9A7A' },
      { name: 'Marinho', hex: '#2F3E5C' },
    ],
  },
  {
    slug: 'pop',
    n: 4,
    name: 'Pop',
    mood: 'Divertido, colorido',
    idea: 'Cores fortes, letra grossa e adesivos: “Oi, eu sou a Bia!”, a foto espiando por cima do livro e “3 coisas sobre mim”. Uma onda vermelha atravessa a fileira. É o mais leve e o que mais chama atenção na grade.',
    fonts: 'Bricolage Grotesque',
    palette: [
      { name: 'Chiclete', hex: '#F6B5C8' },
      { name: 'Tomate', hex: '#EB4B2F' },
      { name: 'Manteiga', hex: '#FFD34E' },
      { name: 'Turquesa', hex: '#2FB3A6' },
      { name: 'Tinta', hex: '#1C1A1A' },
    ],
  },
]

export const findIntroVariant = (slug: string) => introVariants.find((v) => v.slug === slug)

/** One tile (0 = left, 1 = middle, 2 = right) of a version, at its real size. */
export function IntroTile({ variant, index, id }: { variant: string; index: 0 | 1 | 2; id?: string }) {
  switch (variant) {
    case 'revista':
      return <Revista i={index} id={id} />
    case 'prancha':
      return <Prancha i={index} id={id} />
    case 'caderno':
      return <Caderno i={index} id={id} />
    case 'pop':
      return <Pop i={index} id={id} />
    default:
      return null
  }
}

/* ── Building blocks ─────────────────────────────────────────────────────────────────────── */

function Tile({ id, bg, color, style, className, children }: { id?: string; bg: string; color: string; style?: React.CSSProperties; className?: string; children: React.ReactNode }) {
  return (
    <div id={id} data-artboard className={`relative overflow-hidden ${className ?? ''}`} style={{ width: W, height: H, background: bg, color, ...style }}>
      {children}
    </div>
  )
}

/** An SVG over the whole tile that shows this tile's third of a drawing made across the strip. */
function Strip({ i, children, className }: { i: number; children: React.ReactNode; className?: string }) {
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 ${className ?? ''}`} width={W} height={H} viewBox={`${i * W} 0 ${W} ${H}`}>
      {children}
    </svg>
  )
}

function Photo({ photo, className, style, position, priority }: { photo: { src: string; alt: string }; className?: string; style?: React.CSSProperties; position?: string; priority?: boolean }) {
  return (
    <div className={`absolute overflow-hidden ${className ?? ''}`} style={style}>
      <Image src={photo.src} alt={photo.alt} fill unoptimized priority={priority} sizes="1080px" className="object-cover" style={{ objectPosition: position }} />
    </div>
  )
}

/* ── 1 · Revista ─────────────────────────────────────────────────────────────────────────── */

const R = { paper: '#F4EFE6', terracotta: '#B4532A', ink: '#1A1A1A', soft: '#5B544C' }

function Revista({ i, id }: { i: number; id?: string }) {
  const serif = { fontFamily: instrument.style.fontFamily }
  return (
    <Tile id={id} bg={R.paper} color={R.ink} className="font-sans">
      {/* Two fine rules across the strip, like the running head and foot of a magazine page. */}
      <Strip i={i}>
        <line x1={88} x2={STRIP - 88} y1={120} y2={120} stroke={R.ink} strokeOpacity={0.35} strokeWidth={2} />
        <line x1={88} x2={STRIP - 88} y1={1236} y2={1236} stroke={R.terracotta} strokeWidth={3} />
      </Strip>

      {i === 0 && (
        <>
          <p className="absolute left-[88px] top-[66px] text-[19px] font-semibold uppercase tracking-[0.26em]">Beatriz Torres</p>
          <p className="absolute left-[78px] top-[170px] text-[400px] leading-[0.82] tracking-[-0.03em]" style={serif}>
            Olá.
          </p>
          <p className="absolute left-[88px] top-[560px] text-[118px] italic leading-[0.95] tracking-[-0.02em]" style={{ ...serif, color: R.terracotta }}>
            eu sou a
            <br />
            Beatriz.
          </p>
          <p className="absolute left-[88px] top-[870px] w-[860px] text-[34px] leading-[1.42]" style={{ color: R.soft }}>
            Arquiteta de interiores. Projeto studios e apês de até 60&nbsp;m², e passo as viagens olhando para o teto.
          </p>
          <p className="absolute left-[88px] top-[1262px] text-[20px] font-semibold tracking-[0.04em]" style={{ color: R.terracotta }}>
            {SOCIAL_HANDLE}
          </p>
        </>
      )}

      {i === 1 && (
        <>
          <p className="absolute inset-x-0 top-[66px] text-center text-[19px] font-semibold uppercase tracking-[0.26em]" style={{ color: R.soft }}>
            Apresentação
          </p>
          {/* An arch, and a fine terracotta arch around it. */}
          <div
            aria-hidden
            className="absolute left-[134px] top-[160px] h-[956px] w-[812px]"
            style={{ border: `2px solid ${R.terracotta}`, borderRadius: '406px 406px 0 0' }}
          />
          <Photo photo={PHOTOS.retrato} priority position="center 18%" className="left-[160px] top-[186px] h-[930px] w-[760px]" style={{ borderRadius: '380px 380px 0 0' }} />
          <p className="absolute inset-x-0 top-[1140px] text-center text-[52px] italic leading-none" style={serif}>
            Beatriz Torres
          </p>
          <p className="absolute inset-x-0 top-[1262px] text-center text-[19px] font-semibold uppercase tracking-[0.26em]" style={{ color: R.soft }}>
            Arquiteta de interiores
          </p>
        </>
      )}

      {i === 2 && (
        <>
          <p className="absolute right-[88px] top-[66px] text-[19px] font-semibold uppercase tracking-[0.26em]">Arquitetura &amp; interiores</p>
          <p className="absolute left-[88px] top-[188px] text-[21px] font-semibold uppercase tracking-[0.24em]" style={{ color: R.terracotta }}>
            Três palavras que me guiam
          </p>
          <ol className="absolute left-[88px] top-[260px]">
            {['Escuta.', 'Medida.', 'Clareza.'].map((word, k) => (
              <li key={word} className="flex items-baseline gap-7">
                <span className="w-[64px] text-[46px] italic" style={{ ...serif, color: R.terracotta }}>
                  {['i.', 'ii.', 'iii.'][k]}
                </span>
                <span className="text-[184px] leading-[1.02] tracking-[-0.03em]" style={serif}>
                  {word}
                </span>
              </li>
            ))}
          </ol>
          <p className="absolute left-[88px] top-[930px] w-[880px] text-[34px] leading-[1.42]" style={{ color: R.soft }}>
            Primeiro eu escuto como a casa é vivida. Depois confiro cada centímetro. E explico tudo sem arquitetês.
          </p>
          <p className="absolute right-[88px] top-[1262px] text-[20px] font-semibold tracking-[0.04em]" style={{ color: R.terracotta }}>
            cada centímetro conta
          </p>
        </>
      )}
    </Tile>
  )
}

/* ── 2 · Prancha de CAD ──────────────────────────────────────────────────────────────────── */

const C = { screen: '#1B191C', cyan: '#4FD1E8', yellow: '#F2D14B', magenta: '#FF6BC1', white: '#EDEDED', gray: '#8E9499', grip: '#3D7BFF' }

/** The model-space grid, 54 px, so it lines up across the three tiles. */
const cadGrid = (opacity: number): React.CSSProperties => ({
  backgroundImage: `linear-gradient(rgba(255,255,255,${opacity}) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,${opacity}) 1px, transparent 1px)`,
  backgroundSize: '54px 54px',
})

/** Architectural tick: a short slash at the end of a dimension line. */
const Tick = ({ x, y, color }: { x: number; y: number; color: string }) => <line x1={x - 14} y1={y + 14} x2={x + 14} y2={y - 14} stroke={color} strokeWidth={3} />

function Prancha({ i, id }: { i: number; id?: string }) {
  const mono = { fontFamily: plexMono.style.fontFamily }
  return (
    <Tile id={id} bg={C.screen} color={C.white} style={{ ...mono, ...(i !== 1 ? cadGrid(0.06) : {}) }}>
      {i === 1 && <Photo photo={PHOTOS.retrato} priority className="inset-0" />}
      {i === 1 && <div aria-hidden className="absolute inset-0" style={cadGrid(0.035)} />}

      {/* One dimension line across the strip, with its extension lines and the figure in the middle. */}
      <Strip i={i}>
        <line x1={88} x2={STRIP - 88} y1={72} y2={72} stroke={C.yellow} strokeWidth={2} />
        <line x1={88} x2={88} y1={44} y2={96} stroke={C.yellow} strokeWidth={2} strokeOpacity={0.6} />
        <line x1={STRIP - 88} x2={STRIP - 88} y1={44} y2={96} stroke={C.yellow} strokeWidth={2} strokeOpacity={0.6} />
        <Tick x={88} y={72} color={C.yellow} />
        <Tick x={STRIP - 88} y={72} color={C.yellow} />
        <rect x={STRIP / 2 - 250} y={52} width={500} height={40} fill={C.screen} />
        <text x={STRIP / 2} y={81} textAnchor="middle" fill={C.yellow} fontSize={24} fontFamily={plexMono.style.fontFamily}>
          3240 · cada centímetro conta
        </text>
      </Strip>

      <p className="absolute right-[88px] top-[110px] text-[18px] tracking-[0.12em]" style={{ color: C.gray }}>
        PRANCHA 0{i + 1}/03
      </p>

      {i === 0 && (
        <>
          <p className="absolute left-[88px] top-[110px] text-[18px] tracking-[0.12em]" style={{ color: C.gray }}>
            BEATRIZ_TORRES.dwg
          </p>
          <p className="absolute left-[88px] top-[236px] text-[22px] font-medium tracking-[0.1em]" style={{ color: C.yellow }}>
            CAMADA: APRESENTAÇÃO
          </p>
          <p className="absolute left-[80px] top-[300px] text-[150px] font-semibold leading-[1] tracking-[-0.04em]">Olá,</p>
          <p className="absolute left-[88px] top-[462px] text-[78px] leading-[1] tracking-[-0.03em]" style={{ color: C.gray }}>
            eu sou a
          </p>
          <p className="absolute left-[80px] top-[552px] flex items-end text-[168px] font-semibold leading-[1] tracking-[-0.05em]" style={{ color: C.cyan }}>
            Beatriz
            <span aria-hidden className="mb-[22px] ml-3 inline-block h-[128px] w-[62px]" style={{ background: C.cyan }} />
          </p>
          <ul className="absolute left-[88px] top-[810px] space-y-4 text-[30px] leading-[1.3]" style={{ color: C.white }}>
            {['arquiteta de interiores', 'studios e apês até 60 m²', 'olhar treinado para tetos'].map((t) => (
              <li key={t}>
                <span style={{ color: C.yellow }}>›</span> {t}
              </li>
            ))}
          </ul>
          <div className="absolute left-[88px] right-0 top-[1170px] border-t pt-5 text-[26px]" style={{ borderColor: '#3A3A3F', color: C.gray }}>
            Comando: <span style={{ color: C.white }}>APRESENTAR</span> <span style={{ color: C.yellow }}>[Enter]</span>
          </div>
        </>
      )}

      {i === 1 && (
        <>
          {/* The portrait, selected: dashed box, blue grips, its file name. */}
          <svg aria-hidden className="pointer-events-none absolute inset-0" width={W} height={H}>
            <rect x={232} y={150} width={640} height={1240} fill="none" stroke={C.cyan} strokeWidth={2} strokeDasharray="14 10" />
            {[
              [232, 150],
              [552, 150],
              [872, 150],
              [232, 770],
              [872, 770],
            ].map(([x, y]) => (
              <rect key={`${x}-${y}`} x={x - 10} y={y - 10} width={20} height={20} fill={C.grip} stroke="#fff" strokeWidth={2} />
            ))}
            {/* Callout 1: the smile. */}
            <circle cx={560} cy={440} r={48} fill="none" stroke={C.yellow} strokeWidth={3} />
            <polyline points="514,426 300,300 88,300" fill="none" stroke={C.yellow} strokeWidth={2.5} />
            <circle cx={88} cy={300} r={5} fill={C.yellow} />
            {/* Callout 2: the hands. */}
            <circle cx={345} cy={1110} r={64} fill="none" stroke={C.magenta} strokeWidth={3} />
            <polyline points="290,1080 190,1000 88,1000" fill="none" stroke={C.magenta} strokeWidth={2.5} />
            <circle cx={88} cy={1000} r={5} fill={C.magenta} />
          </svg>
          <p className="absolute left-[232px] top-[112px] text-[20px]" style={{ color: C.cyan }}>
            RETRATO_2026.jpg
          </p>
          <p className="absolute left-[88px] top-[168px] w-[140px] text-[22px] leading-[1.3] tracking-[0.04em]" style={{ color: C.yellow }}>
            SORRISO
            <br />
            DE OBRA
            <br />
            ENTREGUE
          </p>
          <p className="absolute left-[88px] top-[898px] w-[140px] text-[22px] leading-[1.3] tracking-[0.04em]" style={{ color: C.magenta }}>
            MÃOS QUE
            <br />
            DESENHAM
          </p>
          <p className="absolute bottom-[40px] right-[88px] rounded-[6px] px-3 py-1 text-[20px]" style={{ color: C.white, background: 'rgba(27,25,28,0.8)' }}>
            ESCALA 1:1
          </p>
        </>
      )}

      {i === 2 && (
        <>
          <p className="absolute left-[88px] top-[236px] text-[22px] font-medium tracking-[0.1em]" style={{ color: C.yellow }}>
            LEGENDA
          </p>
          <p className="absolute left-[84px] top-[284px] text-[72px] font-semibold leading-[1.02] tracking-[-0.03em]">
            Como eu
            <br />
            projeto
          </p>
          <ol className="absolute left-[88px] right-[88px] top-[500px] space-y-12">
            {[
              { name: 'ESCUTA', text: 'entender a rotina antes de desenhar', color: C.cyan, dash: undefined },
              { name: 'MEDIDA', text: 'cada móvel conferido antes de comprar', color: C.yellow, dash: '18 12' },
              { name: 'CLAREZA', text: 'tudo explicado, sem arquitetês', color: C.magenta, dash: '3 10' },
            ].map((l, k) => (
              <li key={l.name} className="flex items-start gap-8">
                <svg aria-hidden width={110} height={60} className="mt-3 shrink-0">
                  <line x1={0} x2={110} y1={30} y2={30} stroke={l.color} strokeWidth={6} strokeDasharray={l.dash} strokeLinecap={l.dash === '3 10' ? 'round' : 'butt'} />
                </svg>
                <div>
                  <p className="text-[54px] font-semibold leading-[1.1]" style={{ color: l.color }}>
                    0{k + 1} {l.name}
                  </p>
                  <p className="mt-1 text-[27px] leading-[1.35]" style={{ color: C.white }}>
                    {l.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {/* Title block of the drawing sheet. */}
          <div className="absolute left-[88px] right-[88px] top-[1020px] grid grid-cols-[150px_1fr] border-2 text-[18px] tracking-[0.08em]" style={{ borderColor: C.white }}>
            <div className="row-span-2 flex items-center justify-center border-r-2" style={{ borderColor: C.white }}>
              <Monogram weight={3} className="h-[110px] w-auto" />
            </div>
            <div className="border-b-2 px-6 py-4" style={{ borderColor: C.white }}>
              <p style={{ color: C.gray }}>PROJETO</p>
              <p className="mt-1 text-[34px] font-semibold tracking-[-0.01em]">Beatriz Torres</p>
            </div>
            <div className="grid grid-cols-3">
              {[
                ['ASSUNTO', 'quem sou'],
                ['ESCALA', '1:1'],
                ['PRANCHA', '03/03'],
              ].map(([k, v], n) => (
                <div key={k} className={`px-6 py-3 ${n < 2 ? 'border-r-2' : ''}`} style={{ borderColor: C.white }}>
                  <p style={{ color: C.gray }}>{k}</p>
                  <p className="mt-1 text-[24px] tracking-normal">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </Tile>
  )
}

/* ── 3 · Caderno de viagem ───────────────────────────────────────────────────────────────── */

const K = { paper: '#EFE4CF', dot: '#CDBC9B', ink: '#2B2622', red: '#D2573A', mustard: '#E2B13C', sage: '#7E9A7A', navy: '#2F3E5C' }

function Tape({ color, className, style }: { color: string; className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden className={`absolute h-[46px] w-[190px] ${className ?? ''}`} style={{ background: color, opacity: 0.85, ...style }} />
}

function Polaroid({
  photo,
  caption,
  className,
  rotate,
  imageHeight,
  captionSize,
  position,
  children,
}: {
  photo: { src: string; alt: string }
  caption: string
  className: string
  rotate: number
  imageHeight: number
  captionSize: number
  position?: string
  children?: React.ReactNode
}) {
  return (
    <div className={`absolute bg-white p-[26px] pb-0 shadow-[0_18px_30px_-14px_rgba(43,38,34,0.45)] ${className}`} style={{ transform: `rotate(${rotate}deg)` }}>
      <div className="relative w-full overflow-hidden" style={{ height: imageHeight }}>
        <Image src={photo.src} alt={photo.alt} fill unoptimized sizes="800px" className="object-cover" style={{ objectPosition: position }} />
      </div>
      <p className="py-3 text-center leading-none" style={{ fontFamily: caveat.style.fontFamily, fontSize: captionSize, color: K.ink }}>
        {caption}
      </p>
      {children}
    </div>
  )
}

/** A little hand-drawn arrow. */
function Arrow({ className, color }: { className: string; color: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 160" className={`absolute ${className}`} fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 20 C 70 10, 150 40, 170 130" />
      <path d="M140 110 L 172 136 L 188 96" />
    </svg>
  )
}

function Caderno({ i, id }: { i: number; id?: string }) {
  const hand = { fontFamily: caveat.style.fontFamily }
  const serif = { fontFamily: cormorant.style.fontFamily }
  return (
    <Tile
      id={id}
      bg={K.paper}
      color={K.ink}
      style={{ backgroundImage: `radial-gradient(${K.dot} 1.8px, transparent 1.8px)`, backgroundSize: '45px 45px', backgroundPosition: '22px 22px' }}
    >
      {/* The route: from the first page to a pin on the last. */}
      <Strip i={i}>
        <circle cx={120} cy={1226} r={10} fill={K.red} />
        <path
          d="M120 1226 C 500 1300, 900 1150, 1300 1240 S 1950 1300, 2160 1240 S 2400 1150, 2470 1222"
          fill="none"
          stroke={K.red}
          strokeWidth={5}
          strokeDasharray="18 14"
          strokeLinecap="round"
        />
        {/* Map pin at the end. */}
        <g transform="translate(2470 1226)">
          <path d="M0 -6 C -26 -6, -40 -40, -20 -62 C -8 -76, 8 -76, 20 -62 C 40 -40, 26 -6, 0 -6 Z" transform="translate(0 0)" fill={K.red} />
          <circle cx={0} cy={-48} r={9} fill={K.paper} />
        </g>
      </Strip>

      {i === 0 && (
        <>
          <p className="absolute left-[80px] top-[96px] -rotate-[5deg] text-[240px] font-bold leading-none" style={{ ...hand, color: K.red }}>
            Olá!
          </p>
          <p className="absolute left-[88px] top-[380px] text-[104px] font-semibold leading-[0.95] tracking-[-0.01em]" style={serif}>
            eu sou a
            <br />
            <em className="italic" style={{ color: K.navy }}>
              Beatriz
            </em>
          </p>
          <p className="absolute left-[88px] top-[620px] w-[560px] text-[50px] leading-[1.1]" style={hand}>
            arquiteta de interiores e colecionadora de tetos
          </p>
          <Arrow className="left-[300px] top-[790px] h-[150px] w-[190px]" color={K.ink} />
          <Polaroid photo={PHOTOS.jeronimos} caption="Lisboa" position="center 28%" rotate={5} imageHeight={360} captionSize={46} className="left-[520px] top-[800px] w-[430px]">
            <Tape color={K.mustard} className="-top-5 left-1/2 -translate-x-1/2 -rotate-3" />
          </Polaroid>
        </>
      )}

      {i === 1 && (
        <Polaroid photo={PHOTOS.parkGuell} caption="eu, em Barcelona" position="center 35%" rotate={-2.5} imageHeight={800} captionSize={70} className="left-[120px] top-[130px] w-[840px]">
          <Tape color={K.red} className="-left-12 top-6 -rotate-[38deg]" />
          <Tape color={K.sage} className="-right-12 top-6 rotate-[38deg]" />
          {/* Passport-style stamp. */}
          <svg aria-hidden viewBox="0 0 240 240" className="absolute -bottom-16 -right-16 h-[240px] w-[240px] rotate-[14deg]">
            <defs>
              <path id="stamp-ring" d="M120 120 m -86 0 a 86 86 0 1 1 172 0 a 86 86 0 1 1 -172 0" />
            </defs>
            <circle cx={120} cy={120} r={112} fill="none" stroke={K.navy} strokeWidth={5} opacity={0.85} />
            <circle cx={120} cy={120} r={64} fill="none" stroke={K.navy} strokeWidth={3} opacity={0.85} />
            <text fill={K.navy} fontSize={26} fontFamily={plexMono.style.fontFamily} letterSpacing={6} opacity={0.85}>
              <textPath href="#stamp-ring">BARCELONA · ESPANHA ·</textPath>
            </text>
            <text x={120} y={134} textAnchor="middle" fill={K.navy} fontSize={42} fontWeight={600} fontFamily={plexMono.style.fontFamily} opacity={0.85}>
              BCN
            </text>
          </svg>
        </Polaroid>
      )}

      {i === 2 && (
        <>
          <p className="absolute left-[88px] top-[150px] text-[78px] font-bold leading-none" style={{ ...hand, color: K.red }}>
            o que eu levo na mala:
          </p>
          <ol className="absolute left-[88px] top-[290px] space-y-8">
            {[
              ['escuta', 'ouvir antes de desenhar'],
              ['medida', 'cada centímetro conta'],
              ['clareza', 'sem arquitetês'],
            ].map(([word, note]) => (
              <li key={word} className="flex items-start gap-7">
                <svg aria-hidden viewBox="0 0 80 80" className="mt-6 h-[70px] w-[70px] shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 10 C 30 6, 56 8, 72 9 C 73 30, 72 56, 71 72 C 50 73, 26 72, 9 71 C 7 50, 8 28, 8 10 Z" stroke={K.ink} strokeWidth={4} />
                  <path d="M18 40 L 34 58 L 76 4" stroke={K.red} strokeWidth={7} />
                </svg>
                <div>
                  <p className="text-[104px] font-semibold leading-[0.95]" style={serif}>
                    {word}
                  </p>
                  <p className="text-[44px] leading-none" style={{ ...hand, color: K.navy }}>
                    {note}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <Polaroid photo={PHOTOS.sagrada} caption="Barcelona" position="center 30%" rotate={-6} imageHeight={290} captionSize={40} className="left-[430px] top-[900px] w-[340px]">
            <Tape color={K.sage} className="-top-5 left-1/2 w-[120px] -translate-x-1/2 rotate-6" />
          </Polaroid>
          <Polaroid photo={PHOTOS.machuPicchu} caption="Machu Picchu" position="center 40%" rotate={7} imageHeight={290} captionSize={40} className="left-[690px] top-[870px] w-[340px]">
            <Tape color={K.mustard} className="-top-5 left-1/2 w-[120px] -translate-x-1/2 -rotate-6" />
          </Polaroid>
        </>
      )}
    </Tile>
  )
}

/* ── 4 · Pop ─────────────────────────────────────────────────────────────────────────────── */

const P = { pink: '#F6B5C8', tomato: '#EB4B2F', butter: '#FFD34E', teal: '#2FB3A6', ink: '#1C1A1A', cream: '#FFF6E8' }

/** A sine wave across the whole strip. */
const wave = (() => {
  const y = 1196
  const amp = 34
  const period = 216
  let d = `M -20 ${y}`
  for (let x = -20; x <= STRIP + 20; x += period / 2) {
    const k = Math.round((x + 20) / (period / 2))
    d += ` Q ${x + period / 4} ${y + (k % 2 === 0 ? -amp : amp) * 2} ${x + period / 2} ${y}`
  }
  return d
})()

/** A starburst sticker. */
function Burst({ points = 16, r, inner, fill, className, style }: { points?: number; r: number; inner: number; fill: string; className?: string; style?: React.CSSProperties }) {
  const d = Array.from({ length: points * 2 }, (_, k) => {
    const a = (Math.PI * k) / points - Math.PI / 2
    const rr = k % 2 === 0 ? r : inner
    return `${(r + rr * Math.cos(a)).toFixed(1)},${(r + rr * Math.sin(a)).toFixed(1)}`
  }).join(' ')
  return (
    <svg aria-hidden viewBox={`0 0 ${r * 2} ${r * 2}`} className={`absolute ${className ?? ''}`} style={{ width: r * 2, height: r * 2, ...style }}>
      <polygon points={d} fill={fill} />
    </svg>
  )
}

/** Four-point sparkle. */
function Sparkle({ size, color, className }: { size: number; color: string; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={`absolute ${className}`} style={{ width: size, height: size }}>
      <path d="M50 0 C 54 38, 62 46, 100 50 C 62 54, 54 62, 50 100 C 46 62, 38 54, 0 50 C 38 46, 46 38, 50 0 Z" fill={color} />
    </svg>
  )
}

function Pop({ i, id }: { i: number; id?: string }) {
  const grotesk = { fontFamily: bricolage.style.fontFamily }
  const bg = [P.pink, P.ink, P.butter][i]
  return (
    <Tile id={id} bg={bg} color={P.ink} style={grotesk}>
      {i === 1 && <Photo photo={PHOTOS.livro} priority position="center 20%" className="inset-0" />}

      {i === 0 && (
        <>
          <p className="absolute left-[76px] top-[110px] text-[330px] font-extrabold leading-[0.82] tracking-[-0.05em]" style={{ fontStretch: '80%' }}>
            Oi,
          </p>
          <p className="absolute left-[88px] top-[420px] text-[96px] font-bold leading-none tracking-[-0.03em]">eu sou a</p>
          <Burst r={250} inner={200} fill={P.butter} className="left-[330px] top-[470px] rotate-12" />
          <p className="absolute left-[72px] top-[520px] text-[372px] font-extrabold leading-[0.82] tracking-[-0.06em]" style={{ color: P.tomato, fontStretch: '80%' }}>
            Bia!
          </p>
          <p className="absolute left-[88px] top-[930px] rounded-full border-[4px] px-8 py-4 text-[32px] font-semibold" style={{ borderColor: P.ink, background: P.cream }}>
            Beatriz Torres · arquiteta de interiores
          </p>
          <Sparkle size={90} color={P.ink} className="right-[110px] top-[140px]" />
          <Sparkle size={50} color={P.ink} className="right-[230px] top-[300px]" />
        </>
      )}

      {i === 1 && (
        <>
          {/* Speech bubble pointing at her eyes. */}
          <div className="absolute right-[70px] top-[170px] -rotate-6">
            <div className="rounded-[46px] border-[5px] px-10 py-7 text-[62px] font-extrabold leading-none tracking-[-0.03em]" style={{ background: P.butter, borderColor: P.ink }}>
              psiu, sou eu!
            </div>
            <svg aria-hidden viewBox="0 0 80 70" className="absolute -bottom-[56px] left-[60px] h-[70px] w-[80px]">
              <path d="M8 0 L 4 64 L 70 0" fill={P.butter} stroke={P.ink} strokeWidth={5} strokeLinejoin="round" />
              <rect x={6} y={-6} width={66} height={8} fill={P.butter} />
            </svg>
          </div>
          {/* Round sticker. */}
          <div className="absolute left-[56px] top-[930px] flex h-[250px] w-[250px] -rotate-12 items-center justify-center rounded-full border-[5px] text-center text-[38px] font-extrabold leading-[1] tracking-[-0.02em]" style={{ background: P.teal, borderColor: P.ink, color: P.cream }}>
            leitura de
            <br />
            cabeceira
          </div>
          <Sparkle size={70} color={P.butter} className="left-[120px] top-[190px]" />
        </>
      )}

      {i === 2 && (
        <>
          <p className="absolute left-[80px] top-[110px] text-[196px] font-extrabold leading-[0.86] tracking-[-0.05em]" style={{ fontStretch: '80%' }}>
            3 coisas
          </p>
          <p className="absolute left-[88px] top-[290px] text-[112px] font-extrabold leading-none tracking-[-0.04em]" style={{ color: P.tomato }}>
            sobre mim
          </p>
          <ol className="absolute left-[88px] right-[88px] top-[490px] space-y-14">
            {['Só projeto apê pequeno: até 60\u00a0m².', 'Trabalho online, com gente de qualquer cidade.', 'Em viagem, fotografo mais teto do que paisagem.'].map((t, k) => (
              <li key={t} className="flex items-center gap-8">
                <span className="flex h-[104px] w-[104px] shrink-0 items-center justify-center rounded-full text-[60px] font-extrabold" style={{ background: P.ink, color: P.butter }}>
                  {k + 1}
                </span>
                <span className="text-[56px] font-bold leading-[1.06] tracking-[-0.02em]">{t}</span>
              </li>
            ))}
          </ol>
          <Sparkle size={80} color={P.tomato} className="right-[90px] top-[150px]" />
        </>
      )}

      {/* The wave across the strip. */}
      <Strip i={i}>
        <path d={wave} fill="none" stroke={P.tomato} strokeWidth={22} strokeLinecap="round" />
      </Strip>
    </Tile>
  )
}
