/**
 * Beatriz Torres — design tokens (brand kit "Editorial quente").
 *
 * This file is the single source of truth for the brand. Change a value here and it changes
 * everywhere:
 * - the website: Tailwind writes each color as a CSS variable on :root (`--color-clay: 143 98 28`)
 *   and every utility (`bg-clay`, `text-ink/70`, `border-line`…) reads that variable;
 * - anything that needs real values instead of CSS (social media images with next/og or Satori,
 *   Figma, Canva brand kits, e-mail templates): import from here and use the hex values.
 *
 * Keep this file free of imports: tailwind.config.ts loads it at build time.
 *
 * Palette: green is the brand (forest, sage, ink). Primary buttons on light backgrounds are deep
 * green (action, white text); gold carries the text accents (clay: italic words, eyebrows, links,
 * rules) and the button on dark backgrounds (btn-gold, bright ochre).
 * Token names clay / clay-deep / clay-soft come from the old terracotta palette; they now hold
 * the brass gold (text accents on light backgrounds) and the light gold for dark ones.
 *
 * Contrast (WCAG, AA for body text except where noted): ink on linen 13.3:1 · ink-soft on linen 6.3:1 ·
 * ink-soft on sand 5.6:1 · clay on linen 4.6:1 · clay on sand 4.1:1 (below AA for small text; fine for large) · white on clay 5.3:1 · white on clay-deep 6.9:1 ·
 * white on action 8.9:1 · white on action-deep 11.4:1 ·
 * ochre-ink on ochre 5.4:1 (on ochre-deep 4.8:1) · ochre on ink 5.6:1 · clay-soft on ink 9.4:1 ·
 * mist on ink 8.8:1 · paper on forest 8.1:1 · olive on linen 5.7:1 · olive on sand 5.0:1 ·
 * white on whatsapp 5.3:1.
 * Check these again if you change a color.
 */

export type ColorToken = {
  /** Hex value, the only place it is written. */
  hex: string
  /** What the color is for. */
  role: string
}

/**
 * Colors. The key is the token name: `clayDeep` becomes the CSS variable `--color-clay-deep` and
 * the Tailwind class `bg-clay-deep`.
 */
export const colors = {
  linen: { hex: '#F3EEE5', role: 'Fundo da página' },
  paper: { hex: '#FAF8F3', role: 'Cartões e superfícies elevadas' },
  sand: { hex: '#E6E0D2', role: 'Fundo de seção alternada' },
  sandDeep: { hex: '#D8D0BE', role: 'Areia mais escura, para contraste sobre sand' },
  line: { hex: '#D3CBB9', role: 'Linhas finas e bordas (decorativas)' },
  ink: { hex: '#1F2721', role: 'Texto principal e faixas escuras (verde quase preto)' },
  inkSoft: { hex: '#59564E', role: 'Texto secundário (taupe, para não se confundir com o verde)' },
  mist: { hex: '#BCC7BD', role: 'Texto secundário sobre fundo escuro' },
  action: { hex: '#34503A', role: 'Botão principal sobre fundo claro (verde musgo profundo, texto branco)' },
  actionDeep: { hex: '#283F2D', role: 'Hover e pressionado do botão principal' },
  clay: { hex: '#8F621C', role: 'Destaques em texto sobre fundo claro: itálicos, rótulos, links (ouro latão)' },
  clayDeep: { hex: '#7A5217', role: 'Hover dos destaques em texto' },
  claySoft: { hex: '#E3C88E', role: 'Ouro claro; monograma e destaque sobre fundo escuro' },
  forest: { hex: '#3F5042', role: 'Verde da marca: monograma, faixa de chamada final' },
  sage: { hex: '#4D5A4F', role: 'Verde da marca, tom mais suave' },
  olive: { hex: '#635F30', role: 'Acento secundário (musgo)' },
  ochre: { hex: '#C89234', role: 'Botão e destaques sobre fundo escuro (texto ochre-ink)' },
  ochreDeep: { hex: '#BC8A2E', role: 'Hover do botão sobre fundo escuro' },
  ochreInk: { hex: '#352406', role: 'Texto sobre ochre (ouro bem escuro): 5.4:1, no hover 4.8:1' },
  whatsapp: { hex: '#1F7A4D', role: 'Ícone e botão do WhatsApp (verde escurecido para contraste AA)' },
} satisfies Record<string, ColorToken>

export type ColorName = keyof typeof colors

/** Fonts: loaded with next/font in src/app/layout.tsx (Google Fonts). */
export const fonts = {
  display: {
    family: 'Fraunces',
    variable: '--font-fraunces',
    use: 'Títulos, preços e números. Peso 300–500, itálico nos destaques, SOFT 50.',
  },
  sans: {
    family: 'Hanken Grotesk',
    variable: '--font-hanken',
    use: 'Texto corrido, botões, rótulos.',
  },
} as const

/** `clayDeep` → `clay-deep` */
export const kebab = (name: string) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)

/** `#8F621C` → `143 98 28`, the format Tailwind needs to apply opacity (`bg-clay/40`). */
export function rgbChannels(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16)
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

/** CSS variable name for a color: `cssVar('clayDeep')` → `--color-clay-deep`. */
export const cssVar = (name: ColorName) => `--color-${kebab(name)}`

/** All color variables, ready for `:root`. */
export function colorVariables(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(colors).map(([name, c]) => [cssVar(name as ColorName), rgbChannels(c.hex)]),
  )
}

/** Plain hex map, e.g. for next/og: `hex.clay` → `#8F621C`. */
export const hex = Object.fromEntries(Object.entries(colors).map(([name, c]) => [name, c.hex])) as Record<
  ColorName,
  string
>
