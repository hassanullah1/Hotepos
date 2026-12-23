"use client";

import { useEffect, useRef, useState } from "react";
import {
  BedDouble,
  TrendingUp,
  CalendarCheck,
  ArrowRight,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

/* ───────────── demo data (edit freely) ───────────── */
const KPIS = [
  { label: "Occupancy", to: 86, d: 0, suf: "%", delta: "+4.2%" },
  { label: "Bookings", to: 214, d: 0, suf: "", delta: "+9.1%" },
  { label: "Revenue", to: 38.5, d: 1, pre: "Af ", suf: "k", delta: "+12%" },
];
const WEEK = [62, 70, 66, 78, 84, 96, 88]; // occupancy % per day
const DAYS = [..."MTWTFSS"];
const ROOMS = [
  { n: "Standard", v: 92 },
  { n: "Deluxe", v: 81 },
  { n: "Suite", v: 64 },
];
const CYCLE_MS = 9000;

/* ───────────── tokens ───────────── */
const GOLD = "#E0B93A";
const GREEN = "#4ADE80";
const dim = (a: number) => `rgba(255,255,255,${a})`;
const q = (v: number) => `${(v / 6.4).toFixed(3)}cqw`; // scene units (640 wide) → laptop width
const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";
const anim = (name: string, delay = 0, dur = 0.6): React.CSSProperties => ({
  animation: `${name} ${dur}s cubic-bezier(.22,1,.36,1) ${delay}s both`,
});
const card: React.CSSProperties = {
  background: dim(0.05),
  border: `1px solid ${dim(0.08)}`,
  borderRadius: q(7),
  padding: q(9),
};

/* ───────────── hooks ───────────── */
function useCycle() {
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setInView(e.isIntersecting);
        if (e.isIntersecting) setCycle((c) => c + 1);
      },
      { threshold: 0.3 },
    );
    ref.current && io.observe(ref.current);
    return () => io.disconnect();
  }, []);

  // replay the animations every few seconds while visible
  useEffect(() => {
    if (!inView || matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    const id = setInterval(() => setCycle((c) => c + 1), CYCLE_MS);
    return () => clearInterval(id);
  }, [inView]);

  return { ref, inView, cycle };
}

function Count({
  to,
  d = 0,
  pre = "",
  suf = "",
}: {
  to: number;
  d?: number;
  pre?: string;
  suf?: string;
}) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / 1000, 1);
      setV(to * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <>
      {pre}
      {v.toFixed(d)}
      {suf}
    </>
  );
}

