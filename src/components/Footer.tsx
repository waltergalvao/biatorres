'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { audiences, type AudienceSlug } from '@/data/audiences'
import {
  EMAIL,
  PRIMARY_CTA,
  SOCIAL_LINKS,
  WHATSAPP_DISPLAY,
  audienceLinks,
  isArtboardRoute,
  pageLinks,
  serviceLinks,
  waLink,
} from '@/lib/site'
import { Logo } from './Logo'

// Client component only to read the path: the ad landing pages (/para/*) get a footer with
// contact links and nothing else, like the header there, so paid traffic has no exits.

const linkClass = 'inline-flex min-h-[44px] items-center text-[15px] text-mist transition-colors duration-200 hover:text-linen'

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-[12px] font-semibold uppercase tracking-[0.16em] text-clay-soft">{title}</h2>
      <ul className="mt-3">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={linkClass}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Contacts({ message }: { message?: string }) {
  return (
    <>
      <li>
        <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className={linkClass} data-placement="rodape">
          WhatsApp {WHATSAPP_DISPLAY}
        </a>
      </li>
      <li>
        <a href={`mailto:${EMAIL}`} className={`${linkClass} break-all`} data-placement="rodape">
          {EMAIL}
        </a>
      </li>
    </>
  )
}

// Brand glyphs, filled so both read with the same weight at 24 px. Mist at rest; on hover each
// takes its network's colors: Instagram's gradient, and TikTok's white note with the cyan and red
// offsets of its logo (its black would vanish on the ink background).

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden="true"
      className="fill-current group-hover:fill-[url(#footer-instagram-gradient)]"
    >
      <defs>
        <linearGradient id="footer-instagram-gradient" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#FEDA75" />
          <stop offset="0.25" stopColor="#FA7E1E" />
          <stop offset="0.5" stopColor="#D62976" />
          <stop offset="0.75" stopColor="#962FBF" />
          <stop offset="1" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <path
        fillRule="evenodd"
        d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
      />
      <circle cx="17.5" cy="6.5" r="1.25" />
    </svg>
  )
}

function TikTokIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={24}
      height={24}
      aria-hidden="true"
      className="fill-current group-hover:fill-white group-hover:[filter:drop-shadow(-1px_-1px_0_#25F4EE)_drop-shadow(1px_1px_0_#FE2C55)]"
    >
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07Z" />
    </svg>
  )
}

const socialIcons: Record<(typeof SOCIAL_LINKS)[number]['label'], () => JSX.Element> = {
  Instagram: InstagramIcon,
  TikTok: TikTokIcon,
}

function SocialIcons() {
  return (
    <ul className="-mx-2.5 flex items-center gap-1">
      {SOCIAL_LINKS.map((link) => {
        const Icon = socialIcons[link.label]
        return (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${link.label} da Beatriz Torres`}
              title={link.label}
              className="group flex h-11 w-11 items-center justify-center text-mist transition-colors duration-200"
              data-placement="rodape"
            >
              <Icon />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/** Copyright line. The social icons sit on its right, except on the ad landing pages (no exits there). */
function Credits({ social = false }: { social?: boolean }) {
  return (
    <div className="mt-16 flex flex-col gap-3 border-t border-linen/15 pt-8 text-[13px] text-mist md:flex-row md:items-center md:justify-between">
      <span suppressHydrationWarning>© {new Date().getFullYear()} Beatriz Torres Arquitetura</span>
      {social && <SocialIcons />}
    </div>
  )
}

function LandingFooter({ message }: { message?: string }) {
  return (
    <footer className="bg-ink text-linen">
      <div className="container-site pb-28 pt-14 md:pb-10 md:pt-16">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <p className="font-display text-[21px] font-medium tracking-[-0.01em]">Beatriz Torres Arquitetura</p>
          <ul className="flex flex-col md:flex-row md:gap-8">
            <Contacts message={message} />
          </ul>
        </div>
        <Credits />
      </div>
    </footer>
  )
}

export function Footer() {
  const pathname = usePathname()

  if (isArtboardRoute(pathname)) return null

  if (pathname.startsWith('/para/')) {
    const slug = pathname.split('/')[2] as AudienceSlug
    return <LandingFooter message={audiences[slug]?.cta.message} />
  }

  return (
    <footer className="bg-ink text-linen">
      {/* Bottom padding clears the floating WhatsApp button (about 80 px tall with its offset),
          which would otherwise cover the social icons at the end of the page. */}
      <div className="container-site pb-28 pt-16 md:pb-24 md:pt-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo tone="light" />
            <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-mist">
              Projeto de interiores para apartamentos pequenos, primeiro imóvel e studios para
              alugar. Atendimento online.
            </p>
            <a
              href={PRIMARY_CTA.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-light mt-8"
              data-placement="rodape"
            >
              {PRIMARY_CTA.label}
            </a>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-8">
            <Column title="Serviços" links={serviceLinks} />
            <Column title="Para quem" links={audienceLinks} />
            <div className="col-span-2 sm:col-span-1">
              <Column title="Beatriz Torres" links={[{ href: '/', label: 'Início' }, ...pageLinks]} />
              <ul className="mt-4">
                <Contacts />
                <li className="pt-2 text-[15px] text-mist">São Paulo, SP</li>
              </ul>
            </div>
          </div>
        </div>

        <Credits social />
      </div>
    </footer>
  )
}
