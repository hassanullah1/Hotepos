// app/tutorials/page.js
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import { fraunces as displayFont } from "@/app/fonts/fraunces";
import {
  Sparkles,
  Play,
  Clock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  X,
} from "lucide-react";

const tutorialsText = {
  en: {
    badge: "Tutorials",
    titleA: "Learn how to use",
    titleHighlight: "Melmah",
    subtitle:
      "Short videos that walk you through every part of the system — start with the first one.",
    loading: "Loading…",
    watchLabel: "Play video",
    empty: "No tutorials yet. Check back soon.",
    error: "Couldn't load tutorials. Please try again.",
    ctaTitle: "Still have questions?",
    ctaSubtitle: "Our team is one message away.",
    ctaButton: "Contact us",
    ctaSecondary: "View pricing",
  },
  ps: {
    badge: "درسونه",
    titleA: "زده کړئ چې څنګه",
    titleHighlight: "ستیوو",
    subtitle:
      "لنډ ویډیوګانې چې تاسو د سیستم هره برخه درښیي — د لومړنۍ سره پیل وکړئ.",
    loading: "بارول…",
    watchLabel: "ویډیو چلول",
    empty: "تر اوسه کوم درس نشته. وروسته بیا وګورئ.",
    error: "د درسونه بارول نشول. بیا هڅه وکړئ.",
    ctaTitle: "لا هم پوښتنې لرئ؟",
    ctaSubtitle: "زموږ ټیم یو پیغام لرې دی.",
    ctaButton: "اړیکه ونیسئ",
    ctaSecondary: "بیې وګورئ",
  },
  prs: {
    badge: "آموزش‌ها",
    titleA: "بیاموزید که چگونه از",
    titleHighlight: "ستیوو",
    subtitle:
      "ویدیوهای کوتاه که شما را با هر بخش سیستم آشنا می‌کنند — از اولین شروع کنید.",
    loading: "در حال بارگذاری…",
    watchLabel: "پخش ویدیو",
    empty: "هنوز آموزشی موجود نیست. بعداً دوباره مراجعه کنید.",
    error: "بارگذاری آموزش‌ها ممکن نشد. لطفاً دوباره تلاش کنید.",
    ctaTitle: "هنوز سوال دارید؟",
    ctaSubtitle: "تیم ما فقط یک پیام فاصله دارد.",
    ctaButton: "تماس با ما",
    ctaSecondary: "مشاهده قیمت‌ها",
  },
};

