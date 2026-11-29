// app/about/page.js
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import { fraunces as displayFont } from "@/app/fonts/fraunces";
import { Sparkles, Check, Code2, ArrowRight, ArrowLeft } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* ------------------------------------------------------------------ */
const aboutText = {
  en: {
    badge: "About Melmah",
    titleA: "Built for the people who",
    titleHighlight: "keep the tables full",
    subtitle:
      "Melmah is a restaurant management system made for Afghan restaurants — orders, kitchen, tables and bills in one simple place.",
    loading: "Loading…",
    mock: {
      title: "Live orders",
      table: "Table",
      preparing: "Preparing",
      ready: "Ready",
      served: "Served",
      sales: "Today's sales",
    },
    chips: [
      "Orders",
      "Tables",
      "Kitchen display",
      "Bills",
      "Daily sales",
      "Staff",
      "Menu",
      "Pashto",
      "Dari",
      "English",
    ],
    stats: ["Restaurants", "Orders handled", "Languages", "Support"],
    statSuffix: ["+", "+", "", ""],
    statStatic: [null, null, null, "24/7"],
    valuesLabel: "What we believe",
    values: [
      {
        title: "Simple by design",
        body: "Your staff can learn every screen in minutes, not weeks.",
      },
      {
        title: "Built for here",
        body: "Made for the way restaurants really run across Afghanistan.",
      },
      {
        title: "Fast in the rush",
        body: "Taking an order stays quick when every table is full.",
      },
      {
        title: "Always supported",
        body: "Real people ready to help whenever you need them.",
      },
    ],
    storyLabel: "Our story",
    storyText:
      "We started Melmah after watching restaurants lose hours to paper slips, shouted orders and apps that were never built for them. One system, one place for everything — that is the idea.",
    flowLabel: "How a table flows",
    flow: [
      {
        title: "Take the order",
        body: "The waiter adds items from a phone or tablet right at the table.",
      },
      {
        title: "Kitchen sees it",
        body: "The order shows up in the kitchen straight away, with no running back and forth.",
      },
      {
        title: "Serve the table",
        body: "Mark the dish as served, so nobody has to ask where table 5 is.",
      },
      {
        title: "Close the bill",
        body: "Print or share the bill and see the day's sales at a glance.",
      },
    ],
    teamLabel: "The team",
    teamTitle: "Engineers who care about your restaurant",
    teamSub:
      "A small group of senior software engineers at Rahbarsoft, building Melmah every day.",
    roles: [
      "Founder & CTO",
      "Lead backend engineer",
      "Lead frontend engineer",
      "Mobile engineer",
      "Product designer",
      "DevOps engineer",
      "QA engineer",
      "Security & data engineer",
    ],
    poweredLabel: "Built by",
    poweredText:
      "Melmah is designed, built and supported by Rahbarsoft, a software company based in Afghanistan.",
    ctaTitle: "Ready to see it in action?",
    ctaButton: "View pricing",
    ctaSecondary: "Sign in",
  },
  ps: {
    badge: "د میلمه په اړه",
    titleA: "د هغو خلکو لپاره جوړ شوی چې",
    titleHighlight: "میزونه ډک ساتي",
    subtitle:
      "میلمه د رستورانتونو د مدیریت سیستم دی چې د افغان رستورانتونو لپاره جوړ شوی — سفارشونه، پخلنځی، میزونه او بلونه په یو ساده ځای کې.",
    loading: "بارول…",
    mock: {
      title: "ژوندي سفارشونه",
      table: "میز",
      preparing: "چمتو کیږي",
      ready: "چمتو",
      served: "وسپارل شو",
      sales: "د نن پلور",
    },
    chips: [
      "سفارشونه",
      "میزونه",
      "پخلنځی",
      "بلونه",
      "ورځنی پلور",
      "کارکوونکي",
      "مینو",
      "پښتو",
      "دري",
      "انګلیسي",
    ],
    stats: ["رستورانتونه", "سمبال شوي سفارشونه", "ژبې", "ملاتړ"],
    statSuffix: ["+", "+", "", ""],
    statStatic: [null, null, null, "۲۴/۷"],
    valuesLabel: "موږ په څه باور لرو",
    values: [
      {
        title: "په ډیزاین ساده",
        body: "ستاسو کارکوونکي هره پرده په دقیقو کې زده کولی شي، نه په اونیو.",
      },
      {
        title: "دلته لپاره جوړ شوی",
        body: "د هغه ډول جوړ شوی چې رستورانتونه په افغانستان کې واقعی کار کوي.",
      },
      {
        title: "په ګڼه ګوڼه کې ګړندی",
        body: "کله چې ټول میزونه ډک وي، سفارش اخیستل بیا هم چټک پاتې کیږي.",
      },
      {
        title: "تل ملاتړ شوي",
        body: "ریښتیني خلک، هر کله چې مرستې ته اړتیا ولرئ چمتو دي.",
      },
    ],
    storyLabel: "زموږ کیسه",
    storyText:
      "موږ میلمه هغه وخت پیل کړ کله چې ولیدل رستورانتونه خپل ساعتونه د کاغذي ټکټونو، چیغو سفارشونو او هغو اپلیکیشنونو سره له لاسه ورکوي چې د دوی لپاره نه و جوړ شوي. یو سیستم، د هر څه لپاره یو ځای — دا مفکوره ده.",
    flowLabel: "یو میز څنګه پرمخ ځي",
    flow: [
      {
        title: "سفارش واخلئ",
        body: "ویټر په میز کې له موبایل یا ټابلیټ څخه توکي زیاتوي.",
      },
      {
        title: "پخلنځی یې ویني",
        body: "سفارش سمدلاسه پخلنځي ته رسیږي، د ګرځیدو اړتیا نشته.",
      },
      {
        title: "میز ته وسپارئ",
        body: "خواړه د وسپارل شویو په توګه په نښه کړئ، چې هیڅوک ونه پوښتي پنځم میز چېرته دی.",
      },
      {
        title: "بل وتړئ",
        body: "بل چاپ یا شریک کړئ او د ورځې پلور په یو کتنه وګورئ.",
      },
    ],
    teamLabel: "ټیم",
    teamTitle: "انجنیران چې ستاسو رستورانت ته پاملرنه کوي",
    teamSub:
      "د رهبرسافټ د لوړ پوړو سافټویر انجنیرانو یوه کوچنۍ ډله چې هره ورځ میلمه جوړوي.",
    roles: [
      "بنسټګر او CTO",
      "د بیک‌اند مشر انجنیر",
      "د فرنټ‌اند مشر انجنیر",
      "د موبایل انجنیر",
      "د محصول ډیزاینر",
      "د DevOps انجنیر",
      "د QA انجنیر",
      "د امنیت او ډیټا انجنیر",
    ],
    poweredLabel: "جوړونکی",
    poweredText:
      "میلمه د رهبرسافټ لخوا ډیزاین، جوړ او ملاتړ کیږي، چې په افغانستان کې د سافټویر شرکت دی.",
    ctaTitle: "چمتو یاست چې په عمل کې یې وګورئ؟",
    ctaButton: "بیې وګورئ",
    ctaSecondary: "ننوتل",
  },
  prs: {
    badge: "درباره میلمه",
    titleA: "ساخته‌شده برای کسانی که",
    titleHighlight: "میزها را پر نگه می‌دارند",
    subtitle:
      "میلمه یک سیستم مدیریت رستورانت است که برای رستورانت‌های افغانستان ساخته شده — سفارش‌ها، آشپزخانه، میزها و بل‌ها در یک جای ساده.",
    loading: "در حال بارگذاری…",
    mock: {
      title: "سفارش‌های زنده",
      table: "میز",
      preparing: "در حال آماده‌سازی",
      ready: "آماده",
      served: "سرو شد",
      sales: "فروش امروز",
    },
    chips: [
      "سفارش‌ها",
      "میزها",
      "آشپزخانه",
      "بل‌ها",
      "فروش روزانه",
      "کارمندان",
      "منو",
      "پشتو",
      "دری",
      "انگلیسی",
    ],
    stats: ["رستورانت", "سفارش پردازش‌شده", "زبان", "پشتیبانی"],
    statSuffix: ["+", "+", "", ""],
    statStatic: [null, null, null, "۲۴/۷"],
    valuesLabel: "به چه باور داریم",
    values: [
      {
        title: "ساده به‌طور طراحی",
        body: "کارمندان شما هر صفحه را در چند دقیقه یاد می‌گیرند، نه چند هفته.",
      },
      {
        title: "ساخته‌شده برای اینجا",
        body: "برای همان روشی ساخته شده که رستورانت‌ها در افغانستان واقعاً کار می‌کنند.",
      },
      {
        title: "سریع در شلوغی",
        body: "وقتی همه میزها پر است، گرفتن سفارش باز هم سریع می‌ماند.",
      },
      {
        title: "همیشه پشتیبانی می‌شود",
        body: "افراد واقعی، هر زمان که کمک بخواهید آماده‌اند.",
      },
    ],
    storyLabel: "داستان ما",
    storyText:
      "ما میلمه را زمانی شروع کردیم که دیدیم رستورانت‌ها ساعت‌های خود را با رسیدهای کاغذی، سفارش‌های فریادی و اپلیکیشن‌هایی که برای آن‌ها ساخته نشده بود از دست می‌دهند. یک سیستم، یک جا برای همه چیز — این ایده است.",
    flowLabel: "یک میز چگونه پیش می‌رود",
    flow: [
      {
        title: "سفارش بگیرید",
        body: "گارسون از موبایل یا تبلت سر میز اقلام را اضافه می‌کند.",
      },
      {
        title: "آشپزخانه می‌بیند",
        body: "سفارش فوراً در آشپزخانه ظاهر می‌شود، بدون رفت‌وآمد.",
      },
      {
        title: "به میز برسانید",
        body: "غذا را سرو شده علامت بزنید تا کسی نپرسد میز پنج کجاست.",
      },
      {
        title: "بل را ببندید",
        body: "بل را چاپ یا ارسال کنید و فروش روز را یک‌جا ببینید.",
      },
    ],
    teamLabel: "تیم",
    teamTitle: "مهندسانی که به رستورانت شما اهمیت می‌دهند",
    teamSub:
      "گروه کوچکی از مهندسان ارشد نرم‌افزار در رهبرسافت که هر روز میلمه را می‌سازند.",
    roles: [
      "بنیان‌گذار و CTO",
      "مهندس ارشد بک‌اند",
      "مهندس ارشد فرانت‌اند",
      "مهندس موبایل",
      "طراح محصول",
      "مهندس DevOps",
      "مهندس QA",
      "مهندس امنیت و دیتا",
    ],
    poweredLabel: "ساخته‌شده توسط",
    poweredText:
      "میلمه توسط رهبرسافت طراحی، ساخته و پشتیبانی می‌شود، شرکتی نرم‌افزاری در افغانستان.",
    ctaTitle: "آماده‌اید آن را در عمل ببینید؟",
    ctaButton: "مشاهده قیمت‌ها",
    ctaSecondary: "ورود",
  },
};

