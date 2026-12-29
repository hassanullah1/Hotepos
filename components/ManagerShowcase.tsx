"use client";

import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";

const COPY = {
  en: {
    title: "Run your whole restaurant with ease",
    subtitle:
      "The manager can print bills, take cash and manage all restaurant work from one place.",
    alt: "A restaurant manager at the cash counter",
    cta: "Start now",
  },
  ps: {
    title: "خپل ټول رستورانت په اسانۍ اداره کړئ",
    subtitle:
      "منیجر له یو ځایه بل چاپولی، نغدې پیسې اخیستلی او د رستورانت ټول کارونه اداره کولی شي.",
    alt: "د رستورانت منیجر د نغدو پیسو په کاونټر کې",
    cta: "همدا اوس پیل کړئ",
  },
  prs: {
    title: "تمام رستورانت خود را به آسانی مدیریت کنید",
    subtitle:
      "مدیر می‌تواند از یک جا بل چاپ کند، پول نقد بگیرد و تمام کارهای رستورانت را مدیریت کند.",
    alt: "مدیر رستورانت در میز صندوق",
    cta: "همین حالا شروع کنید",
  },
};

export default function ManagerShowcase({ ctaHref }: { ctaHref?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="manager-root bg-[var(--o-bg)] px-4 py-14 md:py-20"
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

        {/* Put manager-cash.png inside your /public folder */}
        <Image
          src="/mang.png"
          alt={copy.alt}
          width={1302}
          height={1208}
          className="mx-auto h-auto w-full max-w-2xl"
        />
      </div>

      <style jsx global>{`
        .manager-root {
          --o-bg: #f8fafc;
          --o-head: #0f172a;
          --o-text: #475569;
          --o-teal: #0f766e;
          --o-on: #ffffff;
        }
        .dark .manager-root {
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
