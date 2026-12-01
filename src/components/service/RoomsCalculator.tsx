'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, ChevronDown, Plus, X } from 'lucide-react'
import { waLink } from '@/lib/site'
import type { AreaDiscount } from '@/data/services'

const brl = (n: number) => `R$ ${n.toLocaleString('pt-BR')}`
const area = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m²`
const parseM2 = (v: string) => Math.max(0, Number(v.replace(',', '.')) || 0)

const roomTypes = ['Cozinha', 'Banheiro', 'Quarto', 'Sala', 'Lavanderia', 'Outro'] as const
type RoomType = (typeof roomTypes)[number]
type Row = { key: number; type: RoomType; value: string }

/** More rooms than this is the apartamento completo. */
const MAX_ROOMS = 4
/** From this many rooms, or this total area, the apartamento completo (R$ 160/m²) is worth a look. */
const MULTI_ROOMS = 3
const MULTI_ROOM_M2 = 25

/** The discount for a number of rooms: the biggest tier that number reaches. */
const discountFor = (rooms: number, tiers: AreaDiscount[]) =>
  tiers.reduce<AreaDiscount | null>((best, t) => (rooms >= t.rooms && (!best || t.rooms > best.rooms) ? t : best), null)

const describe = (type: RoomType, m2: number) => `${type === 'Outro' ? 'outro ambiente' : type.toLowerCase()} de ${area(m2)}`

/**
 * Projeto por ambiente price: one line per room (type + m²), the discount for more than one
 * room, and the per-contract minimum. Starts from the visitor's own area, so nobody reads the
 * price of a bigger room than theirs.
 */
export function RoomsCalculator({
  perM2,
  minimum,
  discounts,
}: {
  perM2: number
  minimum: number
  discounts: AreaDiscount[]
}) {
  const id = useId()
  const [rows, setRows] = useState<Row[]>([{ key: 0, type: 'Cozinha', value: '10' }])
  const nextKey = useRef(1)
  const [focusKey, setFocusKey] = useState<number | null>(null)
  const inputs = useRef(new Map<number, HTMLInputElement>())

  useEffect(() => {
    if (focusKey === null) return
    inputs.current.get(focusKey)?.focus()
    setFocusKey(null)
  }, [focusKey])

  const update = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const remove = (key: number) => setRows((rs) => rs.filter((r) => r.key !== key))
  const add = () => {
    const key = nextKey.current++
    const used = new Set(rows.map((r) => r.type))
    const type = roomTypes.find((t) => !used.has(t)) ?? 'Outro'
    setRows((rs) => [...rs, { key, type, value: '' }])
    setFocusKey(key)
  }

  const filled = rows.map((r) => ({ ...r, m2: parseM2(r.value) })).filter((r) => r.m2 > 0)
  const totalM2 = filled.reduce((s, r) => s + r.m2, 0)
  const subtotal = filled.reduce((s, r) => s + Math.round(r.m2 * perM2), 0)
  const discount = discountFor(filled.length, discounts)
  const discountValue = discount ? Math.round((subtotal * discount.percent) / 100) : 0
  const afterDiscount = subtotal - discountValue
  const total = Math.max(afterDiscount, minimum)
  const hitMinimum = afterDiscount < minimum
  const valid = filled.length > 0

  // Shown on "Adicionar": the discount one more room would unlock, if it beats the current one.
  const withOneMore = discountFor(rows.length + 1, discounts)
  const nextTier = withOneMore !== discountFor(rows.length, discounts) ? withOneMore : null

  const message = `Olá, Beatriz! Vim pela página do projeto por ambiente e fiz a conta no site: ${filled
    .map((r) => describe(r.type, r.m2))
    .join(', ')}. Referência: a partir de ${brl(total)}${
    discount ? ` (com ${discount.percent}% de desconto por ${filled.length} ambientes)` : ''
  }${hitMinimum ? ' (valor mínimo)' : ''}. Pode me confirmar o valor?`

  return (
    <div className="rounded-[28px] bg-ink p-6 text-linen sm:p-8 md:p-10">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-clay-soft">Calculadora</p>
      <p id={`${id}-title`} className="mt-3 font-display text-[26px] leading-tight md:text-[30px]">
        Quais ambientes você vai fazer?
      </p>
      <p className="mt-2 text-[15px] leading-snug text-mist">
        Coloque a área de cada um. Uma medida com trena já serve.
      </p>

      <ul aria-labelledby={`${id}-title`} className="mt-6 space-y-3">
        {rows.map((r, i) => {
          const m2 = parseM2(r.value)
          return (
            <li key={r.key} className="rounded-2xl bg-linen/[0.06] p-3 sm:p-4">
              {/* Phone: type + remove on one line, area + subtotal below. Wider: type, area, remove. */}
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 [grid-template-areas:'type_remove'_'area_total'] sm:grid-cols-[minmax(0,1fr)_8rem_auto] sm:gap-x-3 sm:[grid-template-areas:'type_area_remove'_'total_total_total']">
                <div className="relative min-w-0 [grid-area:type]">
                  <select
                    aria-label={`Ambiente ${i + 1}`}
                    value={r.type}
                    onChange={(e) => update(r.key, { type: e.target.value as RoomType })}
                    className="h-14 w-full cursor-pointer appearance-none truncate rounded-2xl border border-linen/25 bg-transparent pl-4 pr-10 font-display text-[20px] text-linen outline-none transition-colors hover:border-linen/60 focus:border-ochre [&>option]:bg-ink [&>option]:text-linen"
                  >
                    {roomTypes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-mist"
                  />
                </div>
                <div className="relative w-32 [grid-area:area]">
                  <input
                    ref={(el) => {
                      if (el) inputs.current.set(r.key, el)
                      else inputs.current.delete(r.key)
                    }}
                    aria-label={`Área do ambiente ${i + 1}, em m²`}
                    type="number"
                    inputMode="decimal"
                    min={1}
                    max={200}
                    step={0.5}
                    placeholder="0"
                    value={r.value}
                    onChange={(e) => update(r.key, { value: e.target.value })}
                    className="h-14 w-full rounded-2xl border border-linen/25 bg-linen/10 pl-4 pr-11 font-display text-[24px] text-linen tabular outline-none transition-colors [appearance:textfield] placeholder:text-linen/30 focus:border-ochre [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[15px] text-mist">
                    m²
                  </span>
                </div>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => remove(r.key)}
                    aria-label={`Remover ambiente ${i + 1} (${r.type.toLowerCase()})`}
                    className="flex h-11 w-11 items-center justify-center justify-self-end rounded-full text-mist transition-colors [grid-area:remove] hover:bg-linen/10 hover:text-linen"
                  >
                    <X size={18} aria-hidden />
                  </button>
                )}
                <p className="px-1 text-right text-[14px] text-mist tabular [grid-area:total]">
                  {m2 > 0 ? (
                    <>
                      <span className="hidden sm:inline">
                        {area(m2)} × {brl(perM2)} ={' '}
                      </span>
                      <span className="text-[17px] text-linen sm:text-[14px]">{brl(Math.round(m2 * perM2))}</span>
                    </>
                  ) : (
                    'Digite a área'
                  )}
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      {rows.length < MAX_ROOMS && (
        <button
          type="button"
          onClick={add}
          className="mt-3 flex min-h-[52px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed border-linen/30 px-4 py-2 text-[15px] font-semibold text-linen transition-colors hover:border-ochre hover:text-ochre sm:flex-row sm:gap-2"
        >
          <span className="flex items-center gap-2">
            <Plus size={18} aria-hidden />
            Adicionar outro ambiente
          </span>
          {nextTier && (
            <span className="text-[14px] font-normal text-ochre sm:text-[15px]">
              <span aria-hidden className="hidden sm:inline">· </span>
              {nextTier.percent}% de desconto no total
            </span>
          )}
        </button>
      )}

      <div className="mt-7 border-t border-linen/15 pt-6" aria-live="polite">
        {valid ? (
          <>
            {discount && (
              <dl className="mb-4 space-y-1.5 text-[15px] text-mist tabular">
                <div className="flex justify-between gap-4">
                  <dt>Subtotal, {area(totalM2)}</dt>
                  <dd>{brl(subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-4 text-ochre">
                  <dt>
                    Desconto de {discount.percent}% ({filled.length} ambientes)
                  </dt>
                  <dd>− {brl(discountValue)}</dd>
                </div>
              </dl>
            )}
            <p>
              <span className="block text-[14px] text-mist">
                {discount ? 'Total' : `Valor para ${area(totalM2)}`}, a partir de
              </span>
              <span className="font-display text-[48px] leading-none tracking-[-0.02em] tabular md:text-[56px]">
                {brl(total)}
              </span>
              {hitMinimum && (
                <span className="mt-2 block text-[14px] text-mist">Aplicado o valor mínimo de {brl(minimum)}.</span>
              )}
            </p>
          </>
        ) : (
          <p className="text-[15px] text-mist">Digite a área de pelo menos um ambiente para ver o valor.</p>
        )}
      </div>

      {valid && (totalM2 >= MULTI_ROOM_M2 || rows.length >= MULTI_ROOMS) && (
        <div className="mt-5 rounded-2xl bg-linen/10 p-4 text-[14px] leading-snug text-mist">
          <p>
            Vai projetar o apartamento inteiro? No apartamento completo o m² sai por R$ 160, com todos os ambientes
            inclusos, até 60 m².
          </p>
          <Link
            href="/servicos/apartamento-completo"
            className="link-draw -mb-2.5 mt-0.5 bg-origin-content py-2.5 text-[14px] text-linen"
            data-placement="calculadora-apartamento"
          >
            Ver o apartamento completo <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
      )}

      {valid && (
        <>
          <a
            href={waLink(message)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-light mt-7 w-full"
            data-placement="calculadora"
          >
            Confirmar o valor pelo WhatsApp
          </a>
          <p className="mt-3 text-[13px] leading-snug text-mist">
            Referência. O valor final depende da complexidade e do escopo.
          </p>
        </>
      )}
    </div>
  )
}
