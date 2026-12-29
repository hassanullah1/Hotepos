"use client";

import {
  CupSoda,
  IceCreamCone,
  UtensilsCrossed,
  Cake,
  Cookie,
  Milk,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";

const COPY = {
  en: {
    title: "One easy system for your food business",
    subtitle: "Take orders, get paid and see your sales.",
    shops: [
      ["Juice & ice cream", "Sell drinks and scoops fast"],
      ["Restaurant", "Take orders and print bills"],
      ["Cake & cookies", "Sell sweets with ease"],
      ["Dairy shop", "Sell milk, yogurt and cheese"],
    ],
    register: "Register your business",
    login: "Login as Admin",
  },
  ps: {
    title: "ستاسو د خوراکي کاروبار لپاره یو اسانه سیستم",
    subtitle: "فرمایش واخلئ، پیسې ترلاسه کړئ او خپل خرڅلاو وګورئ.",
    shops: [
      ["جوس او آیسکریم", "مشروبات او آیسکریم ژر خرڅ کړئ"],
      ["رستورانت", "فرمایش واخلئ او بل چاپ کړئ"],
      ["کیک او کلچې", "خواږه په اسانۍ خرڅ کړئ"],
      ["د لبنیاتو دوکان", "شیدې، مستې او پنیر خرڅ کړئ"],
    ],
    register: "خپل کاروبار ثبت کړئ",
    login: "د اډمین په توګه ننوتل",
  },
  prs: {
    title: "یک سیستم آسان برای کاروبار مواد غذایی شما",
    subtitle: "فرمایش بگیرید، پول دریافت کنید و فروش خود را ببینید.",
    shops: [
      ["جوس و آیسکریم", "نوشیدنی و آیسکریم را زود بفروشید"],
      ["رستورانت", "فرمایش بگیرید و بل چاپ کنید"],
      ["کیک و کلچه", "شیرینی را به آسانی بفروشید"],
      ["دکان لبنیات", "شیر، ماست و پنیر بفروشید"],
    ],
    register: "کاروبار خود را ثبت کنید",
    login: "ورود به حیث ادمین",
  },
};

const ICONS = [
  [CupSoda, IceCreamCone],
  [UtensilsCrossed],
  [Cake, Cookie],
  [Milk],
];

export default function Hero({
  onPrimaryCta,
  onSecondaryCta,
}: {
  onPrimaryCta?: () => void;
  onSecondaryCta?: () => void;
}) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";
  const Arrow = isRTL ? ArrowLeft : ArrowRight;
  const [typed, setTyped] = useState(0);

  // Typing animation, restarts when the language changes
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(copy.title.length);
      return;
    }
    setTyped(0);
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setTyped(n);
      if (n >= copy.title.length) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [copy.title]);

  const shops = copy.shops.map(([name, text], i) => ({
    icons: ICONS[i],
    name,
    text,
  }));

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="hero-root flex min-h-screen items-center justify-center bg-[var(--h-bg)] px-4 py-20 text-center"
    >
      <div className="w-full max-w-4xl">
        <h1
          className="hero-in text-4xl font-bold leading-tight text-[var(--h-head)] sm:text-5xl"
          style={{ fontFamily: "var(--font-display, Georgia, serif)" }}
        >
          {copy.title.slice(0, typed)}
          <span className="hero-cursor ms-1 inline-block h-[0.8em] w-[2px] bg-[var(--h-acc)] align-middle" />
        </h1>
        <p className="hero-in mx-auto mt-4 max-w-xl text-lg text-[var(--h-text)]">
          {copy.subtitle}
        </p>

        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
          {shops.map(({ icons, name, text }, i) => (
            <li
              key={i}
              className="hero-in rounded-2xl border border-[var(--h-line)] bg-[var(--h-card)] p-5"
              style={{ animationDelay: `${i * 120}ms` }}
            >
              <div
                className="hero-float flex h-12 items-center justify-center gap-1 text-[var(--h-acc)]"
                style={{ animationDelay: `${i * 300}ms` }}
              >
                {icons.map((Icon, n) => (
                  <Icon key={n} size={icons.length > 1 ? 32 : 40} aria-hidden />
                ))}
              </div>
              <h2 className="mt-3 font-bold text-[var(--h-head)]">{name}</h2>
              <p className="mt-1 text-sm text-[var(--h-text)]">{text}</p>
            </li>
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onPrimaryCta}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--h-btn)] px-6 py-3 font-semibold text-[#1D1707] transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--h-acc)]"
          >
            {copy.register}
            <Arrow size={16} aria-hidden />
          </button>
          <button
            type="button"
            onClick={onSecondaryCta}
            className="rounded-xl border border-[var(--h-line)] bg-[var(--h-card)] px-6 py-3 font-semibold text-[var(--h-head)] transition hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--h-acc)]"
          >
            {copy.login}
          </button>
        </div>
      </div>

      <style jsx global>{`
        .hero-root {
          --h-bg: #f8fafc;
          --h-card: #ffffff;
          --h-line: #e2e8f0;
          --h-head: #0f172a;
          --h-text: #475569;
          --h-acc: #b45309;
          --h-btn: #fbbf24;
        }
        .dark .hero-root {
          --h-bg: #15121c;
          --h-card: #1b1823;
          --h-line: #2e2938;
          --h-head: #f0eae2;
          --h-text: #b7b2c4;
          --h-acc: #c9a227;
          --h-btn: #e0b93a;
        }
        @keyframes hero-in {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes hero-float {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }
        @keyframes hero-blink {
          50% {
            opacity: 0;
          }
        }
        .hero-cursor {
          animation: hero-blink 0.7s step-end infinite;
        }
        .hero-in {
          animation: hero-in 0.6s ease-out both;
        }
        .hero-float {
          animation: hero-float 2.4s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-in,
          .hero-float,
          .hero-cursor {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
