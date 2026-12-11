// The first nine Instagram posts, in the order they go out, with the slides of each carousel and
// the caption. Rendered at /social (review page) and /social/[slug] (real size, for export), and
// exported to PNG with `npm run social:export`.
//
// The profile grid shows the newest post at the top left, so the posting order is the grid read
// from the bottom right to the top left. `grid` below is the grid as it looks once all nine are
// out; the top row is one continuous banner (hello · portrait · about).
//
// Photos of Beatriz's own work come from src/data/work.ts, so the alt texts match the site.

import { work } from './work'
import { socialPosts, type SocialPost } from './social'
import { support } from './support'
import { SITE_DOMAIN, WHATSAPP_DISPLAY } from '@/lib/site'

export type FeedImage = { src: string; alt: string }
export type ChipImage = FeedImage & { chip: string }

export type Slide =
  /** A service post from src/data/social.ts, unchanged. */
  | { kind: 'service'; post: SocialPost }
  /** The three tiles of the welcome banner. */
  | { kind: 'hello' }
  | { kind: 'portrait' }
  /** How Beatriz works: the three principles from the about page. */
  | { kind: 'method' }
  /** First slide of a carousel: the tile shown in the grid. */
  | { kind: 'cover'; image: FeedImage; chip: string; title: [string, string]; facts: string }
  /** One photo with a sentence under it. */
  | { kind: 'photo'; image: ChipImage; text: string }
  /** Two photos of the same corner side by side (3D and finished). */
  | { kind: 'compare'; eyebrow: string; title: string; left: ChipImage; right: ChipImage; text: string }
  /** A photo and a short list. */
  | { kind: 'details'; eyebrow: string; title: string; image: ChipImage; items: string[] }
  /** Numbered steps, up to three per slide. */
  | { kind: 'steps'; steps: { n: number; title: string; text: string }[] }
  /** Last slide: dark, an invitation to get in touch and what to send. No prices, no phone. */
  | { kind: 'cta'; eyebrow: string; title: [string, string]; text: string; send: string[] }

