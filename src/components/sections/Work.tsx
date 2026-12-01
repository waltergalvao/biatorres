'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import type { WorkItem, WorkView } from '@/data/work'
import { services, serviceHref } from '@/data/services'
import { waLink } from '@/lib/site'
import { SectionHeader } from './SectionHeader'
import { WhatsAppIcon } from '../WhatsAppIcon'

/**
 * One corner of a room at its stages (before, 3D, finished…), stacked in one frame.
 * The stages are not taken from the same spot, so they crossfade instead of a drag slider.
 * Switch with the buttons, the arrow keys or a horizontal swipe on the photo.
 */
function StageViewer({ view }: { view: WorkView }) {
  const last = view.stages.length - 1
  const [stage, setStage] = useState(view.start ?? last)
  const startX = useRef<number | null>(null)
  const buttons = useRef<(HTMLButtonElement | null)[]>([])
  const current = view.stages[stage]

  const go = (k: number, focus = false) => {
    const next = Math.max(0, Math.min(last, k))
    setStage(next)
    if (focus) buttons.current[next]?.focus()
  }

  return (
    <figure>
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[24px] bg-sand-deep lg:max-h-[calc(82*var(--svh))]"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return
          const dx = e.clientX - startX.current
          startX.current = null
          if (Math.abs(dx) > 40) go(stage + (dx < 0 ? 1 : -1))
        }}
        onPointerCancel={() => (startX.current = null)}
      >
        {view.stages.map((s, k) => (
          <Image
            key={s.src}
            src={s.src}
            alt={k === stage ? s.alt : ''}
            aria-hidden={k !== stage}
            fill
            draggable={false}
            sizes="(max-width: 1024px) 100vw, 58vw"
            className={`select-none object-cover transition-opacity duration-700 ease-elegant ${
              k === stage ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}

        {last === 0 ? (
          <span className="absolute left-4 top-4 rounded-full bg-linen/90 px-3 py-1.5 text-[12px] font-semibold text-ink backdrop-blur-sm">
            {current.label}
          </span>
        ) : (
          <div className="absolute inset-x-0 bottom-4 flex justify-center px-3">
            <div
              role="radiogroup"
              aria-label={`Etapas: ${view.label}`}
              className="flex gap-1 rounded-full bg-ink/55 p-1 shadow-[0_10px_30px_-12px_rgb(var(--color-ink)/0.7)] backdrop-blur-md"
            >
              {view.stages.map((s, k) => (
                <button
                  key={s.label}
                  ref={(el) => {
                    buttons.current[k] = el
                  }}
                  type="button"
                  role="radio"
                  aria-checked={k === stage}
                  tabIndex={k === stage ? 0 : -1}
                  onClick={() => go(k)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault()
                      go(stage + 1, true)
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault()
                      go(stage - 1, true)
                    }
                  }}
                  className={`min-h-[40px] whitespace-nowrap rounded-full px-3.5 text-[14px] font-semibold transition-colors duration-300 sm:px-4 ${
                    k === stage ? 'bg-linen text-ink' : 'text-linen/85 hover:bg-linen/15 hover:text-linen'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <figcaption aria-live="polite" className="mt-3 min-h-[3em] text-[15px] leading-snug text-ink-soft">
        {current.caption}
      </figcaption>
    </figure>
  )
}

function Project({ item, index }: { item: WorkItem; index: number }) {
  const [shown, setShown] = useState(0)
  const service = services[item.service]
  const titleId = `trabalho-${index}`
  const flip = index % 2 === 1

  return (
    <article aria-labelledby={titleId} className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-14">
      <div className={`min-w-0 lg:col-span-7 ${flip ? 'lg:order-last' : ''}`}>
        {/* key: a new view starts on its own default stage */}
        <StageViewer key={shown} view={item.views[shown]} />

        {item.views.length > 1 && (
          <ul
            aria-label={`Ângulos do projeto ${item.title}`}
            className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          >
            {item.views.map((v, k) => {
              const thumb = v.stages[v.start ?? v.stages.length - 1]
              return (
                <li key={v.label} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setShown(k)}
                    aria-pressed={k === shown}
                    className={`flex items-center gap-3 rounded-[14px] border p-1.5 pr-4 text-left transition-colors duration-300 ${
                      k === shown
                        ? 'border-ink bg-linen text-ink'
                        : 'border-ink/15 text-ink-soft hover:border-ink/40 hover:text-ink'
                    }`}
                  >
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-[9px] bg-sand-deep">
                      <Image src={thumb.src} alt="" fill sizes="40px" className="object-cover" />
                    </span>
                    <span>
                      <span className="block whitespace-nowrap text-[14px] font-semibold leading-tight">{v.label}</span>
                      <span className="mt-0.5 block whitespace-nowrap text-[12px] leading-tight text-ink-soft">
                        {v.stages.map((s) => s.label).join(' · ')}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <div className="min-w-0 lg:col-span-5">
        <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-olive">{item.facts}</p>
        <h3 id={titleId} className="mt-3 font-display text-display-sm text-ink">
          {item.title}
        </h3>
        {item.note && (
          <p className="mt-4 rounded-[14px] border border-ochre/40 bg-ochre/10 px-4 py-3 text-[15px] leading-snug text-ink">
            {item.note}
          </p>
        )}

        <dl className="mt-7 space-y-5 border-t border-ink/15 pt-6">
          <div>
            <dt className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ink-soft">O desafio</dt>
            <dd className="mt-1.5 text-[16px] leading-relaxed text-ink">{item.problem}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-semibold uppercase tracking-[0.14em] text-ink-soft">O projeto</dt>
            <dd className="mt-1.5 text-[16px] leading-relaxed text-ink">{item.solution}</dd>
          </div>
        </dl>

        <ul className="mt-6 grid gap-2.5 text-[15px] leading-snug text-ink">
          {item.highlights.map((h) => (
            <li key={h} className="flex gap-3">
              <Check size={18} aria-hidden className="mt-px shrink-0 text-olive" />
              {h}
            </li>
          ))}
        </ul>

        {item.quote && (
          <figure className="mt-7 rounded-[20px] bg-paper p-6">
            <blockquote className="font-display text-[18px] leading-snug text-ink">“{item.quote.text}”</blockquote>
            <figcaption className="mt-3 text-[14px] text-ink-soft">{item.quote.name}</figcaption>
          </figure>
        )}

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6" data-placement="projeto">
          <a
            href={waLink(`Olá, Beatriz! Vi o projeto ${item.title} no site e quero algo parecido. Meu imóvel: `)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary whitespace-nowrap"
          >
            <WhatsAppIcon className="h-5 w-5" />
            Quero um projeto assim
          </a>
          <Link href={serviceHref(item.service)} className="link-draw self-center text-[15px] sm:self-auto">
            Serviço: {service.name} <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  )
}

/**
 * Real projects, one after the other. Each shows its corners at every stage (before, 3D,
 * finished), so visitors see that what is drawn is what gets built.
 */
export function Work({ items }: { items: WorkItem[] }) {
  if (items.length === 0) return null

  return (
    <section aria-labelledby="trabalhos-title" className="section-y bg-sand">
      <div className="container-site">
        <SectionHeader
          id="trabalhos-title"
          eyebrow="Trabalhos"
          title="Do projeto 3D à obra pronta"
          lede="Escolha um canto do ambiente e compare como era, o que eu desenhei no 3D e como ficou."
        />

        <div className="mt-14 space-y-20 md:mt-16 lg:space-y-28">
          {items.map((item, n) => (
            <Project key={item.title} item={item} index={n} />
          ))}
        </div>
      </div>
    </section>
  )
}
