import Image from 'next/image'
import { unsplash, waLink } from '@/lib/site'
import { X } from 'lucide-react'
import { WhatsAppIcon } from '../WhatsAppIcon'

// The pain section: the mistakes a small home makes visible every day, each marked as a mistake,
// then the one way out and the action. Short on purpose: the photo of a studio carries the
// "small home" part, the list carries the urgency.
const mistakes = [
  'O sofá comprado que não passa na porta',
  'A tomada que ficou atrás do armário',
  'O tapete que some no meio da sala',
  'A marcenaria refeita depois da obra',
]

/**
 * Full-bleed photo of a studio before the deliverables: what improvising costs in a small home,
 * and one action. Text on the dark left, the photo open on the right.
 */
export function Interlude() {
  return (
    <section aria-labelledby="interlude-title" className="relative isolate overflow-hidden bg-ink">
      <Image
        src={unsplash('1702014857653-dcea938d51f0')}
        alt="Studio com cama, cozinha compacta e mesa no mesmo ambiente"
        fill
        sizes="100vw"
        className="-z-10 object-cover opacity-90"
      />
      <div className="absolute inset-0 -z-10 bg-ink/80 md:bg-transparent md:bg-gradient-to-r md:from-ink/95 md:via-ink/75 md:to-ink/10" />
      <div className="container-site flex py-16 md:min-h-[680px] md:items-center md:py-24">
        <div className="max-w-xl text-linen">
          <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-clay-soft">O custo do improviso</p>
          <h2 id="interlude-title" className="mt-4 font-display text-display">
            Casa pequena não perdoa <em className="italic text-clay-soft">improviso</em>
          </h2>
          <p className="mt-5 max-w-md text-[17px] leading-relaxed text-linen/90">
            Em 30 ou 40 m², cada erro fica à vista todos os dias. E desfazer custa mais caro do que ter
            decidido antes.
          </p>
          <ul className="mt-8 max-w-md space-y-3">
            {mistakes.map((m) => (
              <li key={m} className="flex items-center gap-3 text-[16px] font-semibold leading-snug">
                <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ochre">
                  <X size={14} strokeWidth={3} className="text-ochre-ink" />
                </span>
                {m}
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-md border-l-2 border-clay-soft pl-4 text-[17px] font-semibold leading-snug">
            Um projeto resolve tudo isso no papel, antes de você gastar.
          </p>
          <a
            href={waLink('Olá, Beatriz! Vim pelo site e quero decidir meu apartamento no papel antes de gastar. O que eu quero resolver é:')}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold mt-8 w-full sm:w-auto"
            data-placement="interlude"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Quero decidir antes de gastar
          </a>
        </div>
      </div>
    </section>
  )
}
