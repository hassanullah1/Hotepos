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
      className="fixed inset-x-0 top-0 z-50 h-0.5 bg-gradient-to-r from-[#E0B93A] to-[#A9821E]"
      style={{
        transform: "scaleX(0)",
        transformOrigin: isRTL ? "right" : "left",
      }}
    />
  );
}

const inputClass =
  "w-full rounded-lg border border-[#332C3E] bg-[#161320] px-3 py-2.5 text-sm text-[#F0EAE2] placeholder:text-[#5E5670] outline-none transition-colors focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/20";
const labelClass = "mb-1.5 block text-sm font-medium text-[#F0EAE2]";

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
      className={`${displayFont.variable} relative min-h-screen overflow-x-hidden bg-[#15121C] text-[#F0EAE2]`}
    >
      <ScrollProgress isRTL={isRTL} />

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

      <div
        className="blob-a pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#C9A227]/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="blob-b pointer-events-none absolute top-40 -right-32 h-96 w-96 rounded-full bg-[#C9A227]/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-5xl px-6 py-20 sm:py-24">
        {/* Hero */}
        <section className="text-center">
          <Reveal>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/40 bg-[#C9A227]/10 px-3 py-1 text-xs font-semibold text-[#C9A227]">
              <Sparkles size={12} />
              {t.badge}
            </span>
          </Reveal>

          <Reveal delay={100}>
            <h1
              className="mt-5 text-4xl font-medium leading-tight tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {t.titleA}{" "}
              <span
                className={
                  "text-[#C9A227] " + (isRTL ? "not-italic" : "italic")
                }
              >
                {t.titleHighlight}
              </span>
            </h1>
          </Reveal>

          <Reveal delay={200}>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#B7B2C4] sm:text-base">
              {t.subtitle}
            </p>
          </Reveal>
        </section>

        {/* Methods + form */}
        <div className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          {/* Contact methods */}
          <section>
            <Reveal>
              <h2 className="text-sm font-semibold text-[#C9A227]">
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
                      className={`group flex items-center gap-3 rounded-xl border border-[#2E2938] bg-[#1E1B26]/90 p-4 transition-colors duration-200 ${
                        m.href ? "hover:border-[#C9A227]/40" : ""
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                          m.accent
                            ? "bg-gradient-to-br from-[#E0B93A] to-[#A9821E] text-[#1D1707]"
                            : "border border-[#2E2938] bg-[#15121C] text-[#C9A227]"
                        }`}
                      >
                        <m.Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs text-[#9691A6]">
                          {m.label}
                        </span>
                        <span
                          dir={m.ltr ? "ltr" : undefined}
                          className={`mt-0.5 block truncate text-sm font-medium text-[#F0EAE2] ${
                            m.href ? "group-hover:text-[#E0B93A]" : ""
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
            <section className="rounded-2xl border border-[#2E2938] bg-[#1E1B26]/90 p-7 backdrop-blur-sm sm:p-8">
              <h2
                className="text-lg font-medium"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t.formLabel}
              </h2>

              {sent ? (
                <div
                  className="mt-6 rounded-xl border border-[#C9A227]/40 bg-[#C9A227]/5 p-5"
                  role="status"
                >
                  <div className="flex items-center gap-2 text-[#E0B93A]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#E0B93A] to-[#A9821E] text-[#1D1707]">
                      <Check size={16} />
                    </span>
                    <span
                      className="text-base font-medium"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {t.sentTitle}
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#B7B2C4]">
                    {t.sentBody}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <a
                      href={lastUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#C9A227] to-[#A9821E] px-4 py-2 text-sm font-semibold text-[#1D1707] shadow-md shadow-[#C9A227]/20 transition-all duration-200 hover:-translate-y-0.5"
                    >
                      <MessageCircle size={14} />
                      {t.openAgain}
                    </a>
                    <button
                      type="button"
                      onClick={() => setSent(false)}
                      className="text-xs text-[#9691A6] underline-offset-2 hover:text-[#C9A227] hover:underline"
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
                      className="rounded-lg border-s-4 border-[#E5484D] bg-[#E5484D]/10 px-3 py-2 text-sm text-[#FF9B9E]"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="group flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-[#C9A227] to-[#A9821E] py-3 text-sm font-semibold text-[#1D1707] shadow-md shadow-[#C9A227]/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-[#C9A227]/30 active:translate-y-0 active:scale-[0.98]"
                  >
                    <Send
                      size={15}
                      className="transition-transform duration-200 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                    />
                    {t.sendButton}
                  </button>

                  <p className="text-center text-xs text-[#9691A6]">
                    {t.sendHint}
                  </p>
                </form>
              )}
            </section>
          </Reveal>
        </div>

        {/* Built by Rahbarsoft */}
        <Reveal className="mt-16">
          <div className="flex items-center justify-center gap-3 text-sm text-[#B7B2C4]">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#E0B93A] to-[#A9821E] text-[#1D1707]">
              <Code2 size={16} />
            </span>
            <span>
              {t.builtBy}{" "}
              <span
                className="font-medium text-[#F0EAE2]"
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
            className="text-sm text-[#9691A6] underline-offset-2 hover:text-[#C9A227] hover:underline"
          >
            {t.backHome}
          </Link>
        </Reveal>
      </div>

      <style jsx>{`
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
        .blob-a {
          animation: drift-a 11s ease-in-out infinite;
        }
        .blob-b {
          animation: drift-b 13s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .blob-a,
          .blob-b {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