/* ───────────── laptop screen: the hotel analysis ───────────── */
function HotelScreen({ t }: { t: Record<string, string> }) {
  const peak = Math.max(...WEEK);
  return (
    <div
      className="h-full"
      style={{
        padding: q(12),
        display: "flex",
        flexDirection: "column",
        gap: q(8),
      }}
    >
      <header className="flex items-center justify-between">
        <div>
          <div style={{ fontSize: q(13), fontWeight: 700, lineHeight: 1.1 }}>
            {t.hotelScreenTitle || "Hotel overview"}
          </div>
          <div style={{ fontSize: q(6.6), color: dim(0.45) }}>
            {t.hotelScreenSub || "This week · All rooms"}
          </div>
        </div>
        <span
          className="flex items-center"
          style={{ gap: q(4), fontSize: q(6), fontWeight: 700, color: GREEN }}
        >
          <i
            style={{
              width: q(5),
              height: q(5),
              borderRadius: 9999,
              background: GREEN,
              animation: "hs-blink 1.4s infinite",
            }}
          />
          LIVE
        </span>
      </header>

      <div className="flex" style={{ gap: q(8) }}>
        {KPIS.map((k, i) => (
          <div
            key={k.label}
            className="min-w-0 flex-1"
            style={{ ...card, padding: q(8), ...anim("hs-up", i * 0.1) }}
          >
            <div style={{ fontSize: q(6.4), color: dim(0.5) }}>{k.label}</div>
            <div className="flex items-baseline" style={{ gap: q(5) }}>
              <b style={{ fontSize: q(15), lineHeight: 1.2 }}>
                <Count to={k.to} d={k.d} pre={k.pre} suf={k.suf} />
              </b>
              <span style={{ fontSize: q(6), fontWeight: 700, color: GREEN }}>
                {k.delta}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex min-h-0 flex-1" style={{ gap: q(8) }}>
        <div
          className="flex min-w-0 flex-[1.5] flex-col"
          style={{ ...card, ...anim("hs-up", 0.35) }}
        >
          <b style={{ fontSize: q(7.4), color: dim(0.85), marginBottom: q(5) }}>
            {t.hotelOccupancy || "Occupancy · 7 days"}
          </b>
          <div
            className="flex min-h-0 flex-1 items-end"
            style={{ gap: q(6), borderBottom: `1px solid ${dim(0.1)}` }}
          >
            {WEEK.map((v, i) => (
              <div key={i} className="relative h-full flex-1">
                <span
                  className="absolute inset-x-0 bottom-0"
                  style={{
                    height: `${v}%`,
                    borderRadius: `${q(2.5)} ${q(2.5)} 0 0`,
                    background:
                      v === peak
                        ? "linear-gradient(180deg,#F4D77A,#B8891A)"
                        : "rgba(224,185,58,.35)",
                    transformOrigin: "bottom",
                    ...anim("hs-y", 0.6 + i * 0.07, 0.7),
                  }}
                />
                {v === peak && (
                  <span
                    className="absolute inset-x-0 text-center"
                    style={{
                      bottom: `calc(${v}% + ${q(2)})`,
                      fontSize: q(5.6),
                      fontFamily: mono,
                      color: GOLD,
                      ...anim("hs-fade", 1.3),
                    }}
                  >
                    {v}%
                  </span>
                )}
              </div>
            ))}
          </div>
          <div className="flex" style={{ gap: q(6), marginTop: q(2) }}>
            {DAYS.map((d, i) => (
              <span
                key={i}
                className="flex-1 text-center"
                style={{ fontSize: q(5.6), color: dim(0.4) }}
              >
                {d}
              </span>
            ))}
          </div>
        </div>

        <div
          className="min-w-0 flex-1"
          style={{ ...card, ...anim("hs-up", 0.45) }}
        >
          <b style={{ fontSize: q(7.4), color: dim(0.85) }}>
            {t.hotelRooms || "Rooms filled"}
          </b>
          <div style={{ marginTop: q(6) }}>
            {ROOMS.map((r, i) => (
              <div key={r.n} style={{ marginBottom: q(6) }}>
                <div
                  className="flex justify-between"
                  style={{ fontSize: q(6.2) }}
                >
                  <span>{r.n}</span>
                  <span style={{ fontFamily: mono, color: dim(0.6) }}>
                    {r.v}%
                  </span>
                </div>
                <div
                  className="overflow-hidden"
                  style={{
                    height: q(4),
                    borderRadius: 9999,
                    background: dim(0.08),
                    marginTop: q(2),
                  }}
                >
                  <div
                    style={{
                      width: `${r.v}%`,
                      height: "100%",
                      borderRadius: 9999,
                      background: `linear-gradient(90deg, ${GOLD}, #B8891A)`,
                      transformOrigin: "left",
                      ...anim("hs-x", 0.9 + i * 0.12, 0.8),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* new booking toast */}
      <div
        className="absolute flex items-center"
        style={{
          right: q(12),
          top: q(36),
          gap: q(6),
          padding: `${q(5)} ${q(8)}`,
          borderRadius: q(6),
          background: "#161B2B",
          border: "1px solid rgba(224,185,58,.5)",
          boxShadow: "0 8px 24px rgba(0,0,0,.5)",
          fontSize: q(6.4),
          animation: "hs-toast 3.6s ease-in-out 3.2s both",
        }}
      >
        <BedDouble style={{ width: q(9), height: q(9), color: GOLD }} />
        <span>
          <b>{t.hotelNewBooking || "New booking"}</b>
          <span
            className="block"
            style={{ color: dim(0.55), fontSize: q(5.6) }}
          >
            Room 204 · 2 nights
          </span>
        </span>
      </div>
    </div>
  );
}

/* ───────────── laptop ───────────── */
function Laptop({ children }: { children: React.ReactNode }) {
  return (
    <div
      dir="ltr"
      className="relative w-full"
      style={{ containerType: "inline-size" }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 640 340" className="block h-auto w-full" fill="none">
        <defs>
          <linearGradient id="l-lid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#4B505E" />
            <stop offset=".5" stopColor="#252831" />
            <stop offset="1" stopColor="#14161C" />
          </linearGradient>
          <linearGradient id="l-base" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#E4E7EE" />
            <stop offset="1" stopColor="#8A91A0" />
          </linearGradient>
        </defs>
        <rect
          x="70"
          y="10"
          width="500"
          height="292"
          rx="14"
          fill="url(#l-lid)"
          stroke="#fff"
          strokeOpacity=".18"
        />
        <rect x="78" y="18" width="484" height="276" rx="8" fill="#05060A" />
        <circle cx="320" cy="14" r="1.6" fill="#161922" />
        <path
          d="M30 302H610L632 322Q634 330 624 330H16Q6 330 8 322Z"
          fill="url(#l-base)"
        />
        <rect x="268" y="302" width="104" height="7" rx="3.5" fill="#B9BFCC" />
      </svg>
      <div
        className="absolute overflow-hidden"
        style={{
          left: q(82),
          top: q(22),
          width: q(476),
          height: q(268),
          borderRadius: q(5),
          background: "#0F1320",
          color: "#F4F1EA",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {children}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(118deg, rgba(255,255,255,.07), transparent 34%)",
          }}
        />
      </div>
    </div>
  );
}

/* ───────────── desert scene: the laptop sits far away on a dune ───────────── */
function DesertScene({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative aspect-[5/4] w-full overflow-hidden rounded-3xl border border-white/40 shadow-2xl shadow-black/15">
      {/* sky, sun, far mesas, distant dune */}
      <svg
        viewBox="0 0 800 640"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="s-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8EC5E8" />
            <stop offset=".55" stopColor="#F7E3C0" />
            <stop offset="1" stopColor="#F2C98A" />
          </linearGradient>
          <radialGradient id="s-sun">
            <stop offset="0" stopColor="#FFF6D6" />
            <stop offset=".45" stopColor="#FFD66B" />
            <stop offset="1" stopColor="#FFD66B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="s-haze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FFF3D6" stopOpacity="0" />
            <stop offset=".5" stopColor="#FFF3D6" stopOpacity=".55" />
            <stop offset="1" stopColor="#FFF3D6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="800" height="640" fill="url(#s-sky)" />
        <circle cx="610" cy="150" r="95" fill="url(#s-sun)" />
        <path
          d="M0 400V370H70L90 340H190L210 370H300L322 400Z"
          fill="#D9A877"
          opacity=".55"
        />
        <path
          d="M520 400L545 372H610L628 345H720L742 375H800V400Z"
          fill="#D9A877"
          opacity=".5"
        />
        <rect y="340" width="800" height="90" fill="url(#s-haze)" />
        <path
          d="M0 425C150 395 300 400 450 425S700 450 800 415V640H0Z"
          fill="#E8B56E"
        />
      </svg>

      {/* the laptop: small and far off, fallen over and angled away from the viewer */}
      <div
        className="absolute left-1/2 w-[50%] -translate-x-1/2"
        style={{ bottom: "27%", perspective: 900 }}
      >
        <span className="absolute -bottom-2 left-[-14%] h-4 w-[112%] -skew-x-[35deg] rounded-full bg-[#5A3A14]/40 blur-md" />
        <div
          style={{
            transform: "rotateY(-34deg) rotateX(7deg) rotateZ(-8deg)",
            transformOrigin: "50% 100%",
            transformStyle: "preserve-3d",
            filter: "saturate(.9) brightness(.95)",
          }}
        >
          {children}
        </div>
      </div>

      {/* dust drifting across the dunes */}
      {[34, 52, 66].map((top, i) => (
        <span
          key={i}
          className="hs-dust pointer-events-none absolute left-0 h-6 w-40 rounded-full bg-[#FFF3D6]/40 blur-xl"
          style={{ top: `${top}%`, animationDelay: `${i * 4}s` }}
        />
      ))}

      {/* foreground dunes + cactus overlap the base for depth */}
      <svg
        viewBox="0 0 800 640"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        <path
          d="M0 525C170 485 320 450 450 460S710 505 800 490V640H0Z"
          fill="#D99A52"
        />
        <path
          d="M170 482C230 462 300 466 345 480C300 490 230 494 170 482Z"
          fill="#E8B56E"
        />
        <path
          d="M520 472C570 456 640 462 690 482C640 492 560 490 520 472Z"
          fill="#E8B56E"
        />
        <path d="M0 590C250 550 550 562 800 580V640H0Z" fill="#C5833C" />
        <g fill="#3F7A45" transform="translate(70 470)">
          <rect x="24" y="0" width="12" height="110" rx="6" />
          <path d="M24 60H14a6 6 0 0 1-6-6V38a6 6 0 0 1 12 0v10h4z" />
          <path d="M36 80h10a6 6 0 0 0 6-6V52a6 6 0 0 0-12 0v16h-4z" />
        </g>
      </svg>
    </div>
  );
}

/* ───────────── section ───────────── */
const FEATURES: { Icon: LucideIcon; key: string; d: string }[] = [
  { Icon: BedDouble, key: "hotelFeatRooms", d: "Room occupancy" },
  { Icon: TrendingUp, key: "hotelFeatRevenue", d: "Revenue trends" },
  { Icon: CalendarCheck, key: "hotelFeatBookings", d: "Live bookings" },
];

export default function HotelShowcase({
  isRTL,
  ctaHref,
}: {
  isRTL?: boolean;
  ctaHref?: string;
}) {
  const t: Record<string, string> = useTranslation() as any;
  const { ref, inView, cycle } = useCycle();
  const reveal = (delay = 0) => ({
    opacity: inView ? 1 : 0,
    transform: inView ? "none" : "translateY(26px)",
    transition: `all .7s ease-out ${delay}ms`,
  });

  return (
    <section
      ref={ref}
      dir={isRTL ? "rtl" : "ltr"}
      className="hs relative overflow-hidden py-12 md:py-20"
      style={{ background: "linear-gradient(180deg,#FBF3E4,#F3E2C2)" }}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 lg:grid-cols-[1.3fr_0.7fr] lg:gap-12">
        <div style={reveal()}>
          <DesertScene>
            <Laptop>
              <div key={cycle} className="h-full">
                <HotelScreen t={t} />
              </div>
            </Laptop>
          </DesertScene>
        </div>

        <div style={reveal(150)}>
          <div className="rounded-2xl border border-white/60 bg-white/60 p-6 shadow-2xl shadow-black/5 backdrop-blur-xl">
            <h2 className="font-serif text-2xl leading-tight text-[#1a1a2e] sm:text-3xl">
              {t.hotelTitle || "See your hotel at a glance"}
            </h2>
            <p className="mt-3 max-w-[50ch] text-base leading-relaxed text-[#3d3d5c]">
              {t.hotelSubtitle ||
                "Occupancy, bookings and revenue in one clear view, wherever you are."}
            </p>
            <ul className="mt-5 space-y-2.5">
              {FEATURES.map(({ Icon, key, d }) => (
                <li
                  key={key}
                  className="flex items-center gap-3 text-sm font-medium text-[#2a2a44]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#C9A227]/20 text-[#8A6E1A]">
                    <Icon size={16} />
                  </span>
                  {t[key] || d}
                </li>
              ))}
            </ul>
            {ctaHref && (
              <a
                href={ctaHref}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B1220] px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-amber-200"
              >
                {t.showcaseCta || "Start now"}
                <ArrowRight size={16} className="rtl:rotate-180" />
              </a>
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes hs-up {
          from {
            opacity: 0;
            transform: translateY(1.2cqw) scale(0.97);
          }
        }
        @keyframes hs-fade {
          from {
            opacity: 0;
          }
        }
        @keyframes hs-y {
          from {
            transform: scaleY(0);
          }
        }
        @keyframes hs-x {
          from {
            transform: scaleX(0);
          }
        }
        @keyframes hs-blink {
          50% {
            opacity: 0.25;
          }
        }
        @keyframes hs-toast {
          0% {
            opacity: 0;
            transform: translateX(3cqw);
          }
          10%,
          80% {
            opacity: 1;
            transform: none;
          }
          100% {
            opacity: 0;
            transform: translateX(3cqw);
          }
        }
        @keyframes hs-dust {
          from {
            transform: translateX(-30%);
            opacity: 0;
          }
          20%,
          80% {
            opacity: 1;
          }
          to {
            transform: translateX(600%);
            opacity: 0;
          }
        }
        .hs-dust {
          animation: hs-dust 14s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hs * {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}
