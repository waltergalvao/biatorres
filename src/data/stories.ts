// The Instagram highlights: each one is a short sequence of stories (1080×1920), opened from the
// round covers on /social. Texts come from Beatriz's own answers and résumé. Dates and the
// university stay out on purpose: she prefers not to show them.

export const STORY_SIZE = { width: 1080, height: 1920 } as const

export type Story = {
  slug: string
  image: {
    src: string
    alt: string
    /** Where the photo starts and how tall it is, in px of the 1920; it fades to dark at both ends. */
    top: number
    height: number
    position?: string
  }
  /** Which end of the story the text sits on: the one the photo leaves free. */
  text: 'top' | 'bottom'
  eyebrow: string
  title: [string, string]
  body?: string
  list?: string[]
  whatsapp?: boolean
}

export const sobreMim: Story[] = [
  {
    slug: 'sobre-mim-1-oi',
    image: { src: '/images/beatriz-retrato-2026.jpg', alt: 'Beatriz Torres sorrindo, de camisa branca', top: 170, height: 1350 },
    text: 'bottom',
    eyebrow: 'Sobre mim',
    title: ['Oi, eu sou', 'a Beatriz'],
    body: 'Arquiteta de interiores. Projetos online, para qualquer cidade.',
  },
  {
    slug: 'sobre-mim-2-papel',
    image: { src: '/images/apresentacao/beatriz-livro.jpg', alt: 'Beatriz com um livro de arquitetura cobrindo metade do rosto', top: 150, height: 1158 },
    text: 'bottom',
    eyebrow: 'Como começou',
    title: ['Tudo começou', 'no papel'],
    body: 'Meu pai trabalhava com desenhos. Eu achava incrível ver, em cada detalhe, uma coisa que ainda nem existia.',
  },
  {
    slug: 'sobre-mim-3-olhar',
    image: { src: '/images/apresentacao/sagrada-familia.jpg', alt: 'Beatriz em frente à Sagrada Família, em Barcelona', top: 606, height: 1314 },
    text: 'top',
    eyebrow: 'Meu olhar',
    title: ['Nunca mais olhei', 'só por olhar'],
    body: 'Prédio, casa, decoração: eu reparo em tudo.',
  },
  {
    slug: 'sobre-mim-4-experiencia',
    image: { src: '/images/beatriz-obra.jpg', alt: 'Beatriz numa obra, segurando o puxador de uma porta de marcenaria', top: 0, height: 1351 },
    text: 'bottom',
    eyebrow: 'Por onde passei',
    title: ['Do desenho', 'à obra'],
    list: ['Móveis projetados', 'Escritório de arquitetura', 'Grandes equipamentos urbanos', 'Obra de interiores em São Paulo'],
  },
  {
    slug: 'sobre-mim-5-apes',
    image: { src: '/trabalhos/cozinha/bancada-pronta.jpg', alt: 'Cozinha projetada pela Beatriz: bancada em L, armários grafite e nicho de madeira', top: 0, height: 1400 },
    text: 'bottom',
    eyebrow: 'Por que apês pequenos',
    title: ['Pouco espaço,', 'muita ideia'],
    body: 'Cada centímetro conta. E, por ser menor, o projeto fica pronto mais rápido.',
  },
  {
    slug: 'sobre-mim-6-fora',
    image: { src: '/images/apresentacao/machu-picchu.jpg', alt: 'Beatriz sorrindo em Machu Picchu, no Peru', top: 565, height: 1355 },
    text: 'top',
    eyebrow: 'Fora do trabalho',
    title: ['Viagem, praia', 'e cinema'],
    body: 'E uma pausa para ver o pôr do sol.',
  },
  {
    slug: 'sobre-mim-7-conversa',
    image: { src: '/images/apresentacao/beatriz-casacor-noite.jpg', alt: 'Beatriz sorrindo num jardim iluminado, à noite', top: 130, height: 1261 },
    text: 'bottom',
    eyebrow: 'Agora é a sua vez',
    title: ['O que você quer', 'mudar em casa?'],
    body: 'Me conte no WhatsApp. O link está na bio.',
    whatsapp: true,
  },
]