/* TODO: replace with your real team. `role` is an index into t.roles. */
const team = [
  { name: "Ahmad Zia Rahimi", role: 0 },
  { name: "Sayed Hamid Hashimi", role: 1 },
  { name: "Mohammad Nabi Karimi", role: 3 },
  { name: "Abdul Wali Stanikzai", role: 5 },
  { name: "Hasibullah Safi", role: 7 },
];

/* TODO: replace with real numbers */
const statValues = [16, 8000, 3, 0];

const initials = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

/* ------------------------------------------------------------------ */
/* Scroll helpers                                                      */
/* ------------------------------------------------------------------ */
function useInView(threshold = 0.18) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, seen];
}

// Standard scroll reveal: fade in and rise a little, once, with an optional stagger.
function Reveal({ children, delay = 0, className = "" }) {
  const [ref, seen] = useInView();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: seen ? 1 : 0,
        transform: seen ? "none" : "translateY(24px)",
        filter: seen ? "none" : "blur(6px)",
        transition: `opacity 700ms ease-out ${delay}ms, transform 700ms cubic-bezier(.22,1,.36,1) ${delay}ms, filter 700ms ease-out ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// Card with a soft gold spotlight that follows the cursor.
function GlowCard({ children, className = "" }) {
  const ref = useRef(null);
  const onMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={`group relative overflow-hidden rounded-2xl border border-[#2E2938] bg-[#1E1B26] transition-colors duration-300 hover:border-[#C9A227]/40 ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(320px circle at var(--mx,50%) var(--my,50%), rgba(201,162,39,.16), transparent 60%)",
        }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}

