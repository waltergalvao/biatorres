import Image from 'next/image'
import { POST_SIZE } from '@/data/social'
import { OiShade, OiSugestao } from './OiSugestoes'

/**
 * The welcome row: the Rabisco post (Beatriz's selfie with the handwritten notes) in the middle,
 * and its photo going on to both sides (the sleeves, the tree, the wall) with nothing written, so
 * the row reads as one wide photo.
 */

const { width: W, height: H } = POST_SIZE

export type OiPart = 'esquerda' | 'centro' | 'direita'

/** One post of the welcome row, at its real size. */
export function OiFileira({ part, id }: { part: OiPart; id?: string }) {
  if (part === 'centro') return <OiSugestao slug="rabisco" id={id} />
  return (
    <div id={id} data-artboard className="relative overflow-hidden bg-ink" style={{ width: W, height: H }}>
      <Image
        src={`/images/apresentacao/oi-fileira-${part}.jpg`}
        alt="Continuação do jardim da foto, à noite, com a manga da camisa azul"
        fill
        unoptimized
        priority
        sizes="1080px"
        className="object-cover"
      />
      <OiShade />
    </div>
  )
}
