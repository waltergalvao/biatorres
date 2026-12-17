"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Image from "next/image";
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Forward,
  Heart,
  House,
  Images,
  Inbox,
  LayoutGrid,
  Link2,
  Lock,
  MessageCircle,
  MoreHorizontal,
  Music2,
  Pin,
  Play,
  Plus,
  Radio,
  Repeat2,
  Search,
  Send,
  Settings,
  Share2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { TIKTOK_SAFE, TIKTOK_SIZE } from "@/data/tiktok";
import { DownloadPost } from "./DownloadPosts";

/**
 * The /social review page drawn as the TikTok profile: the grid of 3:4 covers cut from the 9:16
 * posts, and a click opens the post full height with TikTok's buttons and caption drawn on top
 * (they can be hidden, and the safe zones shown), next to the full caption and the pinned comment.
 *
 * The artboards are rendered on the server and arrive here as nodes, at their real 1080 × 1920.
 */

const { width: W, height: H } = TIKTOK_SIZE;
const S = TIKTOK_SAFE;
const RED = "#FE2C55";
const INK = "#161823";
const GREY = "rgba(22,24,35,0.6)";
const font = {
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
};

export type TtPost = {
  slug: string;
  order: number;
  label: string;
  caption: string;
  slides: ReactNode[];
  downloads: string[];
};

export type TtProfile = {
  handle: string;
  name: string;
  bio: string[];
  link: string;
  avatar: string;
};

