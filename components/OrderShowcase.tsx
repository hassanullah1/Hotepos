"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const COPY = {
  en: {
    title: "Easy ordering for your waiter",
    subtitle:
      "Take the order on an iPad or POS terminal and print the bill. The order goes to the kitchen.",
    alt: "A waiter taking a customer's order on a POS machine",
    cta: "Start now",
  },
  ps: {
    title: "ستاسو د ګارسون لپاره اسانه فرمایش",
    subtitle:
      "په iPad یا POS ټرمینل کې فرمایش واخلئ او بل چاپ کړئ. فرمایش پخلنځي ته ځي.",
    alt: "ګارسون په POS ماشین کې د پېرودونکي فرمایش اخلي",
    cta: "همدا اوس پیل کړئ",
  },
  prs: {
    title: "فرمایش آسان برای گارسون شما",
    subtitle:
      "در iPad یا ترمینل POS فرمایش بگیرید و بل چاپ کنید. فرمایش به آشپزخانه می‌رود.",
    alt: "گارسون فرمایش مشتری را در ماشین POS ثبت می‌کند",
    cta: "همین حالا شروع کنید",
  },
};

export default function OrderShowcase({ ctaHref }: { ctaHref?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="order-root bg-[var(--o-bg)] px-4 py-14 md:py-20"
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

        {/* Put waiter-order.png inside your /public folder */}
        <Image
          src="/waite.png"
          alt={copy.alt}
          width={1302}
          height={1208}
          className="mx-auto h-auto w-full max-w-2xl"
        />
      </div>

      <style jsx global>{`
        .order-root {
          --o-bg: #f8fafc;
          --o-head: #0f172a;
          --o-text: #475569;
          --o-teal: #0f766e;
          --o-on: #ffffff;
        }
        .dark .order-root {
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
