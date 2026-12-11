import Image from 'next/image'
import { Check } from 'lucide-react'
import { unsplash } from '@/lib/site'
import { POST_SIZE, SOCIAL_HANDLE, type SocialPost } from '@/data/social'
import { WhatsAppIcon } from '../WhatsAppIcon'
import { Monogram } from '../Monogram'

/**
 * One Instagram post at its real size (1080×1350). Same language as the site: linen ground, the
 * service photo, the title in Fraunces with an italic terracotta word, the dark card from
 * the home hero, a check list and one action. Every color comes from the design tokens.
 */
export function PostArtboard({ post, id }: { post: SocialPost; id?: string }) {
  return (
    <div
      id={id}
      data-artboard
      className="relative overflow-hidden bg-linen font-sans text-ink"
      style={{ width: POST_SIZE.width, height: POST_SIZE.height }}
    >
      {/* Brand bar */}
      <div className="absolute inset-x-16 top-14 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Monogram weight={2.6} className="h-[64px] w-auto text-clay" />
          <div className="leading-none">
            <p className="font-display text-[30px] font-medium tracking-[-0.01em]">Beatriz Torres</p>
            <p className="mt-1.5 text-[13px] font-semibold uppercase tracking-[0.24em] text-ink-soft">Arquitetura &amp; interiores</p>
          </div>
        </div>
        <p className="text-[15px] font-semibold uppercase tracking-[0.18em] text-clay">Projeto de interiores</p>
      </div>

      {/* Photo */}
      <div className="absolute left-16 right-16 top-[148px] h-[620px] overflow-hidden rounded-[36px] bg-sand">
        <Image src={unsplash(post.image)} alt={post.imageAlt} fill priority sizes="952px" quality={85} className="object-cover" />
        <span className="absolute left-7 top-7 rounded-full bg-linen/90 px-5 py-2.5 text-[17px] font-semibold text-ink backdrop-blur-sm">
          {post.tag}
        </span>
      </div>

      {/* Who the service is for, in a dark card overlapping the photo like the home hero */}
      <div className="absolute right-[104px] top-[548px] w-[440px] rounded-[28px] bg-ink px-9 pb-9 pt-8 text-linen shadow-[0_30px_60px_-30px_rgb(var(--color-ink)/0.7)]">
        <p className="text-[15px] font-semibold uppercase tracking-[0.18em] text-ochre">{post.card.eyebrow}</p>
        <p className="mt-4 font-display text-[36px] leading-[1.12] tracking-[-0.015em]">{post.card.text}</p>
      </div>

      {/* Title */}
      <p className="absolute left-16 top-[832px] w-[560px] font-display text-[92px] leading-[0.98] tracking-[-0.025em]">
        {post.title[0]}
        <br />
        <em className="italic text-clay">{post.title[1]}</em>
      </p>

      {/* What is included */}
      <ul className="absolute inset-x-16 top-[1062px] grid grid-cols-2 gap-x-10 gap-y-5">
        {post.features.map((f) => (
          <li key={f} className="flex items-start gap-3 text-[22px] leading-snug">
            <Check size={26} strokeWidth={2.2} aria-hidden className="mt-0.5 shrink-0 text-clay" />
            {f}
          </li>
        ))}
      </ul>

      {/* Action */}
      <div className="absolute inset-x-16 bottom-14 flex items-center justify-between border-t border-line pt-7">
        <p className="flex items-center gap-3 text-[22px] font-semibold">
          <WhatsAppIcon className="h-8 w-8 text-whatsapp" />
          {post.cta}
        </p>
        <p className="text-[20px] font-semibold text-clay">{SOCIAL_HANDLE}</p>
      </div>
    </div>
  )
}