/* ------------------------------------------------------------------ */
/* Modal — only mounted while a video is open, so body scroll is       */
/* locked ONLY during playback (fixes the "page won't scroll" bug).    */
/* ------------------------------------------------------------------ */
function VideoModal({ tutorial, onClose }) {
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="tutorials-root fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[var(--t-line)] bg-[var(--t-card)] shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video"
          className="absolute end-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80 hover:text-[var(--t-btn1)]"
        >
          <X size={18} />
        </button>

        <div className="relative aspect-video w-full bg-black">
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube.com/embed/${tutorial.youtube_id}?autoplay=1&rel=0&modestbranding=1`}
            title={tutorial.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <div className="p-5 sm:p-6">
          {tutorial.category && (
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--t-acc)]"
              style={{ fontFamily: "var(--font-geist-mono)" }}
            >
              {tutorial.category}
            </span>
          )}
          <h3
            className="mt-1.5 text-lg font-medium leading-snug text-[var(--t-head)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {tutorial.title}
          </h3>
          {tutorial.description && (
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--t-text)]">
              {tutorial.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* One compact row in the list                                         */
/* ------------------------------------------------------------------ */
function TutorialRow({ tutorial, watchLabel, onPlay }) {
  return (
    <button
      type="button"
      onClick={() => onPlay(tutorial)}
      aria-label={watchLabel}
      className="group flex w-full items-center gap-4 rounded-xl border border-[var(--t-line)] bg-[var(--t-card)] p-3 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--t-accline)] hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--t-accline)] sm:gap-5 sm:p-4"
    >
      <div className="relative aspect-video w-24 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--t-inset)] sm:w-36">
        <img
          src={`https://img.youtube.com/vi/${tutorial.youtube_id}/mqdefault.jpg`}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors duration-200 group-hover:bg-black/15">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--t-btn1)] to-[var(--t-btn2)] text-[#1D1707] shadow-md transition-transform duration-300 group-hover:scale-110 sm:h-9 sm:w-9">
            <Play size={14} className="ms-0.5 fill-[#1D1707]" />
          </span>
        </span>
        {tutorial.duration && (
          <span
            className="absolute bottom-1 end-1 inline-flex items-center gap-0.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur sm:hidden"
            style={{ fontFamily: "var(--font-geist-mono)" }}
          >
            {tutorial.duration}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {tutorial.category && (
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--t-acc)]"
            style={{ fontFamily: "var(--font-geist-mono)" }}
          >
            {tutorial.category}
          </span>
        )}
        <h3
          className="mt-0.5 truncate text-sm font-medium text-[var(--t-head)] sm:text-base"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {tutorial.title}
        </h3>
        {tutorial.description && (
          <p className="mt-0.5 line-clamp-1 text-xs text-[var(--t-text)] sm:text-sm">
            {tutorial.description}
          </p>
        )}
      </div>

      {tutorial.duration && (
        <span
          className="hidden flex-shrink-0 items-center gap-1 text-xs text-[var(--t-mute)] sm:inline-flex"
          style={{ fontFamily: "var(--font-geist-mono)" }}
        >
          <Clock size={12} className="text-[var(--t-acc)]" />
          {tutorial.duration}
        </span>
      )}

      <span className="hidden flex-shrink-0 text-[var(--t-mute)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--t-acc)] rtl:group-hover:-translate-x-0.5 sm:inline-flex">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="rtl:rotate-180"
        >
          <path
            d="m9 18 6-6-6-6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function TutorialsPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const [tutorials, setTutorials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [activeVideo, setActiveVideo] = useState(null);

  const lang = tutorialsText[language] ? language : "en";
  const t = tutorialsText[lang];
  const isRTL = lang === "ps" || lang === "prs";
  const ArrowIcon = isRTL ? ArrowLeft : ArrowRight;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", isRTL ? "rtl" : "ltr");
  }, [lang, mounted, isRTL]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setFetchError("");
      try {
        const res = await fetch(`/api/public/tutorials?lang=${lang}`, {
          cache: "no-store",
        });
        if (!res.ok) throw new Error("Request failed");
        const data = await res.json();
        if (!cancelled) setTutorials(data.tutorials || []);
      } catch {
        if (!cancelled) setFetchError(t.error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  if (!mounted) {
    return <LoadingScreen text={tutorialsText.en.loading} fullScreen />;
  }

  return (
    <div
      className={`${displayFont.variable} tutorials-root relative min-h-screen overflow-x-hidden bg-[var(--t-bg)] text-[var(--t-head)]`}
    >
      {/* Soft gradient mesh background (adapts to light / dark) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] overflow-hidden"
      >
        <div
          className="blob-a absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: "var(--t-blob1)" }}
        />
        <div
          className="blob-b absolute top-10 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
          style={{ background: "var(--t-blob2)" }}
        />
        <div
          className="blob-c absolute top-52 left-1/3 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "var(--t-blob3)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--t-bg)]" />
      </div>

      <div className="relative mx-auto max-w-3xl px-6 py-20 sm:py-24">
        <div className="text-center">
          <h1
            className="mt-1 text-4xl font-medium tracking-tight text-[var(--t-head)] sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.titleA}{" "}
            <span
              className={
                "text-[var(--t-acc)] " + (isRTL ? "not-italic" : "italic")
              }
            >
              {t.titleHighlight}
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[var(--t-text)] sm:text-base">
            {t.subtitle}
          </p>
        </div>

        <div className="mt-12">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="flex animate-pulse items-center gap-4 rounded-xl border border-[var(--t-line)] bg-[var(--t-card)] p-3 sm:p-4"
                >
                  <div className="aspect-video w-24 flex-shrink-0 rounded-lg bg-[var(--t-chip)] sm:w-36" />
                  <div className="flex-1 space-y-2">
                    <div className="h-2.5 w-16 rounded bg-[var(--t-chip)]" />
                    <div className="h-4 w-3/4 rounded bg-[var(--t-chip)]" />
                    <div className="h-3 w-1/2 rounded bg-[var(--t-chip)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : fetchError ? (
            <div className="rounded-2xl border border-[#E5484D]/50 bg-[#E5484D]/10 px-5 py-4 text-center text-sm text-[var(--t-err)]">
              <AlertCircle size={18} className="mx-auto mb-2" />
              {fetchError}
            </div>
          ) : tutorials.length === 0 ? (
            <div className="rounded-2xl border border-[var(--t-line)] bg-[var(--t-card)] px-5 py-16 text-center text-sm text-[var(--t-faint)]">
              {t.empty}
            </div>
          ) : (
            <div className="space-y-2">
              {tutorials.map((tutorial) => (
                <TutorialRow
                  key={tutorial.id}
                  tutorial={tutorial}
                  watchLabel={t.watchLabel}
                  onPlay={setActiveVideo}
                />
              ))}
            </div>
          )}
        </div>

        <div className="mt-16 rounded-2xl border border-[var(--t-line)] bg-[var(--t-card)] p-8 text-center backdrop-blur-sm sm:p-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[var(--t-acc)]">
            <Sparkles size={12} />
            {t.ctaTitle}
          </span>
          <p className="mx-auto mt-3 max-w-md text-sm text-[var(--t-text)] sm:text-base">
            {t.ctaSubtitle}
          </p>

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/contact"
              className="group inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[var(--t-btn1)] to-[var(--t-btn2)] px-6 py-3 text-sm font-semibold text-[#1D1707] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.98]"
            >
              {t.ctaButton}
              <ArrowIcon
                size={15}
                className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
              />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--t-line2)] px-6 py-3 text-sm font-semibold text-[var(--t-head)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--t-acc)] hover:text-[var(--t-acc)]"
            >
              {t.ctaSecondary}
            </Link>
          </div>
        </div>
      </div>

      {/* Modal is only rendered when a video is open — so its scroll-lock
          effect never runs on page load, which was what froze the page. */}
      {activeVideo && (
        <VideoModal
          tutorial={activeVideo}
          onClose={() => setActiveVideo(null)}
        />
      )}

      <style jsx global>{`
        /* ---------- Light theme (default) ---------- */
        .tutorials-root {
          --t-bg: #f8fafc;
          --t-card: #ffffff;
          --t-inset: #f1f5f9;
          --t-chip: #e2e8f0;
          --t-line: #e2e8f0;
          --t-line2: #cbd5e1;
          --t-head: #0f172a;
          --t-text: #475569;
          --t-faint: #64748b;
          --t-mute: #64748b;
          --t-acc: #b45309;
          --t-btn1: #fbbf24;
          --t-btn2: #f59e0b;
          --t-accline: rgba(217, 119, 6, 0.45);
          --t-err: #b91c1c;
          --t-blob1: rgba(245, 158, 11, 0.2);
          --t-blob2: rgba(124, 77, 219, 0.12);
          --t-blob3: rgba(251, 191, 36, 0.14);
        }

        /* ---------- Dark theme ---------- */
        .dark .tutorials-root {
          --t-bg: #15121c;
          --t-card: #1e1b26;
          --t-inset: #15121c;
          --t-chip: #332c3e;
          --t-line: #2e2938;
          --t-line2: #332c3e;
          --t-head: #f0eae2;
          --t-text: #b7b2c4;
          --t-faint: #9691a6;
          --t-mute: #6e687a;
          --t-acc: #c9a227;
          --t-btn1: #e0b93a;
          --t-btn2: #a9821e;
          --t-accline: rgba(201, 162, 39, 0.45);
          --t-err: #ff9b9e;
          --t-blob1: rgba(201, 162, 39, 0.1);
          --t-blob2: rgba(139, 92, 246, 0.1);
          --t-blob3: rgba(224, 185, 58, 0.08);
        }

        @keyframes drift-a {
          0%,
          100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(30px, 40px);
          }
        }
        @keyframes drift-b {
          0%,
          100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(-40px, 30px);
          }
        }
        @keyframes drift-c {
          0%,
          100% {
            transform: translate(0, 0);
          }
          50% {
            transform: translate(40px, -30px);
          }
        }
        .tutorials-root .blob-a {
          animation: drift-a 11s ease-in-out infinite;
        }
        .tutorials-root .blob-b {
          animation: drift-b 13s ease-in-out infinite;
        }
        .tutorials-root .blob-c {
          animation: drift-c 15s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .tutorials-root .blob-a,
          .tutorials-root .blob-b,
          .tutorials-root .blob-c {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
