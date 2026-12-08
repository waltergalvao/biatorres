// Beatriz's own projects, shown on /sobre under "Trabalhos". Only real work goes here.
//
// Images live in /public/trabalhos/<project>/ and are referenced as '/trabalhos/cozinha/01.jpg'.
// Export them at about 1600 px on the long side, without EXIF (phone photos carry GPS).
// The viewer frame is 4:5, so crop renders to 4:5 around the part that matches the photo.
//
// Each project has one or more views: the same corner of the room at different stages
// (before, the 3D render, during the build, finished). Visitors switch views and stages.

import type { ServiceSlug } from './services'

export type WorkStage = {
  /** Button label: 'Antes', 'Projeto 3D', 'Em obra', 'Pronta'… */
  label: string
  src: string
  alt: string
  /** One sentence under the image saying what this stage shows. */
  caption: string
}

export type WorkView = {
  /** Name of the corner shown, e.g. 'Bancada em L'. */
  label: string
  /** In chronological order. */
  stages: WorkStage[]
  /** Stage shown first. Defaults to the last one (the finished space). */
  start?: number
}

export type WorkItem = {
  title: string
  /** e.g. "Cozinha · Marcenaria sob medida" */
  facts: string
  service: ServiceSlug
  problem: string
  solution: string
  highlights: string[]
  /** Short status note, shown while the space is not finished yet. */
  note?: string
  quote?: { text: string; name: string }
  views: WorkView[]
}

