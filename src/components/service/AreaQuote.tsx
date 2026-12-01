'use client'

import { useId, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { waLink } from '@/lib/site'
import { WhatsAppIcon } from '../WhatsAppIcon'

const brl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`
const area = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m²`

/**
 * Price card for a package priced by area (the apartamento completo): the visitor types the
 * apartment's area and sees the total and the installment for it, up to the largest area sold.
 * Below `minM2` the price is that of `minM2` (the minimum), and the card says so.
 * `children` is what the package covers, rendered between the price and the action.
 */
export function AreaQuote({
  perM2,
  minM2,
  maxM2,
  installments,
  source,
  ctaLabel,
  children,
}: {
  perM2: number
  minM2: number
  maxM2: number
  installments: number
  /** Completes "Vim pela página ..." in the WhatsApp message. */
  source: string
  ctaLabel: string
  children: ReactNode
}) {
  const id = useId()
  const [value, setValue] = useState(String(minM2))

  const m2 = Math.max(0, Number(value.replace(',', '.')) || 0)
  const valid = m2 > 0
  const tooBig = m2 > maxM2
  const hitMinimum = m2 < minM2
  const total = Math.round(Math.max(m2, minM2) * perM2)
  const installment = Math.round((total / installments) * 100) / 100

  const message = !valid
    ? `Olá, Beatriz! Vim pela página ${source} e quero o projeto do meu apartamento. Ele tem (m²): `
    : tooBig
      ? `Olá, Beatriz! Vim pela página ${source}. Meu apartamento tem ${area(m2)}. Como seguimos?`
      : `Olá, Beatriz! Vim pela página ${source}. Meu apartamento tem ${area(m2)}: ${hitMinimum ? 'valor mínimo' : 'total'} de ${brl(total)}, em ${installments}x de ${brl(installment)}. Como seguimos?`

  return (
    <div className="mt-8 rounded-[28px] bg-ink p-7 text-linen md:p-10">
      <label htmlFor={id} className="block font-display text-[24px] leading-tight">
        Qual é a área do seu apartamento?
      </label>
      <div className="mt-4 flex items-center gap-3">
        <div className="relative w-36">
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={1}
            max={200}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="h-14 w-full rounded-2xl border border-linen/25 bg-linen/10 pl-4 pr-12 font-display text-[26px] text-linen tabular outline-none transition-colors [appearance:textfield] focus:border-ochre [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[15px] text-mist">m²</span>
        </div>
        <span aria-hidden className="text-mist">×</span>
        <span className="text-[15px] text-mist tabular">{brl(perM2)}/m²</span>
      </div>

      <div className="mt-7 border-t border-linen/15 pt-6" aria-live="polite">
        {!valid ? (
          <p className="text-[15px] text-mist">Digite a área em m² para ver o valor.</p>
        ) : tooBig ? (
          <div className="text-[15px] leading-relaxed text-mist">
            <p>
              O apartamento completo vai até {area(maxM2)}. Num apartamento maior, o projeto por ambiente cobre os
              cômodos que você vai reformar.
            </p>
            <Link
              href="/servicos/projeto-por-ambiente"
              className="link-draw -mb-2.5 mt-0.5 bg-origin-content py-2.5 text-[15px] text-linen"
              data-placement="valores-apartamento-maior"
            >
              Ver o projeto por ambiente <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        ) : (
          <>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-[20px] text-mist md:text-[24px]">{installments}x de</span>
              <span className="whitespace-nowrap font-display text-[56px] leading-none tracking-[-0.02em] tabular md:text-[72px]">
                {brl(installment)}
              </span>
            </p>
            <p className="mt-3 text-[15px] text-mist tabular">
              {hitMinimum
                ? `Total de ${brl(total)}: valor mínimo, o equivalente a ${area(minM2)}`
                : `Total de ${brl(total)} para ${area(m2)}`}
            </p>
          </>
        )}
      </div>

      {children}

      <a
        href={waLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-light mt-9 w-full sm:w-auto"
        data-placement="valores-apartamento"
      >
        <WhatsAppIcon className="h-5 w-5 text-whatsapp" />
        {ctaLabel}
      </a>
    </div>
  )
}
