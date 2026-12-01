'use client'

import { useEffect, useState } from 'react'
import { useHeroCtaGone } from '@/lib/useHeroCtaGone'
import { usePathname } from 'next/navigation'
import { isArtboardRoute, waLink } from '@/lib/site'
import { WhatsAppIcon } from './WhatsAppIcon'

/** Same breakpoint as Tailwind's `lg`. */
const DESKTOP = '(min-width: 1024px)'

/**
 * WhatsApp button in the bottom-right corner; appears once the visitor scrolls past the hero
 * actions. Service and audience pages have their own sticky bar with the price on phones, so
 * there it only shows on desktop.
 */
export function FloatingWhatsApp() {
  const pathname = usePathname()
  const visible = useHeroCtaGone(520, pathname)
  // Analytics tells the two apart; phones keep the placement name they always had.
  const [desktop, setDesktop] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP)
    const update = () => setDesktop(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  if (isArtboardRoute(pathname)) return null
  const hasStickyBar = pathname.startsWith('/servicos/') || pathname.startsWith('/para/')

  return (
    <a
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Conversar pelo WhatsApp"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
      data-placement={desktop ? 'flutuante-desktop' : 'flutuante-mobile'}
      className={`${hasStickyBar ? 'hidden lg:inline-flex' : 'inline-flex'} fixed bottom-4 right-4 z-40 h-14 items-center gap-2 rounded-full bg-whatsapp pl-4 pr-5 text-[15px] font-semibold text-white shadow-[0_12px_30px_-10px_rgb(var(--color-ink)/0.6)] transition-all duration-300 ease-elegant hover:-translate-y-0.5 hover:shadow-[0_16px_34px_-10px_rgb(var(--color-ink)/0.7)] active:scale-95 lg:bottom-6 lg:right-6 ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <WhatsAppIcon className="h-6 w-6" />
      WhatsApp
    </a>
  )
}