// TODO(owner): confirm the texts below and add the size and neighbourhood to `facts`
// (e.g. "Cozinha · 12 m² · Pinheiros, São Paulo"). A client quote can go in `quote`.
export const work: WorkItem[] = [
  {
    title: 'Cozinha em grafite',
    facts: 'Cozinha · Marcenaria sob medida',
    service: 'projeto-por-ambiente',
    problem:
      'O apartamento veio da construtora só com a bancada de granito. A cozinha é um corredor comprido e precisava guardar muito sem parecer apertada.',
    solution:
      'Armários do piso ao teto em grafite fosco, um nicho de madeira iluminado para quebrar o corredor e luz embutida no teto e sob os armários. Cada módulo foi resolvido no 3D antes de ir para a marcenaria.',
    highlights: [
      'Prateleiras deslizantes para os eletrodomésticos do dia a dia',
      'Porta-temperos de puxar ao lado da lava-louças',
      'Nicho de madeira com LED no meio do corredor',
      'Perfil de LED no teto e luz sob os armários',
    ],
    views: [
      {
        label: 'Bancada em L',
        stages: [
          {
            label: 'Antes',
            src: '/trabalhos/cozinha/bancada-antes.jpg',
            alt: 'Cozinha vazia, como a construtora entregou: bancada em L de granito preto e paredes brancas',
            caption: 'Como a construtora entregou: a bancada de granito e as paredes vazias.',
          },
          {
            label: 'Projeto 3D',
            src: '/trabalhos/cozinha/bancada-3d.jpg',
            alt: 'Imagem 3D da cozinha com armários grafite, nicho de madeira e luz sob os armários',
            caption: 'A imagem 3D do projeto, com os armários, o nicho e a iluminação.',
          },
          {
            label: 'Pronta',
            src: '/trabalhos/cozinha/bancada-pronta.jpg',
            alt: 'A cozinha pronta: bancada em L de granito preto, armários grafite, nicho de madeira e forno embutido',
            caption: 'A cozinha pronta, vista do mesmo canto.',
          },
        ],
      },
      {
        label: 'Armários e nicho',
        stages: [
          {
            label: 'Projeto 3D',
            src: '/trabalhos/cozinha/armarios-3d.jpg',
            alt: 'Imagem 3D da parede de armários altos com um nicho de madeira iluminado',
            caption: 'No 3D, a parede de armários altos e o nicho de madeira iluminado.',
          },
          {
            label: 'Pronta',
            src: '/trabalhos/cozinha/armarios-pronta.jpg',
            alt: 'Corredor da cozinha pronta com armários grafite até o teto, o nicho de madeira e a bancada em L ao fundo',
            caption: 'O corredor pronto: armários até o teto, o nicho de madeira e a bancada em L ao fundo.',
          },
        ],
      },
      {
        label: 'Prateleiras deslizantes',
        stages: [
          {
            label: 'Projeto 3D',
            src: '/trabalhos/cozinha/prateleiras-3d.jpg',
            alt: 'Imagem 3D de um armário alto aberto com prateleiras deslizantes para airfryer, panela elétrica e torradeira',
            caption: 'No 3D, prateleiras que puxam para fora para a airfryer, a panela elétrica e a torradeira.',
          },
          {
            label: 'Pronta',
            src: '/trabalhos/cozinha/prateleiras-pronta.jpg',
            alt: 'Armário alto aberto com a prateleira deslizante puxada para fora, com panela elétrica, grill e pipoqueira',
            caption: 'Em uso: a prateleira de baixo puxa para fora com os eletrodomésticos ligados na tomada.',
          },
        ],
      },
      {
        label: 'Porta-temperos',
        stages: [
          {
            label: 'Projeto 3D',
            src: '/trabalhos/cozinha/temperos-3d.jpg',
            alt: 'Imagem 3D de um porta-temperos de puxar sob a bancada',
            caption: 'Porta-temperos de puxar, ao lado da lava-louças.',
          },
        ],
      },
    ],
  },
  {
    title: 'Sala com painel de madeira',
    facts: 'Sala de estar e jantar',
    service: 'projeto-por-ambiente',
    problem:
      'Estar e jantar dividem o mesmo ambiente. A sala precisava de um lugar certo para a TV, de espaço para guardar e de um desenho que unisse os dois lados.',
    solution:
      'Um painel de madeira do piso ao teto recebe a TV. O rack suspenso corre pela parede inteira e vira aparador no jantar, com prateleiras acima. O pilar ganhou revestimento de pedra.',
    highlights: [
      'Painel de madeira do piso ao teto',
      'Rack suspenso que continua como aparador do jantar',
      'Prateleiras sobre o aparador',
      'Pilar revestido de pedra',
    ],
    views: [
      {
        label: 'Sala inteira',
        stages: [
          {
            label: 'Pronta',
            src: '/trabalhos/sala/estar-pronta.jpg',
            alt: 'Sala pronta vista de ponta a ponta: painel de madeira com a TV e rack iluminado de um lado, sofá do outro e o jantar com o pilar de pedra ao fundo',
            caption: 'A sala pronta de ponta a ponta: o painel e o rack de um lado, o jantar e o pilar de pedra ao fundo.',
          },
        ],
      },
      {
        label: 'Painel da TV',
        stages: [
          {
            label: 'Projeto 3D',
            src: '/trabalhos/sala/painel-3d.jpg',
            alt: 'Imagem 3D da sala com painel de madeira, TV e rack suspenso com luz embaixo',
            caption: 'No 3D, o painel de madeira com a TV e o rack suspenso.',
          },
          {
            label: 'Em obra',
            src: '/trabalhos/sala/painel-obra.jpg',
            alt: 'Painel de madeira instalado com a TV, e o rack ainda em montagem',
            caption: 'O painel instalado e o rack em montagem.',
          },
          {
            label: 'Pronta',
            src: '/trabalhos/sala/painel-pronta.jpg',
            alt: 'Painel de madeira do piso ao teto com a TV, rack suspenso com luz embaixo e prateleiras ao lado',
            caption: 'Pronta: o painel com a TV, o rack suspenso iluminado e as prateleiras ao lado.',
          },
        ],
      },
      {
        label: 'Prateleiras e jantar',
        stages: [
          {
            label: 'Projeto 3D',
            src: '/trabalhos/sala/estante-3d.jpg',
            alt: 'Imagem 3D do jantar com mesa de madeira, pendente preto, prateleiras e pilar de pedra',
            caption: 'No 3D, as prateleiras sobre o aparador, a mesa e o pilar de pedra.',
          },
          {
            label: 'Em obra',
            src: '/trabalhos/sala/estante-obra.jpg',
            alt: 'Prateleiras e aparador de madeira instalados, com a mesa de jantar à frente',
            caption: 'Prateleiras e aparador instalados, antes dos acabamentos finais.',
          },
          {
            label: 'Pronta',
            src: '/trabalhos/sala/estante-pronta.jpg',
            alt: 'Jantar pronto: prateleiras e aparador de madeira, mesa com cadeiras e o pilar revestido de pedra',
            caption: 'Pronto: as prateleiras sobre o aparador, a mesa e o pilar revestido de pedra.',
          },
        ],
      },
    ],
  },
]