// Infinite scrolling strip of feature chips.
function Marquee({ items }) {
  const row = (hidden) => (
    <ul aria-hidden={hidden} className="flex shrink-0 items-center gap-3 pe-3">
      {items.map((it, i) => (
        <li
          key={i}
          className="whitespace-nowrap rounded-full border border-[#2E2938] bg-[#1E1B26] px-4 py-2 text-sm text-[#B7B2C4]"
        >
          {it}
        </li>
      ))}
    </ul>
  );
  const mask =
    "linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)";
  return (
    <div
      className="marquee overflow-hidden"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      <div
        className="marquee-track flex w-max"
        style={{ animation: "marquee 30s linear infinite" }}
      >
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

// Product mock-up: live orders that change status, a sales chart that grows,
// tilts toward the cursor and drifts with scroll.
function OrdersMock({ m, locale }) {
  const wrapRef = useRef(null);
  const [tick, setTick] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [scrollY, setScrollY] = useState(0);
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    const t0 = setTimeout(() => setGrown(true), 400);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const id = reduced ? null : setInterval(() => setTick((v) => v + 1), 2200);
    const onScroll = () => setScrollY(Math.min(window.scrollY, 700));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t0);
      if (id) clearInterval(id);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const onMove = (e) => {
    const r = wrapRef.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    setTilt({ x: py * -6, y: px * 8 });
  };

  const statuses = [
    { label: m.preparing, color: "#E0B93A" },
    { label: m.ready, color: "#4ADE80" },
    { label: m.served, color: "#9691A6" },
  ];
  const rows = [
    { n: 4, items: 3 },
    { n: 7, items: 5 },
    { n: 2, items: 2 },
    { n: 9, items: 4 },
  ];
  const bars = [38, 55, 42, 70, 62, 85, 74];
  const fmt = (v) => v.toLocaleString(locale);

  return (
    <div
      ref={wrapRef}
      onMouseMove={onMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="relative mx-auto w-full max-w-md"
      style={{ perspective: "1200px" }}
    >
      <div
        className="rounded-2xl border border-[#3A3347] bg-[#1E1B26] p-5 shadow-2xl shadow-black/40"
        style={{
          transform: `translateY(${-scrollY * 0.05}px) rotateX(${tilt.x + 3}deg) rotateY(${tilt.y - 6}deg)`,
          transition: "transform 200ms ease-out",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ADE80] opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#4ADE80]" />
          </span>
          <span className="text-sm font-medium">{m.title}</span>
        </div>

        <ul className="mt-4 space-y-2">
          {rows.map((r, i) => {
            const st = statuses[(tick + i) % 3];
            return (
              <li
                key={i}
                className="flex items-center justify-between rounded-lg bg-[#15121C] px-3 py-2.5"
              >
                <span className="flex items-center gap-2 text-sm">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#2A2535] text-xs text-[#B7B2C4]">
                    {fmt(r.items)}
                  </span>
                  {m.table} {fmt(r.n)}
                </span>
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors duration-500"
                  style={{ color: st.color, background: `${st.color}22` }}
                >
                  {st.label}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-xs text-[#9691A6]">{m.sales}</p>
            <p
              className="text-xl font-medium text-[#F0EAE2]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {fmt(48200)} ؋
            </p>
          </div>
          <div className="flex h-16 w-40 items-end gap-1.5" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-sm bg-gradient-to-t from-[#A9821E] to-[#E0B93A]"
                style={{
                  height: grown ? `${h}%` : "4%",
                  transition: `height 900ms cubic-bezier(.22,1,.36,1) ${i * 80}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <div
        className="float-chip absolute -bottom-5 -start-3 flex items-center gap-2 rounded-xl border border-[#3A3347] bg-[#241F2E] px-3 py-2 text-xs shadow-xl shadow-black/40 sm:-start-8"
        style={{ animation: "float 5s ease-in-out infinite" }}
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#4ADE80] text-[#0E2A18]">
          <Check size={12} />
        </span>
        {m.table} {fmt(7)} · {m.ready}
      </div>
    </div>
  );
}

// Draws its strokes (like a pen) once it scrolls into view.
function DrawSvg({
  paths,
  viewBox = "0 0 64 64",
  className = "",
  delay = 0,
  duration = 1100,
  stroke = 2,
  play,
}) {
  const [ref, inView] = useInView(0.3);
  const seen = play === undefined ? inView : play;
  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          pathLength="1"
          style={{
            strokeDasharray: 1,
            strokeDashoffset: seen ? 0 : 1,
            opacity: seen ? 1 : 0,
            transition: `stroke-dashoffset ${duration}ms ease-in-out ${delay + i * 220}ms, opacity 60ms ${delay + i * 220}ms`,
          }}
        />
      ))}
    </svg>
  );
}

// One small line drawing per step: order pad, pot, cloche, receipt.
const stepDrawings = [
  [
    "M16 8 H48 A4 4 0 0 1 52 12 V52 A4 4 0 0 1 48 56 H16 A4 4 0 0 1 12 52 V12 A4 4 0 0 1 16 8 Z",
    "M22 20 H42",
    "M22 30 H42",
    "M22 40 H32",
    "M36 44 l4 4 l8 -10",
  ],
  [
    "M14 30 H50 V46 A6 6 0 0 1 44 52 H20 A6 6 0 0 1 14 46 Z",
    "M10 30 H54",
    "M14 38 H7 M50 38 H57",
    "M24 22 q-4 -5 0 -10",
    "M32 22 q-4 -5 0 -10",
    "M40 22 q-4 -5 0 -10",
  ],
  [
    "M6 52 H58",
    "M8 44 H56",
    "M12 44 A20 20 0 0 1 52 44",
    "M29 20 a3 3 0 1 1 6 0 a3 3 0 1 1 -6 0",
    "M18 38 A15 15 0 0 1 24 31",
  ],
  [
    "M16 8 H48 V56 L43 52 L37.5 56 L32 52 L26.5 56 L21 52 L16 56 Z",
    "M24 20 H40",
    "M24 28 H40",
    "M24 36 H33",
    "M35 44 H40",
  ],
];

// Drawings for "what we believe": one-tap check, map pin, bolt, chat bubble.
const valueDrawings = [
  ["M8 32 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0", "M20 33 l8 8 l16 -18"],
  [
    "M32 56 C32 56 14 38 14 26 A18 18 0 0 1 50 26 C50 38 32 56 32 56 Z",
    "M26 26 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0",
  ],
  ["M36 6 L14 36 H30 L26 58 L50 26 H34 Z"],
  ["M10 14 H54 V42 H30 L18 54 V42 H10 Z", "M23 26 Q32 35 41 26"],
];

// Scroll-driven stepper: one card stays pinned and shows ONE item at a time.
// As you scroll, the current item slides up and fades out, the next one rises
// in, and the counter rolls like an odometer.
const STICKY_TOP = 96; // px, space kept above the pinned card
const STEP_VH = 0.5; // scroll distance per item, in viewport heights

function Odometer({ value, total, fmt }) {
  return (
    <div
      className="flex items-baseline gap-2 text-4xl font-medium text-[#C9A227] sm:text-5xl"
      style={{ fontFamily: "var(--font-display)" }}
      aria-hidden="true"
    >
      <div className="overflow-hidden" style={{ height: "1.4em" }}>
        <div
          style={{
            transform: `translateY(${-value * 1.4}em)`,
            transition: "transform 700ms cubic-bezier(.22,1,.36,1)",
          }}
        >
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} style={{ height: "1.4em", lineHeight: "1.4em" }}>
              {fmt(i + 1)}
            </div>
          ))}
        </div>
      </div>
      <span className="text-lg text-[#9691A6] sm:text-xl">/ {fmt(total)}</span>
    </div>
  );
}

function Stepper({ items, drawings, numLocale }) {
  const wrapRef = useRef(null);
  const [active, setActive] = useState(0);
  const n = items.length;
  const fmt = (v) => v.toLocaleString(numLocale);

  useEffect(() => {
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const passed = STICKY_TOP - el.getBoundingClientRect().top;
      const i = Math.floor(passed / (window.innerHeight * STEP_VH));
      setActive(Math.max(0, Math.min(n - 1, i)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [n]);

  const jumpTo = (i) => {
    const el = wrapRef.current;
    if (!el) return;
    const top =
      window.scrollY +
      el.getBoundingClientRect().top -
      STICKY_TOP +
      i * window.innerHeight * STEP_VH +
      2;
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div
      ref={wrapRef}
      className="relative mt-8"
      style={{ height: `calc(${n * STEP_VH * 100}vh + 24rem)` }}
    >
      <div className="sticky" style={{ top: STICKY_TOP }}>
        <div className="rounded-3xl border border-[#2E2938] bg-[#1E1B26] p-6 shadow-xl shadow-black/30 sm:p-10">
          <div className="flex items-center justify-between">
            <Odometer value={active} total={n} fmt={fmt} />
            <div className="flex items-center gap-1.5">
              {items.map((it, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={it.title}
                  onClick={() => jumpTo(i)}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    i === active
                      ? "w-8 bg-[#C9A227]"
                      : i < active
                        ? "w-3 bg-[#C9A227]/60"
                        : "w-3 bg-[#332C3E]"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="mt-8 grid" aria-live="polite">
            {items.map((it, i) => {
              const st = i < active ? -1 : i > active ? 1 : 0;
              return (
                <div
                  key={i}
                  aria-hidden={st !== 0}
                  className="pointer-events-none"
                  style={{
                    gridArea: "1 / 1",
                    opacity: st === 0 ? 1 : 0,
                    transform: st === 0 ? "none" : `translateY(${st * 40}px)`,
                    transition:
                      "opacity 500ms ease, transform 700ms cubic-bezier(.22,1,.36,1)",
                  }}
                >
                  <DrawSvg
                    paths={drawings[i]}
                    className="h-20 w-20 text-[#C9A227] sm:h-24 sm:w-24"
                    play={st === 0}
                    delay={200}
                  />
                  <h3
                    className="mt-6 text-2xl font-medium sm:text-3xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {it.title}
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-[#B7B2C4] sm:text-base">
                    {it.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// Text that lights up word by word as you scroll past it.
function ScrollWords({ text, className = "", style }) {
  const ref = useRef(null);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setP(1);
      return;
    }
    const onScroll = () => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const v = (vh * 0.8 - r.top) / (r.height + vh * 0.3);
      setP(Math.max(0, Math.min(1, v)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  const words = text.split(" ");
  const lit = p * words.length;
  return (
    <div ref={ref} className="relative ps-6 sm:ps-8">
      <span
        aria-hidden="true"
        className="absolute start-0 top-0 h-full w-0.5 bg-[#2E2938]"
      />
      <span
        aria-hidden="true"
        className="absolute start-0 top-0 w-0.5 bg-gradient-to-b from-[#E0B93A] to-[#A9821E]"
        style={{ height: `${p * 100}%` }}
      />
      <p className={className} style={style}>
        {words.map((w, i) => (
          <span
            key={i}
            style={{ opacity: 0.18 + 0.82 * Math.max(0, Math.min(1, lit - i)) }}
          >
            {w}{" "}
          </span>
        ))}
      </p>
    </div>
  );
}

function CountUp({ to, suffix = "", staticText, locale }) {
  const [ref, seen] = useInView(0.4);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!seen || staticText) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let raf;
    const start = performance.now();
    const dur = 1600;
    const tick = (now) => {
      const p = Math.min((now - start) / dur, 1);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to, staticText]);

  return (
    <span ref={ref}>
      {staticText || n.toLocaleString(locale)}
      {!staticText && suffix}
    </span>
  );
}

function ScrollProgress({ isRTL }) {
  const barRef = useRef(null);
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const p = max > 0 ? h.scrollTop / max : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-0.5 bg-gradient-to-r from-[#E0B93A] to-[#A9821E]"
      style={{
        transform: "scaleX(0)",
        transformOrigin: isRTL ? "right" : "left",
      }}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function AboutPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const lang = aboutText[language] ? language : "en";
  const t = aboutText[lang];
  const isRTL = lang === "ps" || lang === "prs";
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;
  const numLocale = lang === "en" ? "en-US" : "fa-AF";

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", isRTL ? "rtl" : "ltr");
  }, [lang, mounted, isRTL]);

  if (!mounted) {
    return <LoadingScreen text={aboutText.en.loading} fullScreen />;
  }

  return (
    <div
      className={`${displayFont.variable} relative min-h-screen overflow-x-clip bg-[#15121C] text-[#F0EAE2]`}
    >
      <ScrollProgress isRTL={isRTL} />
      <style>{`
        @keyframes mesh-a{0%,100%{transform:translate(0,0)}50%{transform:translate(70px,50px)}}
        @keyframes mesh-b{0%,100%{transform:translate(0,0)}50%{transform:translate(-60px,60px)}}
        @keyframes mesh-c{0%,100%{transform:translate(0,0)}50%{transform:translate(50px,-40px)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes shine{to{background-position:-200% 0}}
        @keyframes spin-border{to{transform:rotate(360deg)}}
        @keyframes marquee{to{transform:translateX(-50%)}}
        .mesh-a{animation:mesh-a 14s ease-in-out infinite}
        .mesh-b{animation:mesh-b 17s ease-in-out infinite}
        .mesh-c{animation:mesh-c 19s ease-in-out infinite}
        .shine-text{background:linear-gradient(100deg,#C9A227 20%,#F6E3A1 45%,#C9A227 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 6s linear infinite}
        .marquee:hover .marquee-track{animation-play-state:paused}
        @media (prefers-reduced-motion: reduce){.mesh-a,.mesh-b,.mesh-c,.shine-text,.float-chip,.spin-border,.marquee-track{animation:none!important}}
      `}</style>

      {/* Table-grid texture */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.04]"
        viewBox="0 0 300 300"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {Array.from({ length: 12 }).map((_, row) =>
          Array.from({ length: 12 }).map((_, col) => (
            <rect
              key={`${row}-${col}`}
              x={10 + col * 36}
              y={10 + row * 36}
              width="18"
              height="18"
              rx="4"
              fill="none"
              stroke="#F0EAE2"
              strokeWidth="1"
            />
          )),
        )}
      </svg>

      {/* Gradient mesh + skewed colour band behind the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] overflow-hidden"
      >
        <div className="absolute -top-40 -inset-x-[10%] h-[28rem] -skew-y-6 bg-gradient-to-r from-[#C9A227]/10 via-[#7C4DDB]/10 to-transparent" />
        <div className="mesh-a absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#C9A227]/20 blur-3xl" />
        <div className="mesh-b absolute top-10 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#7C4DDB]/20 blur-3xl" />
        <div className="mesh-c absolute top-48 left-1/3 h-72 w-72 rounded-full bg-[#E0B93A]/10 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#15121C]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 py-20 sm:py-28">
        {/* ---------------- Hero ---------------- */}
        <section className="grid items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/40 bg-[#C9A227]/10 px-3 py-1 text-xs font-semibold text-[#C9A227]">
                <Sparkles size={12} />
                {t.badge}
              </span>
            </Reveal>

            <Reveal delay={120}>
              <h1
                className="mt-5 text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl md:text-6xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t.titleA}{" "}
                <span className={"shine-text " + (isRTL ? "" : "italic")}>
                  {t.titleHighlight}
                </span>
              </h1>
            </Reveal>

            <Reveal delay={240}>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#B7B2C4]">
                {t.subtitle}
              </p>
            </Reveal>

            <Reveal delay={360}>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/pricing"
                  className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#C9A227] to-[#A9821E] px-6 py-3 text-sm font-semibold text-[#1D1707] shadow-md shadow-[#C9A227]/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#C9A227]/30"
                >
                  {t.ctaButton}
                  <ArrowIcon
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  />
                </Link>
                <Link
                  href="/hotel/login"
                  className="inline-flex items-center rounded-lg border border-[#332C3E] px-6 py-3 text-sm font-semibold text-[#F0EAE2] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A227] hover:text-[#C9A227]"
                >
                  {t.ctaSecondary}
                </Link>
              </div>
            </Reveal>
          </div>

          <Reveal delay={200}>
            <OrdersMock m={t.mock} locale={numLocale} />
          </Reveal>
        </section>

        {/* ---------------- Marquee ---------------- */}
        <Reveal className="mt-24">
          <Marquee items={t.chips} />
        </Reveal>

        {/* ---------------- Stats ---------------- */}
        <section className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          {t.stats.map((label, i) => (
            <Reveal key={i} delay={i * 100}>
              <GlowCard className="px-4 py-7 text-center">
                <div
                  className="shine-text text-3xl font-medium sm:text-4xl"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  <CountUp
                    to={statValues[i]}
                    suffix={t.statSuffix[i]}
                    staticText={t.statStatic[i]}
                    locale={numLocale}
                  />
                </div>
                <div className="mt-1 text-xs text-[#B7B2C4]">{label}</div>
              </GlowCard>
            </Reveal>
          ))}
        </section>

        {/* ---------------- Values ---------------- */}
        <section className="mt-24">
          <Reveal>
            <h2
              className="text-2xl font-medium sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.valuesLabel}
            </h2>
          </Reveal>
          <Stepper
            items={t.values}
            drawings={valueDrawings}
            numLocale={numLocale}
          />
        </section>

        {/* ---------------- Story ---------------- */}
        <section className="mt-24">
          <Reveal>
            <p className="text-sm font-semibold text-[#C9A227]">
              {t.storyLabel}
            </p>
          </Reveal>
          <div className="mt-5">
            <ScrollWords
              text={t.storyText}
              className="max-w-2xl text-2xl leading-relaxed text-[#F0EAE2] sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            />
          </div>
        </section>

        {/* ---------------- Table flow ---------------- */}
        <section className="mt-24">
          <Reveal>
            <h2
              className="text-2xl font-medium sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.flowLabel}
            </h2>
          </Reveal>
          <Stepper
            items={t.flow}
            drawings={stepDrawings}
            numLocale={numLocale}
          />
        </section>

        {/* ---------------- Team ---------------- */}
        <section className="mt-24">
          <Reveal>
            <p className="text-sm font-semibold text-[#C9A227]">
              {t.teamLabel}
            </p>
            <h2
              className="mt-2 max-w-xl text-2xl font-medium sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.teamTitle}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#B7B2C4]">
              {t.teamSub}
            </p>
          </Reveal>

          <div className="mt-10 flex flex-wrap justify-center gap-4 sm:gap-5">
            {team.map((m, i) => (
              <Reveal
                key={m.name}
                delay={i * 80}
                className="w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.85rem)] md:w-[calc(20%-1rem)]"
              >
                <GlowCard className="h-full p-5 text-center transition-transform duration-300 hover:-translate-y-1.5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#E0B93A] to-[#A9821E] text-lg font-semibold text-[#1D1707] ring-4 ring-[#C9A227]/10 transition-transform duration-300 group-hover:scale-110">
                    {initials(m.name)}
                  </div>
                  <h3
                    className="mt-4 text-sm font-medium sm:text-base"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {m.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#B7B2C4]">
                    {t.roles[m.role]}
                  </p>
                </GlowCard>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------------- Rahbarsoft ---------------- */}
        <Reveal className="mt-24">
          <section className="flex flex-col items-center gap-4 rounded-2xl border border-[#C9A227]/30 bg-gradient-to-br from-[#C9A227]/10 to-transparent p-8 text-center sm:flex-row sm:text-start">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E0B93A] to-[#A9821E] text-[#1D1707]">
              <Code2 size={26} />
            </div>
            <div>
              <p className="text-sm text-[#C9A227]">{t.poweredLabel}</p>
              <p
                className="text-xl font-medium"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Rahbarsoft
              </p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#B7B2C4]">
                {t.poweredText}
              </p>
            </div>
          </section>
        </Reveal>

        {/* ---------------- CTA ---------------- */}
        <section className="mt-24">
          <Reveal>
            <div className="relative overflow-hidden rounded-3xl p-px">
              <div
                aria-hidden="true"
                className="absolute inset-0 flex items-center justify-center"
              >
                <div
                  className="spin-border h-[250%] w-[250%] shrink-0"
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0 55%, #C9A227 78%, #7C4DDB 90%, transparent 100%)",
                    animation: "spin-border 6s linear infinite",
                  }}
                />
              </div>
              <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-[#17141F] px-6 py-14 text-center sm:px-12">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-[#C9A227]/15 blur-3xl"
                />
                <h2
                  className="relative text-2xl font-medium sm:text-4xl"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {t.ctaTitle}
                </h2>
                <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Link
                    href="/pricing"
                    className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#C9A227] to-[#A9821E] px-6 py-3 text-sm font-semibold text-[#1D1707] shadow-md shadow-[#C9A227]/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#C9A227]/30"
                  >
                    {t.ctaButton}
                    <ArrowIcon
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                    />
                  </Link>
                  <Link
                    href="/hotel/login"
                    className="inline-flex items-center rounded-lg border border-[#332C3E] px-6 py-3 text-sm font-semibold text-[#F0EAE2] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9A227] hover:text-[#C9A227]"
                  >
                    {t.ctaSecondary}
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </div>
  );
}