export type FeedPost = {
  slug: string
  /** Posting order, 1 to 9. */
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

const service = (slug: SocialPost['slug']): Slide => {
  const post = socialPosts.find((p) => p.slug === slug)
  if (!post) throw new Error(`No service post ${slug}`)
  return { kind: 'service', post }
}

const hashtags = '#arquiteturadeinteriores #apartamentopequeno #projetodeinteriores #studio #primeiroape'

/**
 * Posted as the first comment on every post and pinned: the phone stays out of the images and
 * the captions, and the bio carries the WhatsApp link.
 */
export const FIRST_COMMENT = `Para conversar sobre o seu projeto, me chame no WhatsApp: ${WHATSAPP_DISPLAY}. O link também está na bio, e os serviços estão em ${SITE_DOMAIN}.`

const projetoCta = (room: string): Slide => ({
  kind: 'cta',
  eyebrow: 'Projeto por ambiente',
  title: ['Vai reformar', room],
  text: 'Me chame no WhatsApp pelo link da bio. A gente conversa sobre o ambiente e eu explico como o projeto funciona no seu caso.',
  send: ['A planta ou as medidas do ambiente', 'Fotos de como ele está hoje', 'A cidade onde fica o imóvel'],
})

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
  {
    slug: 'sala-painel-de-madeira',
    order: 5,
    label: 'Sala com painel de madeira',
    slides: [
      {
        kind: 'cover',
        image: photo('/trabalhos/sala/painel-pronta.jpg', ''),
        chip: '3D, obra e pronta',
        title: ['Sala com', 'painel de madeira'],
        facts: 'Projeto por ambiente · estar e jantar',
      },
      {
        kind: 'photo',
        image: photo('/trabalhos/sala/estar-pronta.jpg', 'Pronta'),
        text: 'Estar e jantar dividem o mesmo ambiente. Faltava um lugar certo para a TV, espaço para guardar e um desenho que unisse os dois lados.',
      },
      {
        kind: 'compare',
        eyebrow: 'Painel da TV',
        title: 'Do 3D à sala pronta',
        left: photo('/trabalhos/sala/painel-3d.jpg', 'Projeto 3D'),
        right: photo('/trabalhos/sala/painel-pronta.jpg', 'Pronta'),
        text: 'A TV ficou num painel de madeira do piso ao teto. O rack é suspenso e tem luz embaixo.',
      },
      {
        kind: 'photo',
        image: photo('/trabalhos/sala/painel-obra.jpg', 'Em obra'),
        text: 'O painel já instalado e o rack ainda em montagem.',
      },
      {
        kind: 'compare',
        eyebrow: 'Prateleiras e jantar',
        title: 'O rack que vira aparador',
        left: photo('/trabalhos/sala/estante-3d.jpg', 'Projeto 3D'),
        right: photo('/trabalhos/sala/estante-pronta.jpg', 'Pronta'),
        text: 'O rack corre pela parede inteira e continua como aparador do jantar, com prateleiras acima. O pilar ganhou revestimento de pedra.',
      },
      projetoCta('um cômodo?'),
    ],
    caption: `Nesta sala, estar e jantar dividem o mesmo ambiente. Faltava um lugar certo para a TV, espaço para guardar e um desenho que unisse os dois lados.

A TV ficou num painel de madeira do piso ao teto. O rack é suspenso, corre pela parede inteira e continua como aparador no jantar, com prateleiras acima. O pilar do meio ganhou revestimento de pedra.

Arraste para comparar o 3D, a obra e a sala pronta, do mesmo ângulo.

Projeto por ambiente.

${hashtags} #marcenariasobmedida`,
  },
  {
    slug: 'cozinha-em-grafite',
    order: 6,
    label: 'Cozinha em grafite',
    slides: [
      {
        kind: 'cover',
        image: photo('/trabalhos/cozinha/bancada-pronta.jpg', ''),
        chip: 'Antes, 3D e pronta',
        title: ['Cozinha', 'em grafite'],
        facts: 'Projeto por ambiente · marcenaria sob medida',
      },
      {
        kind: 'photo',
        image: photo('/trabalhos/cozinha/bancada-antes.jpg', 'Antes'),
        text: 'Como a construtora entregou: só a bancada de granito. Um corredor comprido que precisava guardar muito sem parecer apertado.',
      },
      {
        kind: 'compare',
        eyebrow: 'Bancada em L',
        title: 'Do 3D à cozinha pronta',
        left: photo('/trabalhos/cozinha/bancada-3d.jpg', 'Projeto 3D'),
        right: photo('/trabalhos/cozinha/bancada-pronta.jpg', 'Pronta'),
        text: 'O mesmo canto no projeto e pronto: armários grafite, nicho de madeira e luz sob os armários.',
      },
      {
        kind: 'compare',
        eyebrow: 'Armários e nicho',
        title: 'Armários até o teto',
        left: photo('/trabalhos/cozinha/armarios-3d.jpg', 'Projeto 3D'),
        right: photo('/trabalhos/cozinha/armarios-pronta.jpg', 'Pronta'),
        text: 'O nicho de madeira com LED quebra a parede de portas escuras no meio do corredor.',
      },
      {
        kind: 'compare',
        eyebrow: 'Prateleiras deslizantes',
        title: 'Eletrodomésticos à mão',
        left: photo('/trabalhos/cozinha/prateleiras-3d.jpg', 'Projeto 3D'),
        right: photo('/trabalhos/cozinha/prateleiras-pronta.jpg', 'Pronta'),
        text: 'Os eletrodomésticos do dia a dia ficam em prateleiras que puxam para fora, já ligados na tomada.',
      },
      {
        kind: 'details',
        eyebrow: 'Detalhes',
        title: 'O que fez tudo caber',
        image: photo('/trabalhos/cozinha/temperos-3d.jpg', 'Projeto 3D'),
        items: work[0].highlights,
      },
      projetoCta('a cozinha?'),
    ],
    caption: `Esta cozinha chegou da construtora só com a bancada de granito. É um corredor comprido, e o pedido era guardar muito sem parecer apertado.

Os armários vão do piso ao teto em grafite fosco. No meio do corredor, um nicho de madeira com LED quebra a sequência de portas escuras. Os eletrodomésticos do dia a dia ficam em prateleiras que puxam para fora, já ligados na tomada, e os temperos ficam num porta-temperos de puxar ao lado da lava-louças.

Cada módulo foi resolvido no 3D antes de ir para a marcenaria. Arraste para ver o antes, o projeto e a cozinha pronta.

Projeto por ambiente. Se a sua cozinha vai passar por reforma, me chame no WhatsApp.

${hashtags} #cozinhaplanejada #marcenariasobmedida`,
  },
  {
    slug: 'como-eu-projeto',
    order: 7,
    label: 'Como eu projeto',
    slides: [{ kind: 'method' }],
    caption: `Três palavras resumem como eu trabalho.

Escuta. Antes de desenhar qualquer coisa, eu quero entender a sua rotina: quem cozinha, onde você trabalha, quem vem visitar, o que fica e o que sai. O projeto parte de como você vive.

Medida. Em apartamento pequeno, 10 centímetros fazem diferença. É a porta do armário que bate na cama, o sofá que não passa na porta do prédio. Por isso eu confiro cada móvel e cada passagem antes de você comprar ou quebrar.

Clareza. Você sabe o que vai receber antes de começar. E o projeto chega organizado, para comprar, reformar e montar sem precisar adivinhar nada.

Se quiser conversar sobre o seu apê, o link do WhatsApp está na bio.

${hashtags}`,
  },
  {
    slug: 'retrato',
    order: 8,
    label: 'Retrato',
    slides: [{ kind: 'portrait' }],
    caption: `Prazer, Beatriz Torres, arquiteta de interiores.

Este perfil é sobre apartamento pequeno: como fazer caber o que você precisa sem a casa parecer apertada. Vou mostrar projetos reais, com o 3D e a obra pronta lado a lado, e o que eu aprendo resolvendo studios e apês de até 60 m².

Me conte nos comentários: você mora em studio, acabou de pegar as chaves ou está preparando um imóvel para alugar?`,
  },
  {
    slug: 'ola',
    order: 9,
    label: 'Olá',
    slides: [{ kind: 'hello' }],
    caption: `Olá, eu sou a Beatriz. Sou arquiteta e faço projeto de interiores para apartamentos pequenos: studios, primeiro apê e imóveis de até 60 m², para morar ou para alugar.

Escolhi trabalhar com metragem pequena porque é onde cada decisão aparece. Em 40 m², um sofá fora de escala ocupa a sala inteira, e uma tomada no lugar errado vira uma extensão para sempre.

Atendo online. Você me manda a planta, fotos e medidas, a gente conversa por vídeo e eu entrego o projeto pronto para comprar, reformar e montar, esteja você onde estiver.

Se quiser conversar sobre o seu apê, o link do WhatsApp está na bio.

${hashtags}`,
  },
]

/** The profile grid once the nine posts are out, top row first. */
export const grid: string[][] = [
  ['ola', 'retrato', 'como-eu-projeto'],
  ['cozinha-em-grafite', 'sala-painel-de-madeira', 'como-funciona'],
  ['consultoria', 'projeto-por-ambiente', 'apartamento-completo'],
]

export const findFeedPost = (slug: string) => feed.find((p) => p.slug === slug)

/** Artboard id and file name of one slide: `cozinha-em-grafite-3`, or the slug for single posts. */
export const slideId = (post: FeedPost, index: number) => (post.slides.length > 1 ? `${post.slug}-${index + 1}` : post.slug)
