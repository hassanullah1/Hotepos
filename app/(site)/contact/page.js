// app/contact/page.js
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import { fraunces as displayFont } from "@/app/fonts/fraunces";
import {
  Sparkles,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  Send,
  Clock,
  Check,
  Code2,
} from "lucide-react";

// WhatsApp number (no +, no spaces, country code included)
const WHATSAPP_NUMBER = "93776655076";

const contactText = {
  en: {
    badge: "Contact Melmah",
    titleA: "Let's talk about your",
    titleHighlight: "restaurant",
    subtitle:
      "Questions, a demo, or just curious how it works? Reach out — we usually reply within a few hours.",
    loading: "Loading…",
    methodsLabel: "Reach us directly",
    phoneLabel: "Call us",
    phoneValue: "+93 776655076",
    emailLabel: "Email us",
    emailValue: "info@melmah.app",
    whatsappLabel: "WhatsApp",
    whatsappValue: "Chat with us",
    hoursLabel: "Working hours",
    hoursValue: "Sun – Thu, 8:00 – 17:00",
    addressLabel: "Visit us",
    addressValue: "Kabul, Afghanistan",
    formLabel: "Send us a message",
    nameLabel: "Your name",
    namePlaceholder: "Ahmad Khan",
    restaurantLabel: "Restaurant name",
    restaurantPlaceholder: "Kabul Star Restaurant",
    emailFormLabel: "Your email",
    emailFormPlaceholder: "you@yourrestaurant.com",
    messageLabel: "Message",
    messagePlaceholder:
      "Tell us a bit about your restaurant and what you'd like to know.",
    sendButton: "Send via WhatsApp",
    sendHint: "This opens WhatsApp with your message ready to send.",
    requiredError: "Please fill in your name and message.",
    sentTitle: "Ready to send",
    sentBody:
      "WhatsApp opened in a new tab with your message. If it didn't, tap the button below.",
    openAgain: "Open WhatsApp again",
    sendAnother: "Send another",
    builtBy: "Built and supported by",
    backHome: "← Back to home",
  },
  ps: {
    badge: "د ملمه سره اړیکه",
    titleA: "راځئ چې ستاسو د",
    titleHighlight: "رستورانت په اړه خبرې وکړو",
    subtitle:
      "پوښتنې، ډیمو، یا یوازې غواړئ وګورئ چې څنګه کار کوي؟ اړیکه ونیسئ — موږ معمولاً په څو ساعتونو کې ځواب ورکوو.",
    loading: "بارول…",
    methodsLabel: "مستقیم اړیکه",
    phoneLabel: "زنګ ووهئ",
    phoneValue: "+93 776655076",
    emailLabel: "بریښنالیک",
    emailValue: "info@melmah.app",
    whatsappLabel: "واټساپ",
    whatsappValue: "زموږ سره خبرې وکړئ",
    hoursLabel: "کاري ساعتونه",
    hoursValue: "یکشنبه – پنجشنبه، ۸:۰۰ – ۱۷:۰۰",
    addressLabel: "موږ وګورئ",
    addressValue: "کابل، افغانستان",
    formLabel: "موږ ته پیغام ولېږئ",
    nameLabel: "ستاسو نوم",
    namePlaceholder: "احمد خان",
    restaurantLabel: "د رستورانت نوم",
    restaurantPlaceholder: "کابل ستورې رستورانت",
    emailFormLabel: "ستاسو بریښنالیک",
    emailFormPlaceholder: "you@yourrestaurant.com",
    messageLabel: "پیغام",
    messagePlaceholder:
      "د خپل رستورانت په اړه یو څه ووایاست او څه پوهیدل غواړئ.",
    sendButton: "د واټساپ له لارې ولېږئ",
    sendHint: "دا واټساپ د لیږلو لپاره چمتو پیغام سره پرانیزي.",
    requiredError: "مهرباني وکړئ نوم او پیغام ډک کړئ.",
    sentTitle: "د لیږلو لپاره چمتو",
    sentBody:
      "واټساپ په نوي ټب کې ستاسو پیغام سره پرانیستل شو. که نه، لاندې تڼۍ ووهئ.",
    openAgain: "واټساپ بیا پرانیزئ",
    sendAnother: "بل ولېږئ",
    builtBy: "جوړونکی او ملاتړی",
    backHome: "← کور ته بیرته",
  },
  prs: {
    badge: "تماس با میلمه",
    titleA: "بیایید درباره",
    titleHighlight: "رستورانت شما صحبت کنیم",
    subtitle:
      "سوال، دمو، یا فقط می‌خواهید ببینید چطور کار می‌کند؟ تماس بگیرید — معمولاً در چند ساعت پاسخ می‌دهیم.",
    loading: "در حال بارگذاری…",
    methodsLabel: "تماس مستقیم",
    phoneLabel: "تماس تلفنی",
    phoneValue: "+93 776655076",
    emailLabel: "ایمیل",
    emailValue: "info@melmah.app",
    whatsappLabel: "واتس‌اپ",
    whatsappValue: "با ما چت کنید",
    hoursLabel: "ساعات کاری",
    hoursValue: "یکشنبه – پنجشنبه، ۸:۰۰ – ۱۷:۰۰",
    addressLabel: "ما را ببینید",
    addressValue: "کابل، افغانستان",
    formLabel: "برای ما پیام بفرستید",
    nameLabel: "نام شما",
    namePlaceholder: "احمد خان",
    restaurantLabel: "نام رستورانت",
    restaurantPlaceholder: "رستورانت ستاره کابل",
    emailFormLabel: "ایمیل شما",
    emailFormPlaceholder: "you@yourrestaurant.com",
    messageLabel: "پیام",
    messagePlaceholder: "کمی از رستورانت خود بگویید و چه می‌خواهید بدانید.",
    sendButton: "ارسال از طریق واتس‌اپ",
    sendHint: "این واتس‌اپ را با پیام آماده باز می‌کند.",
    requiredError: "لطفاً نام و پیام خود را وارد کنید.",
    sentTitle: "آماده ارسال",
    sentBody:
      "واتس‌اپ در تب جدید با پیام شما باز شد. اگر باز نشد، دکمه زیر را بزنید.",
    openAgain: "واتس‌اپ را دوباره باز کنید",
    sendAnother: "ارسال پیام دیگر",
    builtBy: "ساخته‌شده و پشتیبانی‌شده توسط",
    backHome: "← بازگشت به خانه",
  },
};

