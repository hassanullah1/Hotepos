// app/about/page.js
"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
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

const itemIds = (key) => Array.from({ length: 4 }, (_, i) => `${key}-${i}`);
const SECTION_IDS = [
  "hero",
  "strip",
  "values",
  ...itemIds("values"),
  "story",
  "flow",
  ...itemIds("flow"),
  "team",
  "powered",
  "cta",
];

const prefersReduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* Focus + typing                                                      */
/* ------------------------------------------------------------------ */
// on     = this section is the one in the middle of the screen
// passed = this section is above the focused one (already scrolled past)
const SecCtx = createContext({ on: true, passed: false });

// The section in focus grows a little and is fully visible;
// the other sections fade back (but stay readable).
function Sec({ id, focus, grow = true, className = "", children }) {
  const on = focus === id;
  const passed = SECTION_IDS.indexOf(id) < SECTION_IDS.indexOf(focus);
  return (
    <SecCtx.Provider value={{ on, passed }}>
      <section
        id={`sec-${id}`}
        className={`sec ${className}`}
        style={{
          opacity: on ? 1 : 0.35,
          transform: grow ? (on ? "scale(1.04)" : "scale(.96)") : "none",
          transition:
            "opacity 500ms ease-out, transform 600ms cubic-bezier(.22,1,.36,1)",
        }}
      >
        {children}
      </section>
    </SecCtx.Provider>
  );
}