/** A 1080 × 1920 artboard scaled to cover a box and cropped from the middle, like TikTok's grid. */
function Scaled({
  node,
  width,
  height,
  children,
}: {
  node: ReactNode;
  width: number;
  height: number;
  children?: ReactNode;
}) {
  const scale = Math.max(width / W, height / H);
  return (
    <div className="relative overflow-hidden" style={{ width, height }}>
      <div
        className="absolute"
        style={{
          left: (width - W * scale) / 2,
          top: (height - H * scale) / 2,
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {node}
        {children}
      </div>
    </div>
  );
}

/** Caption with the hashtags in bold, as TikTok shows them. */
function Caption({ text }: { text: string }) {
  return (
    <>
      {text.split(/(#[0-9A-Za-zÀ-ÿ_]+)/).map((part, i) =>
        part.startsWith("#") ? (
          <b key={i} className="font-semibold">
            {part}
          </b>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function Avatar({ src, size }: { src: string; size: number }) {
  return (
    <span
      className="relative block shrink-0 overflow-hidden rounded-full bg-neutral-200"
      style={{ width: size, height: size }}
    >
      <Image
        src={src}
        alt=""
        fill
        unoptimized
        sizes={`${size}px`}
        className="object-cover"
      />
    </span>
  );
}

function useViewport() {
  const [vp, setVp] = useState({ w: 1440, h: 900 });
  useEffect(() => {
    const bar = () =>
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--sim-bar",
        ),
      ) || 0;
    const read = () =>
      setVp({
        w: document.documentElement.clientWidth,
        h: window.innerHeight - bar(),
      });
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, []);
  return vp;
}

/**
 * What the TikTok app draws over a photo post, in artboard px: the tabs, the button column, the
 * handle and caption. Drawn inside the scaled artboard, so it lands where it will on a phone.
 */
function PhoneUi({
  handle,
  avatar,
  caption,
  count,
  index,
}: {
  handle: string;
  avatar: string;
  caption: string;
  count: number;
  index: number;
}) {
  const shadow = {
    textShadow: "0 1px 3px rgba(0,0,0,0.6)",
    filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.5))",
  };
  const first = caption.split("\n").find((l) => l.trim()) ?? "";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 text-white"
      style={{ ...font, ...shadow }}
    >
      <div className="absolute inset-x-0 top-0 h-[260px] bg-gradient-to-b from-black/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[560px] bg-gradient-to-t from-black/55 to-transparent" />
      {/* Tabs */}
      <p className="absolute left-[40px] top-[92px] text-[30px] font-bold">
        LIVE
      </p>
      <div className="absolute inset-x-0 top-[84px] flex justify-center gap-[52px] text-[36px] font-bold">
        <span className="opacity-70">Seguindo</span>
        <span className="relative">
          Para você
          <span className="absolute -bottom-[14px] left-1/2 h-[6px] w-[64px] -translate-x-1/2 rounded-full bg-white" />
        </span>
      </div>
      <Search
        className="absolute right-[40px] top-[86px]"
        size={50}
        strokeWidth={2.4}
      />

      {/* Button column */}
      <div
        className="absolute flex flex-col items-center gap-[42px] text-[26px] font-semibold"
        style={{ right: 0, width: S.right, top: 1000 }}
      >
        <span className="relative mb-[18px]">
          <span className="block overflow-hidden rounded-full border-[3px] border-white">
            <Avatar src={avatar} size={96} />
          </span>
          <span
            className="absolute -bottom-[18px] left-1/2 flex h-[40px] w-[40px] -translate-x-1/2 items-center justify-center rounded-full"
            style={{ background: RED }}
          >
            <Plus size={28} strokeWidth={3} />
          </span>
        </span>
        {[Heart, MessageCircle, Bookmark].map((Icon, i) => (
          <span key={i} className="flex flex-col items-center gap-[6px]">
            <Icon size={76} strokeWidth={1} fill="white" />—
          </span>
        ))}
        <span className="flex flex-col items-center gap-[6px]">
          <Forward size={76} strokeWidth={2.6} />—
        </span>
        <span className="mt-[10px] flex h-[96px] w-[96px] items-center justify-center rounded-full border-[18px] border-[#222] bg-neutral-500">
          <Music2 size={30} />
        </span>
      </div>

      {/* Photo mode dots */}
      {count > 1 && (
        <div
          className="absolute inset-x-0 flex justify-center gap-[10px]"
          style={{ top: H - S.bottom + 20 }}
        >
          {Array.from({ length: count }, (_, i) => (
            <span
              key={i}
              className="h-[12px] w-[12px] rounded-full"
              style={{
                background: i === index ? "white" : "rgba(255,255,255,0.45)",
              }}
            />
          ))}
        </div>
      )}

      {/* Handle and caption */}
      <div
        className="absolute left-[40px]"
        style={{ right: S.right + 20, top: H - S.bottom + 80 }}
      >
        <p className="text-[36px] font-bold">{handle}</p>
        <p className="mt-[14px] line-clamp-2 text-[32px] leading-[1.3]">
          {first} <b>mais</b>
        </p>
        <p className="mt-[18px] flex items-center gap-[12px] text-[28px]">
          <Music2 size={30} /> som original - {handle}
        </p>
      </div>
    </div>
  );
}

/** The safe zones, shaded: what TikTok covers. */
function SafeZones() {
  const zone =
    "absolute border-2 border-dashed border-[#FE2C55] bg-[#FE2C55]/30";
  const label =
    "absolute rounded-md bg-[#FE2C55] px-3 py-1 text-[26px] font-bold text-white";
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={font}
    >
      <div
        className={zone}
        style={{ left: 0, right: 0, top: 0, height: S.top }}
      />
      <div
        className={zone}
        style={{ left: 0, right: 0, bottom: 0, height: S.bottom }}
      />
      <div
        className={zone}
        style={{ right: 0, width: S.right, top: S.top, bottom: S.bottom }}
      />
      <span className={label} style={{ left: 24, top: S.top - 52 }}>
        Abas do TikTok
      </span>
      <span className={label} style={{ left: 24, bottom: S.bottom - 52 }}>
        Legenda
      </span>
      {/* The 3:4 cover the profile grid shows. */}
      <div
        className="absolute inset-x-0 border-y-4 border-dotted border-white/90"
        style={{ top: (H - (W * 4) / 3) / 2, height: (W * 4) / 3 }}
      />
    </div>
  );
}

export function TikTokProfile({
  posts,
  profile,
  firstComment,
}: {
  posts: TtPost[];
  profile: TtProfile;
  firstComment: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);
  const [showOrder, setShowOrder] = useState(false);
  const [showUi, setShowUi] = useState(true);
  const [showSafe, setShowSafe] = useState(false);
  const swipe = useRef<number | null>(null);
  const vp = useViewport();

  useEffect(() => {
    // /social?view=tiktok&post=<slug> opens straight on that post.
    const i = posts.findIndex(
      (p) => p.slug === new URLSearchParams(window.location.search).get("post"),
    );
    if (i >= 0) setOpen(i);
    // Only on load.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const current = open === null ? null : posts[open];
  const slides = current?.slides ?? [];

  const go = useCallback((to: number | null) => {
    setOpen(to);
    setSlide(0);
  }, []);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") go(null);
      if (e.key === "ArrowRight")
        setSlide((s) => Math.min(s + 1, slides.length - 1));
      if (e.key === "ArrowLeft") setSlide((s) => Math.max(s - 1, 0));
      if (e.key === "ArrowDown" && open < posts.length - 1) go(open + 1);
      if (e.key === "ArrowUp" && open > 0) go(open - 1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, slides.length, posts.length, go]);

  const compact = vp.w < 1180;
  const gridW = Math.min(935, vp.w - (compact ? 72 : 240) - 48);
  const tileW = Math.floor((gridW - 2 * 12) / 3);
  const tileH = Math.round((tileW * 4) / 3);

  const panelW = compact ? 340 : 400;
  const mediaH = Math.floor(Math.max(400, vp.h - 40));
  const mediaW = Math.floor((mediaH * W) / H);

  return (
    <div className="flex min-h-screen bg-white" style={{ ...font, color: INK }}>
      {/* TikTok's left menu. Only the review options at the bottom do something. */}
      <aside
        style={{
          top: "var(--sim-bar, 0px)",
          height: "calc(100vh - var(--sim-bar, 0px))",
        }}
        className={`sticky flex ${compact ? "w-[72px] px-2" : "w-[240px] px-3"} shrink-0 flex-col overflow-y-auto border-r border-[#e3e3e4] pb-5 pt-5`}
      >
        <div className="mb-4 flex items-center gap-2 px-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-white">
            <Music2 size={20} strokeWidth={2.4} />
          </span>
          {!compact && (
            <span className="text-[24px] font-extrabold tracking-[-0.02em]">
              TikTok
            </span>
          )}
          {!compact && (
            <span
              className="ml-1 rounded-full bg-[#f1f1f2] px-2 py-0.5 text-[11px] font-semibold"
              style={{ color: GREY }}
            >
              Prévia
            </span>
          )}
        </div>
        {!compact && (
          <div
            className="mb-3 flex items-center gap-2 rounded-full bg-[#f1f1f2] px-4 py-2.5 text-[15px]"
            style={{ color: GREY }}
          >
            <Search size={18} /> Pesquisar
          </div>
        )}
        <nav className="flex flex-col text-[17px] font-semibold">
          {[
            [House, "Para você"],
            [Compass, "Explorar"],
            [UserPlus, "Seguindo"],
            [Users, "Amigos"],
            [Radio, "LIVE"],
            [Send, "Mensagens"],
            [Inbox, "Atividade"],
            [Plus, "Carregar"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof House;
            return (
              <span
                key={label as string}
                className="flex items-center gap-3 rounded-lg px-2 py-2.5"
              >
                <I size={24} strokeWidth={2} />
                {!compact && (label as string)}
              </span>
            );
          })}
          <span
            className="flex items-center gap-3 rounded-lg px-2 py-2.5"
            style={{ color: RED }}
          >
            <Avatar src={profile.avatar} size={24} />
            {!compact && "Perfil"}
          </span>
          <span className="flex items-center gap-3 rounded-lg px-2 py-2.5">
            <MoreHorizontal size={24} />
            {!compact && "Mais"}
          </span>
        </nav>
        <div
          className={`mt-auto space-y-3 rounded-xl bg-[#f8f8f8] ${compact ? "p-2 text-[11px]" : "p-3 text-[13px]"}`}
          style={{ color: GREY }}
        >
          {!compact && (
            <p className="font-semibold" style={{ color: INK }}>
              Revisão
            </p>
          )}
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              aria-label="Mostrar a ordem de postagem"
              checked={showOrder}
              onChange={(e) => setShowOrder(e.target.checked)}
            />
            {compact ? "1º" : "Mostrar a ordem de postagem"}
          </label>
          {!compact && (
            <p>
              No TikTok saem {posts.length} posts: a fileira de boas-vindas não
              funciona lá, então só o post do meio (“Oi, eu sou a Beatriz”)
              entra.
            </p>
          )}
        </div>
      </aside>

      <main className="flex-1 overflow-x-auto">
        <div className="mx-auto pt-8" style={{ width: gridW }}>
          {/* Profile header */}
          <header className="flex items-start gap-7">
            <Avatar src={profile.avatar} size={180} />
            <section className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h1 className="text-[26px] font-bold leading-tight">
                  {profile.handle}
                </h1>
                <span className="text-[17px] font-semibold">
                  {profile.name}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-2 text-[15px] font-semibold">
                <span
                  className="rounded-lg px-5 py-2 text-white"
                  style={{ background: RED }}
                >
                  Editar perfil
                </span>
                <span className="rounded-lg bg-[#f1f1f2] px-5 py-2">
                  Promover
                </span>
                <span className="rounded-lg bg-[#f1f1f2] p-2">
                  <Settings size={20} />
                </span>
                <span className="rounded-lg bg-[#f1f1f2] p-2">
                  <Share2 size={20} />
                </span>
              </div>
              <ul className="mt-4 flex gap-5 text-[16px]">
                {["Seguindo", "Seguidores", "Curtidas"].map((label) => (
                  <li key={label}>
                    <b className="mr-1.5 font-bold">—</b>
                    <span style={{ color: GREY }}>{label}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 text-[15px] leading-[21px]">
                {profile.bio.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <p className="mt-1 flex items-center gap-1.5 font-semibold">
                  <Link2 size={16} strokeWidth={2.4} />
                  {profile.link}
                </p>
              </div>
            </section>
          </header>

          {/* Tabs */}
          <div className="mt-8 flex items-end justify-between border-b border-[#e3e3e4]">
            <div className="flex text-[17px] font-semibold">
              <span
                className="-mb-px flex h-[44px] items-center gap-2 border-b-2 px-6"
                style={{ borderColor: INK }}
              >
                <LayoutGrid size={18} /> Vídeos
              </span>
              {[
                [Repeat2, "Reposts"],
                [Bookmark, "Favoritos"],
              ].map(([Icon, label]) => {
                const I = Icon as typeof House;
                return (
                  <span
                    key={label as string}
                    className="flex h-[44px] items-center gap-2 px-6"
                    style={{ color: GREY }}
                  >
                    <I size={18} /> {label as string}
                  </span>
                );
              })}
              <span
                className="flex h-[44px] items-center gap-2 px-6"
                style={{ color: GREY }}
              >
                <Lock size={16} /> Curtidos
              </span>
            </div>
            <div className="mb-2 flex rounded-md bg-[#f1f1f2] p-0.5 text-[13px] font-semibold">
              <span className="rounded bg-white px-3 py-1 shadow-sm">
                Mais recentes
              </span>
              <span className="px-3 py-1" style={{ color: GREY }}>
                Populares
              </span>
              <span className="px-3 py-1" style={{ color: GREY }}>
                Mais antigos
              </span>
            </div>
          </div>

          {/* The grid, newest first, each post cut to 3:4 from the middle. */}
          <div
            id="grade-tiktok"
            className="grid grid-cols-3 gap-3 bg-white pb-16 pt-4"
          >
            {posts.map((post, i) => (
              <button
                key={post.slug}
                type="button"
                onClick={() => go(i)}
                className="group relative block overflow-hidden rounded-md bg-neutral-100 text-left"
                style={{ width: tileW, height: tileH }}
                aria-label={`Abrir ${post.label}`}
              >
                <Scaled node={post.slides[0]} width={tileW} height={tileH} />
                <span className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
                <span className="absolute inset-x-0 bottom-0 flex h-14 items-end gap-1 bg-gradient-to-t from-black/50 to-transparent px-2.5 pb-2 text-[15px] font-semibold text-white">
                  <Play
                    size={16}
                    fill="white"
                    strokeWidth={0}
                    className="mb-[3px]"
                  />{" "}
                  —
                </span>
                {post.slides.length > 1 && (
                  <span
                    className="absolute right-2 top-2 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.6)]"
                    aria-label="Carrossel de fotos"
                  >
                    <Images size={20} strokeWidth={2.2} />
                  </span>
                )}
                {showOrder && (
                  <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-semibold text-white">
                    {post.order}º
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* The post, opened */}
      {current && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 flex bg-[#121212]"
          style={{ top: "var(--sim-bar, 0px)" }}
          onClick={() => go(null)}
        >
          <div className="relative flex flex-1 items-center justify-center">
            <button
              type="button"
              aria-label="Fechar"
              className="absolute left-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white"
              onClick={() => go(null)}
            >
              <X size={24} />
            </button>

            {/* Previous and next post, up and down like TikTok. */}
            <div
              className="absolute right-5 top-1/2 flex -translate-y-1/2 flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Post anterior"
                disabled={open === 0}
                onClick={() => go(open! - 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-30"
              >
                <ChevronUp size={24} />
              </button>
              <button
                type="button"
                aria-label="Próximo post"
                disabled={open === posts.length - 1}
                onClick={() => go(open! + 1)}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white disabled:opacity-30"
              >
                <ChevronDown size={24} />
              </button>
            </div>

            {/* Media: swipe or arrows for the photos of a carousel. The arrows sit outside it. */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <div
                className="relative touch-pan-y select-none overflow-hidden rounded-lg bg-black"
                style={{ width: mediaW, height: mediaH }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => (swipe.current = e.clientX)}
                onPointerUp={(e) => {
                  if (swipe.current === null) return;
                  const dx = e.clientX - swipe.current;
                  swipe.current = null;
                  if (dx < -50)
                    setSlide((s) => Math.min(s + 1, slides.length - 1));
                  if (dx > 50) setSlide((s) => Math.max(s - 1, 0));
                }}
              >
                <Scaled node={slides[slide]} width={mediaW} height={mediaH}>
                  {showUi && (
                    <PhoneUi
                      handle={profile.handle}
                      avatar={profile.avatar}
                      caption={current.caption}
                      count={slides.length}
                      index={slide}
                    />
                  )}
                  {showSafe && <SafeZones />}
                </Scaled>
              </div>
              {slide > 0 && (
                <button
                  type="button"
                  aria-label="Foto anterior"
                  onClick={() => setSlide(slide - 1)}
                  className="absolute -left-14 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
                >
                  <ChevronLeft size={22} />
                </button>
              )}
              {slide < slides.length - 1 && (
                <button
                  type="button"
                  aria-label="Próxima foto"
                  onClick={() => setSlide(slide + 1)}
                  className="absolute -right-14 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
                >
                  <ChevronRight size={22} />
                </button>
              )}
            </div>
          </div>

          {/* Panel */}
          <div
            style={{ width: panelW }}
            className="flex shrink-0 flex-col bg-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-[15px] leading-[21px]">
              <div className="flex items-center gap-3">
                <Avatar src={profile.avatar} size={40} />
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="text-[17px] font-bold">{profile.handle}</p>
                  <p className="text-[13px]" style={{ color: GREY }}>
                    {profile.name} · {current.order}º post
                  </p>
                </div>
                <span
                  className="rounded-md px-5 py-1.5 text-[15px] font-semibold text-white"
                  style={{ background: RED }}
                >
                  Seguir
                </span>
              </div>
              <p className="whitespace-pre-line">
                <Caption text={current.caption} />
              </p>
              <p className="flex items-center gap-2 text-[14px]">
                <Music2 size={14} /> som original - {profile.handle}
              </p>
              <div
                className="flex gap-5 text-[12px] font-semibold"
                style={{ color: GREY }}
              >
                {[Heart, MessageCircle, Bookmark, Share2].map((Icon, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f1f1f2]"
                      style={{ color: INK }}
                    >
                      <Icon size={18} fill={i < 3 ? "currentColor" : "none"} />
                    </span>
                    —
                  </span>
                ))}
              </div>
              <div className="border-t border-[#e3e3e4] pt-4">
                <p className="mb-4 text-[14px] font-semibold">
                  Comentários (1)
                </p>
                <div className="flex gap-3">
                  <Avatar src={profile.avatar} size={40} />
                  <div className="min-w-0">
                    <p
                      className="text-[14px] font-semibold"
                      style={{ color: GREY }}
                    >
                      {profile.handle} ·{" "}
                      <span style={{ color: RED }}>Criador</span>
                    </p>
                    <p className="mt-0.5">{firstComment}</p>
                    <p
                      className="mt-1.5 flex items-center gap-1 text-[13px]"
                      style={{ color: GREY }}
                    >
                      <Pin size={13} /> Fixado
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div
              className="space-y-2 border-t border-[#e3e3e4] px-5 py-3 text-[13px]"
              style={{ color: GREY }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2px]">
                {slides.length > 1
                  ? `Foto ${slide + 1} de ${slides.length}`
                  : "Foto única"}{" "}
                · 1080 × 1920
              </p>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showUi}
                  onChange={(e) => setShowUi(e.target.checked)}
                />
                Mostrar os botões e a legenda do TikTok
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showSafe}
                  onChange={(e) => setShowSafe(e.target.checked)}
                />
                Mostrar as zonas que o TikTok cobre
              </label>
              {current.downloads[slide] && (
                <DownloadPost
                  slug={current.downloads[slide]}
                  className="w-full justify-center"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