/* ------------------------------------------------------------------ */
/* Scroll helpers (same as the About page)                             */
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
        transition: `opacity 600ms ease-out ${delay}ms, transform 600ms ease-out ${delay}ms`,
      }}
    >
      {children}
    </div>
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
      className="fixed inset-x-0 top-0 z-50 h-0.5 bg-gradient-to-r from-[var(--c-btn1)] to-[var(--c-btn2)]"
      style={{
        transform: "scaleX(0)",
        transformOrigin: isRTL ? "right" : "left",
      }}
    />
  );
}

const inputClass =
  "w-full rounded-lg border border-[var(--c-line2)] bg-[var(--c-input)] px-3 py-2.5 text-sm text-[var(--c-head)] placeholder:text-[var(--c-ph)] outline-none transition-colors focus:border-[var(--c-acc)] focus:ring-2 focus:ring-[var(--c-accline)]";
const labelClass = "mb-1.5 block text-sm font-medium text-[var(--c-head)]";

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function ContactPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const [form, setForm] = useState({
    name: "",
    restaurant: "",
    email: "",
    message: "",
  });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [lastUrl, setLastUrl] = useState("");

  const lang = contactText[language] ? language : "en";
  const t = contactText[lang];
  const isRTL = lang === "ps" || lang === "prs";

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", isRTL ? "rtl" : "ltr");
  }, [lang, mounted, isRTL]);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function buildWhatsAppUrl() {
    const text = [
      `${t.formLabel}:`,
      "",
      `${t.nameLabel}: ${form.name}`,
      form.restaurant ? `${t.restaurantLabel}: ${form.restaurant}` : null,
      form.email ? `${t.emailFormLabel}: ${form.email}` : null,
      "",
      form.message,
    ]
      .filter((l) => l !== null)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.name.trim() || !form.message.trim()) {
      setError(t.requiredError);
      return;
    }

    const url = buildWhatsAppUrl();
    setLastUrl(url);
    window.open(url, "_blank", "noopener,noreferrer");
    setSent(true);
  }

  if (!mounted) {
    return <LoadingScreen text={contactText.en.loading} fullScreen />;
  }

  const methods = [
    {
      Icon: Phone,
      label: t.phoneLabel,
      value: t.phoneValue,
      href: `tel:${t.phoneValue.replace(/\s/g, "")}`,
      ltr: true,
      accent: true,
    },
    {
      Icon: Mail,
      label: t.emailLabel,
      value: t.emailValue,
      href: `mailto:${t.emailValue}`,
      ltr: true,
      accent: true,
    },
    {
      Icon: MessageCircle,
      label: t.whatsappLabel,
      value: t.whatsappValue,
      href: `https://wa.me/${WHATSAPP_NUMBER}`,
      external: true,
      accent: true,
    },
    { Icon: Clock, label: t.hoursLabel, value: t.hoursValue },
    { Icon: MapPin, label: t.addressLabel, value: t.addressValue },
  ];

  return (
    <div
      className={`${displayFont.variable} contact-root relative min-h-screen overflow-x-hidden bg-[var(--c-bg)] text-[var(--c-head)]`}
    >
      <ScrollProgress isRTL={isRTL} />

      {/* Soft gradient mesh background (adapts to light / dark) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] overflow-hidden"
      >
        <div
          className="blob-a absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: "var(--c-blob1)" }}
        />
        <div
          className="blob-b absolute top-10 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
          style={{ background: "var(--c-blob2)" }}
        />
        <div
          className="blob-c absolute top-52 left-1/3 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "var(--c-blob3)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--c-bg)]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 py-20 sm:py-24">
        {/* Hero */}
        <section className="text-center">
         

          <Reveal delay={100}>
            <h1
              className="mt-5 text-4xl font-medium leading-tight tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.titleA}{" "}
              <span
                className={
                  "text-[var(--c-acc)] " + (isRTL ? "not-italic" : "italic")
                }
              >
                {t.titleHighlight}
              </span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[var(--c-text)] sm:text-base">
              {t.subtitle}
            </p>
          </Reveal>
        </section>

        {/* Methods + form */}
        <div className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          {/* Contact methods */}
          <section>
            <Reveal>
              <h2 className="text-sm font-semibold text-[var(--c-acc)]">
                {t.methodsLabel}
              </h2>
            </Reveal>

            <div className="mt-5 space-y-3">
              {methods.map((m, i) => {
                const Tag = m.href ? "a" : "div";
                const extra = m.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {};
                return (
                  <Reveal key={i} delay={i * 80}>
                    <Tag
                      {...(m.href ? { href: m.href } : {})}
                      {...extra}
                      className={`group flex items-center gap-3 rounded-xl border border-[var(--c-line)] bg-[var(--c-card)] p-4 transition-all duration-200 ${
                        m.href
                          ? "hover:-translate-y-0.5 hover:border-[var(--c-accline)] hover:shadow-md"
                          : ""
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          m.accent
                            ? "bg-gradient-to-br from-[var(--c-btn1)] to-[var(--c-btn2)] text-[#1D1707]"
                            : "border border-[var(--c-line)] bg-[var(--c-inset)] text-[var(--c-acc)]"
                        }`}
                      >
                        <m.Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-[var(--c-faint)]">
                          {m.label}
                        </span>
                        <span
                          dir={m.ltr ? "ltr" : undefined}
                          className={`mt-0.5 block truncate text-sm font-medium text-[var(--c-head)] ${
                            m.href ? "group-hover:text-[var(--c-acc)]" : ""
                          } ${m.ltr && isRTL ? "text-right" : ""}`}
                        >
                          {m.value}
                        </span>
                      </span>
                    </Tag>
                  </Reveal>
                );
              })}
            </div>
          </section>

          {/* Form */}
          <Reveal delay={150}>
            <section className="rounded-2xl border border-[var(--c-line)] bg-[var(--c-card)] p-7 shadow-sm backdrop-blur-sm sm:p-8">
              <h2
                className="text-lg font-medium"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t.formLabel}
              </h2>

              {sent ? (
                <div
                  className="mt-6 rounded-xl border border-[var(--c-accline)] bg-[var(--c-accsoft)] p-5"
                  role="status"
                >
                  <div className="flex items-center gap-2 text-[var(--c-acc)]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--c-btn1)] to-[var(--c-btn2)] text-[#1D1707]">
                      <Check size={16} />
                    </span>
                    <span
                      className="text-base font-medium"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {t.sentTitle}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--c-text)]">
                    {t.sentBody}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <a
                      href={lastUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[var(--c-btn1)] to-[var(--c-btn2)] px-4 py-2 text-sm font-semibold text-[#1D1707] shadow-md transition-all duration-200 hover:-translate-y-0.5"
                    >
                      <MessageCircle size={14} />
                      {t.openAgain}
                    </a>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="text-xs text-[var(--c-faint)] underline-offset-2 hover:text-[var(--c-acc)] hover:underline"
                    >
                      {t.sendAnother}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="c-name" className={labelClass}>
                        {t.nameLabel}
                      </label>
                      <input
                        id="c-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => update("name", e.target.value)}
                        placeholder={t.namePlaceholder}
                        required
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="c-restaurant" className={labelClass}>
                        {t.restaurantLabel}
                      </label>
                      <input
                        id="c-restaurant"
                        type="text"
                        value={form.restaurant}
                        onChange={(e) => update("restaurant", e.target.value)}
                        placeholder={t.restaurantPlaceholder}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="c-email" className={labelClass}>
                      {t.emailFormLabel}
                    </label>
                    <input
                      id="c-email"
                      type="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      placeholder={t.emailFormPlaceholder}
                      className={`${inputClass} ${isRTL ? "text-right" : ""}`}
                    />
                  </div>

                  <div>
                    <label htmlFor="c-message" className={labelClass}>
                      {t.messageLabel}
                    </label>
                    <textarea
                      id="c-message"
                      value={form.message}
                      onChange={(e) => update("message", e.target.value)}
                      placeholder={t.messagePlaceholder}
                      rows={5}
                      required
                      className={`${inputClass} resize-none`}
                    />
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border-s-4 border-[#E5484D] bg-[#E5484D]/10 px-3 py-2 text-sm text-[var(--c-err)]"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="group flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[var(--c-btn1)] to-[var(--c-btn2)] py-3 text-sm font-semibold text-[#1D1707] shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0 active:scale-[0.98]"
                  >
                    <Send
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                    />
                    {t.sendButton}
                  </button>

                  <p className="text-center text-xs text-[var(--c-faint)]">
                    {t.sendHint}
                  </p>
                </form>
              )}
            </section>
          </Reveal>
        </div>

        {/* Built by Rahbarsoft */}
        <Reveal className="mt-16">
          <div className="flex items-center justify-center gap-3 text-sm text-[var(--c-text)]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--c-btn1)] to-[var(--c-btn2)] text-[#1D1707]">
              <Code2 size={16} />
            </span>
            <span>
              {t.builtBy}{" "}
              <span
                className="font-medium text-[var(--c-head)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Rahbarsoft
              </span>
            </span>
          </div>
        </Reveal>

        {/* Back to home */}
        <Reveal className="mt-8 text-center">
          <Link
            href="/"
            className="text-sm text-[var(--c-faint)] underline-offset-2 hover:text-[var(--c-acc)] hover:underline"
          >
            {t.backHome}
          </Link>
        </Reveal>
      </div>

      <style jsx global>{`
        /* ---------- Light theme (default) ---------- */
        .contact-root {
          --c-bg: #f8fafc;
          --c-card: #ffffff;
          --c-inset: #f1f5f9;
          --c-input: #ffffff;
          --c-line: #e2e8f0;
          --c-line2: #cbd5e1;
          --c-head: #0f172a;
          --c-text: #475569;
          --c-faint: #64748b;
          --c-ph: #94a3b8;
          --c-acc: #b45309;
          --c-btn1: #fbbf24;
          --c-btn2: #f59e0b;
          --c-accsoft: rgba(217, 119, 6, 0.08);
          --c-accline: rgba(217, 119, 6, 0.4);
          --c-err: #b91c1c;
          --c-blob1: rgba(245, 158, 11, 0.2);
          --c-blob2: rgba(124, 77, 219, 0.12);
          --c-blob3: rgba(251, 191, 36, 0.14);
        }

        /* ---------- Dark theme ---------- */
        .dark .contact-root {
          --c-bg: #15121c;
          --c-card: #1e1b26;
          --c-inset: #15121c;
          --c-input: #161320;
          --c-line: #2e2938;
          --c-line2: #332c3e;
          --c-head: #f0eae2;
          --c-text: #b7b2c4;
          --c-faint: #9691a6;
          --c-ph: #5e5670;
          --c-acc: #c9a227;
          --c-btn1: #e0b93a;
          --c-btn2: #a9821e;
          --c-accsoft: rgba(201, 162, 39, 0.08);
          --c-accline: rgba(201, 162, 39, 0.4);
          --c-err: #ff9b9e;
          --c-blob1: rgba(201, 162, 39, 0.1);
          --c-blob2: rgba(139, 92, 246, 0.1);
          --c-blob3: rgba(224, 185, 58, 0.08);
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
        .contact-root .blob-a {
          animation: drift-a 11s ease-in-out infinite;
        }
        .contact-root .blob-b {
          animation: drift-b 13s ease-in-out infinite;
        }
        .contact-root .blob-c {
          animation: drift-c 15s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .contact-root .blob-a,
          .contact-root .blob-b,
          .contact-root .blob-c {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