// Types its text letter by letter when its section comes into focus.
// Text that was already typed stays on screen, and text in sections the
// reader has scrolled past is shown in full, so nothing stays blank.
// The full text is always laid out (just hidden), so nothing jumps.
function Typer({ text, delay = 0, when = true, keep = true }) {
  const { on, passed } = useContext(SecCtx);
  const play = on && when;
  const chars = Array.from(text);
  const total = chars.length;
  const [pos, setPos] = useState(0);
  const [caret, setCaret] = useState(false);
  const done = useRef(false);

  // new text (e.g. language change) -> allow typing again
  useEffect(() => {
    done.current = false;
  }, [text]);

  useEffect(() => {
    if (prefersReduced()) {
      setPos(total);
      return;
    }
    let timer;
    if (!play) {
      // scrolled past, or already typed once -> show it in full
      if (passed || (keep && done.current)) {
        done.current = true;
        setPos(total);
        setCaret(false);
        return;
      }
      timer = setTimeout(() => {
        setPos(0);
        setCaret(false);
      }, 700);
      return () => clearTimeout(timer);
    }
    // focus came back to text that is already typed -> don't retype
    if (keep && done.current) {
      setPos(total);
      setCaret(false);
      return;
    }
    let k = 0;
    setPos(0);
    setCaret(true);
    const tick = () => {
      if (k >= total) {
        done.current = true;
        timer = setTimeout(() => setCaret(false), 900);
        return;
      }
      const next = Math.min(total, k + 2 + Math.floor(Math.random() * 3));
      const chunk = chars.slice(k, next);
      k = next;
      setPos(k);
      let d = 8 + Math.random() * 8;
      if (chunk.some((c) => ".!?:؟۔".includes(c))) d += 45;
      else if (chunk.some((c) => ",;،؛".includes(c))) d += 22;
      timer = setTimeout(tick, d);
    };
    timer = setTimeout(tick, 200 + delay);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, passed, text, delay]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{chars.slice(0, pos).join("")}</span>
      {caret && pos > 0 && <span className="caret" aria-hidden="true" />}
      <span aria-hidden="true" style={{ opacity: 0 }}>
        {chars.slice(pos).join("")}
      </span>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */
function useInView(threshold = 0.18) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || prefersReduced()) {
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
      className={`group relative overflow-hidden rounded-2xl border border-[var(--a-line)] bg-[var(--a-card)] transition-colors duration-300 hover:border-[var(--a-acc)] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(320px circle at var(--mx,50%) var(--my,50%), var(--a-glow), transparent 60%)",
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
          className="whitespace-nowrap rounded-full border border-[var(--a-line)] bg-[var(--a-card)] px-4 py-2 text-sm text-[var(--a-text)]"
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
    const id = prefersReduced()
      ? null
      : setInterval(() => setTick((v) => v + 1), 2200);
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
    { label: m.preparing, color: "var(--a-warn)" },
    { label: m.ready, color: "var(--a-ok)" },
    { label: m.served, color: "var(--a-faint)" },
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
        className="rounded-2xl border border-[var(--a-line2)] bg-[var(--a-card)] p-5 shadow-[0_30px_60px_-30px_var(--a-shadow)]"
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
          <span className="text-sm font-medium text-[var(--a-head)]">
            {m.title}
          </span>
        </div>

        <ul className="mt-4 space-y-2">
          {rows.map((r, i) => {
            const st = statuses[(tick + i) % 3];
            return (
              <li
                key={i}
                className="flex items-center justify-between rounded-lg bg-[var(--a-inset)] px-3 py-2.5"
              >
                <span className="flex items-center gap-2 text-sm text-[var(--a-head)]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--a-chip)] text-xs text-[var(--a-text)]">
                    {fmt(r.items)}
                  </span>
                  {m.table} {fmt(r.n)}
                </span>
                <span
                  className="rounded-full px-2.5 py-1 text-xs font-medium transition-colors duration-500"
                  style={{
                    color: st.color,
                    background: `color-mix(in srgb, ${st.color} 16%, transparent)`,
                  }}
                >
                  {st.label}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-xs text-[var(--a-faint)]">{m.sales}</p>
            <p
              className="text-xl font-medium text-[var(--a-head)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {fmt(48200)} ؋
            </p>
          </div>
          <div className="flex h-16 w-40 items-end gap-1.5" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-sm bg-gradient-to-t from-[var(--a-acc3)] to-[var(--a-acc2)]"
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
        className="float-chip absolute -bottom-5 -start-3 flex items-center gap-2 rounded-xl border border-[var(--a-line2)] bg-[var(--a-card)] px-3 py-2 text-xs text-[var(--a-head)] shadow-[0_16px_32px_-16px_var(--a-shadow)] sm:-start-8"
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

// A plain numbered item: number, title, text. No card.
function ItemBlock({ n, item, numLocale }) {
  return (
    <div className="w-full">
      <h3
        className="flex items-center gap-4 text-3xl font-medium leading-tight text-[var(--a-head)]"
        style={{ fontFamily: "var(--font-display)" }}
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--a-accline)] bg-[var(--a-accsoft)] text-base font-semibold text-[var(--a-acc)]">
          {n.toLocaleString(numLocale)}
        </span>
        <span>
          <Typer text={item.title} />
        </span>
      </h3>
      <p className="mt-3 max-w-xl text-lg leading-9 text-[var(--a-text)]">
        <Typer text={item.body} delay={200} />
      </p>
    </div>
  );
}

function CountUp({ to, suffix = "", staticText, locale }) {
  const [ref, seen] = useInView(0.4);
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!seen || staticText) return;
    if (prefersReduced()) {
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function AboutPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [focus, setFocus] = useState("hero");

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

  // The section closest to the middle of the screen is the one in focus.
  useEffect(() => {
    if (!mounted) return;
    const onScroll = () => {
      const mid = window.innerHeight / 2;
      let best = "hero";
      let bestDist = Infinity;
      SECTION_IDS.forEach((id) => {
        const el = document.getElementById(`sec-${id}`);
        if (!el) return;
        const r = el.getBoundingClientRect();
        const contains = r.top <= mid && r.bottom >= mid;
        const center = (r.top + r.bottom) / 2;
        const dist = contains
          ? Math.abs(center - mid) / 10000 // tie-break: closest center wins
          : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (dist < bestDist) {
          bestDist = dist;
          best = id;
        }
      });
      setFocus(best);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [mounted]);

  if (!mounted) {
    return <LoadingScreen text={aboutText.en.loading} fullScreen />;
  }

  const btnPrimary =
    "group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[var(--a-btn1)] to-[var(--a-btn2)] px-6 py-3 text-sm font-semibold text-[#1D1707] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg";
  const btnGhost =
    "inline-flex items-center rounded-lg border border-[var(--a-line2)] px-6 py-3 text-sm font-semibold text-[var(--a-head)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--a-acc)] hover:text-[var(--a-acc)]";

  return (
    <div
      className={`${displayFont.variable} about-root relative min-h-screen overflow-x-clip bg-[var(--a-bg)] text-[var(--a-text)]`}
    >
      <style>{`
        .about-root{
          --a-bg:#ffffff; --a-head:#0f172a; --a-text:#475569; --a-faint:#64748b;
          --a-card:#ffffff; --a-card2:#fffbeb; --a-inset:#f1f5f9; --a-chip:#e2e8f0;
          --a-line:#e2e8f0; --a-line2:#cbd5e1;
          --a-acc:#b45309; --a-acc2:#d97706; --a-acc3:#b45309;
          --a-btn1:#fbbf24; --a-btn2:#f59e0b;
          --a-accsoft:rgba(217,119,6,.08); --a-accline:rgba(217,119,6,.35);
          --a-warn:#b45309; --a-ok:#15803d; --a-glow:rgba(217,119,6,.14);
          --a-shadow:rgba(15,23,42,.28);
          --a-shine1:#b45309; --a-shine2:#f59e0b;
        }
        .dark .about-root{
          --a-bg:#15121C; --a-head:#F0EAE2; --a-text:#B7B2C4; --a-faint:#9691A6;
          --a-card:#1E1B26; --a-card2:#17141F; --a-inset:#15121C; --a-chip:#2A2535;
          --a-line:#2E2938; --a-line2:#3A3347;
          --a-acc:#C9A227; --a-acc2:#E0B93A; --a-acc3:#A9821E;
          --a-btn1:#C9A227; --a-btn2:#A9821E;
          --a-accsoft:rgba(201,162,39,.10); --a-accline:rgba(201,162,39,.40);
          --a-warn:#E0B93A; --a-ok:#4ADE80; --a-glow:rgba(201,162,39,.16);
          --a-shadow:rgba(0,0,0,.6);
          --a-shine1:#C9A227; --a-shine2:#F6E3A1;
        }
        @keyframes mesh-a{0%,100%{transform:translate(0,0)}50%{transform:translate(70px,50px)}}
        @keyframes mesh-b{0%,100%{transform:translate(0,0)}50%{transform:translate(-60px,60px)}}
        @keyframes mesh-c{0%,100%{transform:translate(0,0)}50%{transform:translate(50px,-40px)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}
        @keyframes shine{to{background-position:-200% 0}}
        @keyframes spin-border{to{transform:rotate(360deg)}}
        @keyframes marquee{to{transform:translateX(-50%)}}
        @keyframes p-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
        .mesh-a{animation:mesh-a 14s ease-in-out infinite}
        .mesh-b{animation:mesh-b 17s ease-in-out infinite}
        .mesh-c{animation:mesh-c 19s ease-in-out infinite}
        .shine-text{background:linear-gradient(100deg,var(--a-shine1) 20%,var(--a-shine2) 45%,var(--a-shine1) 70%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 6s linear infinite}
        .marquee:hover .marquee-track{animation-play-state:paused}
        .caret{position:relative;display:inline-block;width:0;height:1em}
        .caret::after{content:"";position:absolute;inset-inline-start:1px;top:-.1em;width:2px;height:1.2em;border-radius:1px;background:var(--a-acc);animation:p-blink 1s steps(1) infinite}
        @media (prefers-reduced-motion: reduce){
          .mesh-a,.mesh-b,.mesh-c,.shine-text,.float-chip,.spin-border,.marquee-track,.caret::after{animation:none!important}
          .sec{opacity:1!important;transform:none!important;transition:none!important}
        }
      `}</style>

      {/* Soft gradient mesh behind the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[42rem] overflow-hidden"
      >
        <div className="mesh-a absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#C9A227]/20 blur-3xl" />
        <div className="mesh-b absolute top-10 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#7C4DDB]/15 blur-3xl" />
        <div className="mesh-c absolute top-48 left-1/3 h-72 w-72 rounded-full bg-[#E0B93A]/10 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--a-bg)]" />
      </div>

      <div className="relative mx-auto max-w-5xl space-y-16 px-6 py-20 sm:py-28">
        {/* ---------------- Hero ---------------- */}
        <Sec id="hero" focus={focus}>
          <div className="grid items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--a-accline)] bg-[var(--a-accsoft)] px-3 py-1 text-xs font-semibold text-[var(--a-acc)]">
                <Sparkles size={12} />
                {t.badge}
              </span>

              <h1
                className="mt-5 text-4xl font-medium leading-[1.1] tracking-tight text-[var(--a-head)] sm:text-5xl md:text-6xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                <Typer text={t.titleA} />{" "}
                <span className={"shine-text " + (isRTL ? "" : "italic")}>
                  <Typer
                    text={t.titleHighlight}
                    delay={Math.ceil(t.titleA.length / 3) * 12}
                  />
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-base leading-relaxed text-[var(--a-text)]">
                <Typer
                  text={t.subtitle}
                  delay={
                    Math.ceil((t.titleA.length + t.titleHighlight.length) / 3) *
                    12
                  }
                />
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/pricing" className={btnPrimary}>
                  {t.ctaButton}
                  <ArrowIcon
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  />
                </Link>
                <Link href="/hotel/login" className={btnGhost}>
                  {t.ctaSecondary}
                </Link>
              </div>
            </div>

            <OrdersMock m={t.mock} locale={numLocale} />
          </div>
        </Sec>

        {/* ---------------- Marquee + stats ---------------- */}
        <Sec id="strip" focus={focus}>
          <Marquee items={t.chips} />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {t.stats.map((label, i) => (
              <GlowCard key={i} className="px-4 py-7 text-center">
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
                <div className="mt-1 text-xs text-[var(--a-text)]">{label}</div>
              </GlowCard>
            ))}
          </div>
        </Sec>

        {/* ---------------- What we believe ---------------- */}
        <div>
          <Sec id="values" focus={focus} className="pb-8">
            <h2
              className="w-full text-2xl font-medium text-[var(--a-head)] sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <Typer text={t.valuesLabel} />
            </h2>
          </Sec>
          {t.values.map((it, i) => (
            <Sec
              key={i}
              id={`values-${i}`}
              focus={focus}
              className="flex min-h-[24vh] items-center py-3"
            >
              <ItemBlock n={i + 1} item={it} numLocale={numLocale} />
            </Sec>
          ))}
        </div>

        {/* ---------------- Story ---------------- */}
        <Sec id="story" focus={focus}>
          <p className="text-sm font-semibold text-[var(--a-acc)]">
            {t.storyLabel}
          </p>
          <div className="relative mt-5 ps-6 sm:ps-8">
            <span
              aria-hidden="true"
              className="absolute start-0 top-0 h-full w-0.5 bg-[var(--a-acc)]"
            />
            <p
              className="max-w-2xl text-2xl leading-relaxed text-[var(--a-head)] sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <Typer text={t.storyText} />
            </p>
          </div>
        </Sec>

        {/* ---------------- How a table flows ---------------- */}
        <div>
          <Sec id="flow" focus={focus} className="pb-8">
            <h2
              className="w-full text-2xl font-medium text-[var(--a-head)] sm:text-3xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              <Typer text={t.flowLabel} />
            </h2>
          </Sec>
          {t.flow.map((it, i) => (
            <Sec
              key={i}
              id={`flow-${i}`}
              focus={focus}
              className="flex min-h-[24vh] items-center py-3"
            >
              <ItemBlock n={i + 1} item={it} numLocale={numLocale} />
            </Sec>
          ))}
        </div>

        {/* ---------------- Team ---------------- */}
        <Sec id="team" focus={focus}>
          <p className="text-sm font-semibold text-[var(--a-acc)]">
            {t.teamLabel}
          </p>
          <h2
            className="mt-2 max-w-xl text-2xl font-medium text-[var(--a-head)] sm:text-3xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <Typer text={t.teamTitle} />
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[var(--a-text)]">
            <Typer text={t.teamSub} delay={300} />
          </p>

          <div className="mt-10 flex flex-wrap justify-center gap-4 sm:gap-5">
            {team.map((m) => (
              <div
                key={m.name}
                className="w-[calc(50%-0.5rem)] sm:w-[calc(33.333%-0.85rem)] md:w-[calc(20%-1rem)]"
              >
                <GlowCard className="h-full p-5 text-center transition-transform duration-300 hover:-translate-y-1.5">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[var(--a-btn1)] to-[var(--a-btn2)] text-lg font-semibold text-[#1D1707] ring-4 ring-[var(--a-accsoft)] transition-transform duration-300 group-hover:scale-110">
                    {initials(m.name)}
                  </div>
                  <h3
                    className="mt-4 text-sm font-medium text-[var(--a-head)] sm:text-base"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    <Typer text={m.name} />
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--a-text)]">
                    <Typer text={t.roles[m.role]} delay={200} />
                  </p>
                </GlowCard>
              </div>
            ))}
          </div>
        </Sec>

        {/* ---------------- Rahbarsoft ---------------- */}
        <Sec id="powered" focus={focus}>
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--a-accline)] bg-[var(--a-accsoft)] p-8 text-center sm:flex-row sm:text-start">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--a-btn1)] to-[var(--a-btn2)] text-[#1D1707]">
              <Code2 size={26} />
            </div>
            <div>
              <p className="text-sm text-[var(--a-acc)]">{t.poweredLabel}</p>
              <p
                className="text-xl font-medium text-[var(--a-head)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Rahbarsoft
              </p>
              <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--a-text)]">
                <Typer text={t.poweredText} />
              </p>
            </div>
          </div>
        </Sec>

        {/* ---------------- CTA ---------------- */}
        <Sec id="cta" focus={focus}>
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
            <div className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-[var(--a-card2)] px-6 py-14 text-center sm:px-12">
              <h2
                className="relative text-2xl font-medium text-[var(--a-head)] sm:text-4xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                <Typer text={t.ctaTitle} />
              </h2>
              <div className="relative mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/pricing" className={btnPrimary}>
                  {t.ctaButton}
                  <ArrowIcon
                    size={15}
                    className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  />
                </Link>
                <Link href="/hotel/login" className={btnGhost}>
                  {t.ctaSecondary}
                </Link>
              </div>
            </div>
          </div>
        </Sec>
      </div>
    </div>
  );
}
