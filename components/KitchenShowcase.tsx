"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const COPY = {
  en: {
    title: "See every order in the kitchen",
    subtitle:
      "The cook sees new orders on the kitchen screen and prepares the food.",
    alt: "A cook looking at orders on a kitchen screen",
    cta: "Start now",
  },
  ps: {
    title: "هر فرمایش په پخلنځي کې وګورئ",
    subtitle: "اشپز نوي فرمایشونه د پخلنځي په سکرین کې ګوري او خواړه چمتو کوي.",
    alt: "اشپز د پخلنځي په سکرین کې فرمایشونه ګوري",
    cta: "همدا اوس پیل کړئ",
  },
  prs: {
    title: "هر فرمایش را در آشپزخانه ببینید",
    subtitle:
      "آشپز فرمایش‌های جدید را در صفحه آشپزخانه می‌بیند و غذا را آماده می‌کند.",
    alt: "آشپز فرمایش‌ها را در صفحه آشپزخانه می‌بیند",
    cta: "همین حالا شروع کنید",
  },
};

export default function KitchenShowcase({ ctaHref }: { ctaHref?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="kitchen-root bg-[var(--o-bg)] px-4 py-14 md:py-20"
    >
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 lg:grid-cols-2">
        <div className="text-start lg:order-2">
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

        {/* Put kitchen-screen.png inside your /public folder */}
        <Image
          src="/chef.png"
          alt={copy.alt}
          width={1302}
          height={1208}
          className="mx-auto h-auto w-full max-w-2xl"
        />
      </div>

      <style jsx global>{`
        .kitchen-root {
          --o-bg: #f8fafc;
          --o-head: #0f172a;
          --o-text: #475569;
          --o-teal: #0f766e;
          --o-on: #ffffff;
        }
        .dark .kitchen-root {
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
