// The Instagram posts, in the order they go out, with the slides of each carousel and the
// caption: the services and how it works, the welcome row, then a kitchen between two travel posts.
// Rendered at /social (review page) and /social/[slug] (real size, for export), and exported to
// PNG with `npm run social:export`.
//
// The profile grid shows the newest post at the top left, so the posting order is the grid read
// from the bottom right to the top left. `grid` below is the grid as it looks once all are out;
// the welcome row is one photo across three posts (OiFileira). It stays in one row only while the
// number of posts newer than it is a multiple of three, so after it posts go out three at a time.
//
// Photos of Beatriz's own work come from src/data/work.ts, so the alt texts match the site.

import { work } from './work'
import { socialPosts, type SocialPost } from './social'
import { support } from './support'
import { WHATSAPP_DISPLAY } from '@/lib/site'

/** `fit: 'contain'` shows the whole image on white, for drawings; photos fill their frame. */
export type FeedImage = { src: string; alt: string; fit?: 'contain' }
export type ChipImage = FeedImage & { chip: string }

export type Slide =
  /** A service post from src/data/social.ts, unchanged. */
  | { kind: 'service'; post: SocialPost }
  /** One post of the welcome row: the photo of Beatriz in the middle, the garden continued on each side. */
  | { kind: 'oi'; part: 'esquerda' | 'centro' | 'direita' }
  /** First slide of a carousel: the tile shown in the grid. */
  | { kind: 'cover'; image: FeedImage; chip: string; title: [string, string]; facts: string }
  /** First slide of a finished project: the room full bleed, marked as done, so it does not look like a service. */
  | { kind: 'project'; image: FeedImage; tag: string; title: [string, string] }
  /** First slide of a travel post: Beatriz at a building, full bleed, the place and the title on top. */
  | { kind: 'place'; image: FeedImage; place: string; title: [string, string] }
  /** One photo with a sentence under it. */
  | { kind: 'photo'; image: ChipImage; text: string }
  /** Two photos of the same corner side by side (3D and finished). */
  | { kind: 'compare'; eyebrow: string; title: string; left: ChipImage; right: ChipImage; text: string }
  /** A drawing of the project (plan or elevation) above a photo of the same wall, or alone. */
  | { kind: 'drawing'; eyebrow: string; title: string; drawing: ChipImage; photo?: ChipImage; photoPosition?: string; text: string }
  /** A photo and a short list. */
  | { kind: 'details'; eyebrow: string; title: string; image: ChipImage; items: string[] }
  /** Numbered steps, up to three per slide. */
  | { kind: 'steps'; steps: { n: number; title: string; text: string }[] }
  /** Last slide: dark, an invitation to get in touch and what to send. No prices, no phone. */
  | { kind: 'cta'; eyebrow: string; title: [string, string]; text: string; send: string[] }

export type FeedPost = {
  slug: string
  /** Posting order, from 1. */
  order: number
  /** Short name, shown in the header of each slide and on the review page. */
  label: string
  caption: string
  slides: Slide[]
}

/** A photo of Beatriz's work, with the alt text from work.ts. */
function photo(src: string, chip: string): ChipImage {
  for (const item of work)
    for (const view of item.views)
      for (const stage of view.stages) if (stage.src === src) return { src, alt: stage.alt, chip }
  throw new Error(`Photo ${src} is not in src/data/work.ts`)
}

/**
 * An image that is only on Instagram, not on the site: build photos and drawings of a project.
 * Drawings take `fit: 'contain'` so they are never cropped.
 */
const file = (src: string, alt: string, chip: string, fit?: 'contain'): ChipImage => ({ src, alt, chip, fit })

const oiTags = '#arquiteturadeinteriores #arquiteta #projetodeinteriores #designdeinteriores #projetoonline'

const cozinhaTags = '#arquiteturadeinteriores #projetodeinteriores #cozinhaplanejada #marcenariasobmedida #projetoexecutivo'

const service = (slug: SocialPost['slug']): Slide => {
  const post = socialPosts.find((p) => p.slug === slug)
  if (!post) throw new Error(`No service post ${slug}`)
  return { kind: 'service', post }
}

// Instagram takes at most 5 hashtags per post (since December 2025), so every caption ends with exactly 5.
const hashtags = '#arquiteturadeinteriores #apartamentopequeno #projetodeinteriores #primeiroape #projetoonline'

const pilarTags = '#arquiteturadeinteriores #projetodeinteriores #apartamentopequeno #parkguell #barcelona'

const lisboaTags = '#arquiteturadeinteriores #arquiteta #arquitetura #lisboa #mosteirodosjeronimos'

/**
 * Posted as the first comment on every post and pinned: the phone stays out of the images and
 * the captions, and the bio carries the WhatsApp link.
 */
