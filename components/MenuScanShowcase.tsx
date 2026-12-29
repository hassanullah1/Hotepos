"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const COPY = {
  en: {
    title: "Scan and see the menu",
    subtitle:
      "Customers scan the QR code with their phone and see your menu easily.",
    alt: "A customer scanning the menu QR code with a phone",
    cta: "Start now",
  },
  ps: {
    title: "سکین کړئ او مینو وګورئ",
    subtitle:
      "پېرودونکي په خپل موبایل QR کوډ سکین کوي او ستاسو مینو په اسانۍ ګوري.",
    alt: "پېرودونکی په موبایل د مینو QR کوډ سکین کوي",
    cta: "همدا اوس پیل کړئ",
  },
  prs: {
    title: "سکن کنید و مینو را ببینید",
    subtitle:
      "مشتریان با موبایل خود کود QR را سکن می‌کنند و مینوی شما را به آسانی می‌بینند.",
    alt: "مشتری با موبایل کود QR مینو را سکن می‌کند",
    cta: "همین حالا شروع کنید",
  },
};

export default function MenuScanShowcase({ ctaHref }: { ctaHref?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="scan-root bg-[var(--o-bg)] px-4 py-14 md:py-20"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 lg:grid-cols-2">
        <div className="text-start">
          <h2 className="text-3xl font-bold leading-tight text-[var(--o-head)] sm:text-5xl">
            {copy.title}
          </h2>
          <p className="mt-4 text-lg text-[var(--o-text)]">{copy.subtitle}</p>

          {ctaHref && (
            <a
              href={ctaHref}
              className="mt-8 inline-block rounded-xl bg-[var(--o-teal)] px-8 py-3 font-semibold text-[var(--o-on)] transition hover:brightness-110"
            >
              {copy.cta}
            </a>
          )}
        </div>

        {/* Put customer-scan.png inside your /public folder */}
        <Image
          src="/men.png"
          alt={copy.alt}
          width={1302}
          height={1208}
          className="mx-auto h-auto w-full max-w-2xl lg:order-first"
        />
      </div>

      <style jsx global>{`
        .scan-root {
          --o-bg: #f8fafc;
          --o-head: #0f172a;
          --o-text: #475569;
          --o-teal: #0f766e;
          --o-on: #ffffff;
        }
        .dark .scan-root {
          --o-bg: #15121c;
          --o-head: #f0eae2;
          --o-text: #b7b2c4;
          --o-teal: #2dd4bf;
          --o-on: #062a27;
        }
      `}</style>
    </section>
  );
}