export const FIRST_COMMENT = `Vamos conversar? WhatsApp ${WHATSAPP_DISPLAY.replace('+55 ', '')} ou pelo link da bio.`

export const feed: FeedPost[] = [
  {
    slug: 'apartamento-completo',
    order: 1,
    label: 'Apartamento completo',
    slides: [service('apartamento-completo')],
    caption: `Apartamento completo, para studios e apês de até 60 m².

Todos os ambientes com um conceito só, do layout aos acabamentos. São até 10 imagens 3D, o memorial descritivo (a lista de cada material e acabamento) e o caderno técnico, o manual com os desenhos e as medidas que o marceneiro e o pedreiro seguem.

Comprou na planta? Dá para deixar tudo decidido antes das chaves e começar a obra assim que receber o imóvel.

Me mande a planta do apê pelo WhatsApp. O link está na bio.

${hashtags}`,
  },
  {
    slug: 'projeto-por-ambiente',
    order: 2,
    label: 'Projeto por ambiente',
    slides: [service('projeto-por-ambiente')],
    caption: `Projeto por ambiente, para o cômodo que vai passar por reforma: cozinha, banheiro, sala.

Além do desenho de onde fica cada móvel, entram as imagens 3D, o detalhamento da marcenaria e das bancadas, a iluminação e os revestimentos. E o caderno técnico, para o marceneiro executar sem precisar me ligar a cada dúvida. Se ligar, eu respondo: as dúvidas da obra têm suporte por ${support.questionsDays} dias depois da entrega.

Mande a planta do cômodo pelo WhatsApp. O link está na bio.

${hashtags}`,
  },
  {
    slug: 'consultoria',
    order: 3,
    label: 'Consultoria de interiores',
    slides: [service('consultoria')],
    caption: `Consultoria de interiores, para quem vai mobiliar sem obra.

Você escolhe um ambiente. A gente conversa por vídeo, eu desenho onde fica cada móvel e monto o moodboard, um painel com as cores e os materiais numa folha só. Você recebe tudo em PDF, com o tipo, a medida e a cor de cada peça, para comprar na loja que preferir.

Me conte pelo WhatsApp qual ambiente quer resolver e a sua cidade. O link está na bio.

${hashtags}`,
  },
  {
    slug: 'como-funciona',
    order: 4,
    label: 'Como funciona',
    slides: [
      {
        kind: 'cover',
        image: { src: '/images/beatriz-obra.jpg', alt: 'Beatriz numa obra, abrindo a porta de um armário branco com puxador de madeira' },
        chip: 'Passo a passo',
        title: ['Como funciona o', 'projeto online'],
        facts: 'Para qualquer cidade, sem visita',
      },
      {
        kind: 'steps',
        steps: [
          { n: 1, title: 'Mande uma mensagem', text: 'Diga o ambiente ou a metragem e a sua cidade. Eu respondo com o prazo e os próximos passos.' },
          { n: 2, title: 'Planta, fotos e medidas', text: 'Foto de celular e medidas com trena bastam. Eu explico o que medir.' },
          { n: 3, title: 'Briefing por vídeo', text: 'Uma conversa sobre a sua rotina, o seu estilo, o seu orçamento e o que fica ou sai.' },
        ],
      },
      {
        kind: 'steps',
        steps: [
          { n: 4, title: 'Layout e 3D', text: 'O desenho de onde fica cada móvel e as imagens 3D. Você aprova cada etapa antes da próxima.' },
          { n: 5, title: 'Projeto em PDF', text: 'Nos projetos, vem também o caderno técnico: o manual da obra, com os desenhos e as medidas.' },
          { n: 6, title: 'Suporte à obra', text: `Dúvidas do marceneiro e do pedreiro respondidas por WhatsApp por ${support.questionsDays} dias.` },
        ],
      },
      {
        kind: 'cta',
        eyebrow: 'Para começar',
        title: ['Me conte o que quer', 'resolver'],
        text: 'Me chame no WhatsApp pelo link da bio. Eu indico o serviço que faz sentido para você e explico os próximos passos.',
        send: ['Qual ambiente quer resolver', 'A planta ou a metragem', 'A cidade onde fica o imóvel'],
      },
    ],
    caption: `Atendo clientes de qualquer cidade, e quase todo mundo me pergunta como funciona um projeto de interiores online.

Você me manda a planta, ou as medidas feitas com trena mesmo, e fotos do celular. A gente faz o briefing por vídeo: rotina, estilo, orçamento, o que fica e o que sai. Eu desenho o layout, que mostra onde fica cada móvel, e as imagens 3D. Você aprova cada etapa antes de eu passar para a próxima.

No fim, você recebe tudo em PDF. Nos projetos, vem junto o caderno técnico que o marceneiro e o pedreiro seguem. E depois da entrega eu continuo respondendo as dúvidas da obra por ${support.questionsDays} dias.

Arraste para ver as etapas.

${hashtags}`,
  },
  // The welcome row: one photo across three posts (src/components/social/OiFileira.tsx).
  {
    slug: 'oi-tetos',
    order: 5,
    label: 'Oi · direita',
    slides: [{ kind: 'oi', part: 'direita' }],
    caption: `Duas manias minhas.

A primeira: em viagem, eu olho pra cima. Igreja, palácio, estação de trem: metade das minhas fotos é de teto. É onde a arquitetura mais se arrisca, e eu sempre volto com alguma ideia de luz, de altura ou de material.

A segunda: explicar tudo sem arquitetês. O projeto pode ser técnico, a conversa não precisa ser.

Estes três posts formam uma foto só: veja no perfil.

${oiTags}`,
  },
  {
    slug: 'oi-beatriz',
    order: 6,
    label: 'Oi, eu sou a Beatriz',
    slides: [{ kind: 'oi', part: 'centro' }],
    caption: `Oi, eu sou a Beatriz! Arquiteta de interiores.

Faço projetos online, para clientes de qualquer cidade. Você me manda a planta e fotos, a gente conversa por vídeo e eu entrego tudo pronto para comprar, reformar e montar.

Por aqui você vai ver projetos reais, do desenho à obra pronta, e algumas coisas que eu aprendo no caminho (e nas viagens).

Me conte nos comentários: o que você está planejando para a sua casa?

${oiTags}`,
  },
  {
    slug: 'oi-escuta',
    order: 7,
    label: 'Oi · esquerda',
    slides: [{ kind: 'oi', part: 'esquerda' }],
    caption: `Como eu trabalho, em duas frases.

Escuta primeiro, desenha depois. Antes de qualquer traço, eu quero entender a sua rotina: quem cozinha, onde você trabalha, o que fica e o que sai.

De olho em cada centímetro. A porta do armário que bate na cama, o sofá que não passa na porta do prédio: eu confiro cada medida antes de você comprar ou quebrar.

Se quiser conversar sobre o seu projeto, o link do WhatsApp está na bio.

${oiTags}`,
  },

  // The top row: the kitchen in the middle, with Beatriz on a trip on each side.
  {
    slug: 'viagem-park-guell',
    order: 8,
    label: 'Pilar',
    slides: [
      {
        kind: 'place',
        image: { src: '/images/viagens/park-guell-colunas.jpg', alt: 'Beatriz sorrindo entre as colunas de pedra e mosaico da Sala Hipóstila do Park Güell, em Barcelona' },
        place: 'Park Güell · Barcelona',
        title: ['Esses pilares', 'nasceram para brilhar'],
      },
      {
        kind: 'photo',
        image: { src: '/images/viagens/park-guell-teto.jpg', alt: 'Teto da Sala Hipóstila do Park Güell visto de baixo: cúpulas brancas de mosaico, medalhões coloridos e o topo das colunas', chip: 'Park Güell' },
        text: 'Na Sala Hipóstila, as colunas e o teto são cobertos de cacos de cerâmica e vidro. A estrutura virou o desenho do lugar.',
      },
      {
        kind: 'cta',
        eyebrow: 'Projeto por ambiente',
        title: ['Tem um pilar', 'no meio do caminho?'],
        text: 'Me chame no WhatsApp pelo link da bio. A gente conversa sobre o ambiente e eu explico como o projeto funciona no seu caso.',
        send: ['A planta ou as medidas do ambiente', 'Fotos de como ele está hoje', 'A cidade onde fica o imóvel'],
      },
    ],
    caption: `Esses pilares nasceram para brilhar. Mas nem todo pilar é assim, né?

No Park Güell, em Barcelona, as colunas são a atração. O mosaico cobre a base delas e o teto, e é isso que todo mundo fotografa.

Em casa, eu olho caso a caso. Tem lugar em que vale revestir o pilar ou deixar aparente, porque ele dá personalidade ao ambiente. E tem lugar em que ele só quebra a parede: se der para esconder, eu escondo, e a marcenaria ajuda muito nisso.

Arraste para ver o teto de perto.

E o pilar da sua casa, você mostraria ou esconderia? Me conta aqui nos comentários.

${pilarTags}`,
  },

  // The kitchen in graphite: the drawings next to the finished room.
  {
    slug: 'cozinha-do-desenho',
    order: 9,
    label: 'Do desenho à obra',
    slides: [
      {
        kind: 'project',
        image: file('/trabalhos/cozinha/cozinha-pronta.webp', 'A cozinha pronta: bancada em L de granito preto, armários grafite, nicho de madeira e forno embutido', ''),
        tag: 'Projeto pronto',
        title: ['Do desenho', 'à cozinha pronta'],
      },
      {
        kind: 'drawing',
        eyebrow: 'Planta',
        title: 'Tudo começa no papel',
        drawing: file('/trabalhos/cozinha/planta.png', 'Planta da cozinha estreita, com bancada em L no fundo, e as vistas A, B e C marcadas', '', 'contain'),
        text: 'Uma cozinha estreita, com a bancada em L no fundo. As letras marcam as vistas que o marceneiro segue, parede por parede.',
      },
      {
        kind: 'drawing',
        eyebrow: 'Vista A',
        title: 'Geladeira e bancada',
        drawing: file('/trabalhos/cozinha/vista-geladeira.png', 'Vista da parede da geladeira: armários com fechamento em cima, geladeira embutida, lava-louças e nicho de madeira', '', 'contain'),
        photo: file('/trabalhos/cozinha/geladeira-pronta.jpg', 'A mesma parede pronta: geladeira, lava-louças e micro-ondas no nicho de madeira', 'Pronta'),
        photoPosition: '50% 55%',
        text: 'Lava-louças embutida, bancada em L e o micro-ondas num nicho de madeira, na altura dos olhos.',
      },
      {
        kind: 'drawing',
        eyebrow: 'Vista B',
        title: 'A parede de armários',
        drawing: file('/trabalhos/cozinha/vista-armarios.jpg', 'Vista da parede de armários: armários altos, fechamento em cima e um nicho de madeira no meio', '', 'contain'),
        photo: photo('/trabalhos/cozinha/armarios-pronta.jpg', 'Pronta'),
        photoPosition: '50% 62%',
        text: 'Armários altos, fechamento até o teto e um nicho de madeira. Cada porta tem medida antes de virar móvel.',
      },
      {
        kind: 'compare',
        eyebrow: 'Vista C',
        title: 'A bancada em L',
        left: file('/trabalhos/cozinha/vista-bancada.jpg', 'Vista da bancada: aéreos grafite, nicho de madeira, gavetas e forno embutido', 'Projeto', 'contain'),
        right: file('/trabalhos/cozinha/cozinha-pronta.webp', 'A cozinha pronta: bancada em L de granito preto, armários grafite, nicho de madeira e forno embutido', 'Pronta'),
        text: 'Aéreos, gavetas e forno: o que estava no desenho é o que foi montado.',
      },
      {
        kind: 'cta',
        eyebrow: 'Projeto por ambiente',
        title: ['Projeto que a', 'marcenaria entende'],
        text: 'Você recebe a planta, as vistas e o caderno técnico que o marceneiro segue. Me chame no WhatsApp pelo link da bio.',
        send: ['A planta ou as medidas do ambiente', 'Fotos de como ele está hoje', 'A cidade onde fica o imóvel'],
      },
    ],
    caption: `Um projeto bonito no 3D não basta: o marceneiro precisa saber exatamente o que montar. Por isso cada parede desta cozinha foi desenhada com medidas antes de virar móvel.

Na planta, as letras marcam as vistas. Cada vista mostra uma parede inteira: onde fica a geladeira, a altura do nicho, as gavetas, o forno. E a cozinha pronta saiu igual ao desenho.

Arraste para comparar cada vista com a parede pronta.

Projeto por ambiente, com planta, vistas e caderno técnico.

${cozinhaTags}`,
  },

  {
    slug: 'viagem-jeronimos',
    order: 10,
    label: 'De viagem',
    slides: [
      {
        kind: 'place',
        image: { src: '/images/viagens/jeronimos-lisboa.jpg', alt: 'Beatriz caminhando sob as abóbadas de pedra do claustro do Mosteiro dos Jerónimos, em Lisboa' },
        place: 'Mosteiro dos Jerónimos · Lisboa',
        title: ['Tá, mas você', 'viu esse teto?'],
      },
    ],
    caption: `Arquiteta viaja assim: tira a foto e já repara no teto.

Esse é o do Mosteiro dos Jerónimos, em Lisboa. As linhas de pedra sobem pelas paredes, se abrem lá em cima e levam o olhar junto.

E você, quando viaja, repara em quê? Me conta aqui nos comentários.

${lisboaTags}`,
  },
]

/** The profile grid once all the posts are out, top row first. */
export const grid: string[][] = [
  ['viagem-jeronimos', 'cozinha-do-desenho', 'viagem-park-guell'],
  ['oi-escuta', 'oi-beatriz', 'oi-tetos'],
  ['como-funciona', 'consultoria', 'projeto-por-ambiente'],
  ['apartamento-completo'],
]

export const findFeedPost = (slug: string) => feed.find((p) => p.slug === slug)

/** Artboard id and file name of one slide: `cozinha-do-desenho-3`, or the slug for single posts. */
export const slideId = (post: FeedPost, index: number) => (post.slides.length > 1 ? `${post.slug}-${index + 1}` : post.slug)
