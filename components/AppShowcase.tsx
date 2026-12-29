"use client";

import {
  Users,
  Wallet,
  TrendingUp,
  MonitorSmartphone,
  BarChart3,
  CalendarCheck,
  Banknote,
  ShoppingBag,
  BookOpen,
  Armchair,
  BedDouble,
  Contact,
  LogIn,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

// Same order as the text below
const ICONS = [
  Users,
  Wallet,
  TrendingUp,
  MonitorSmartphone,
  BarChart3,
  CalendarCheck,
  Banknote,
  ShoppingBag,
  BookOpen,
  Armchair,
  BedDouble,
  Contact,
];

const COPY = {
  en: {
    title: "Features",
    subtitle: "Everything you need to run your business",
    more: "And much more",
    cta: "Start now",
    items: [
      ["Employees", "Manage your staff"],
      ["Expenses", "Record every cost"],
      ["Sales", "See what you sell"],
      ["POS", "Sell and print bills"],
      ["Reports", "Understand your business"],
      ["Attendance", "Know who came to work"],
      ["Salary", "Manage staff pay"],
      ["Online orders", "Get orders from the internet"],
      ["Menu", "Add items and prices"],
      ["Tables", "See busy and free tables"],
      ["Rooms", "Manage rooms and guests"],
      ["Customers", "Keep customer details"],
    ],
  },
  ps: {
    title: "ځانګړتیاوې",
    subtitle: "ستاسو د کاروبار د چلولو لپاره هر څه",
    more: "او نور ډېر څه",
    cta: "همدا اوس پیل کړئ",
    items: [
      ["کارکوونکي", "خپل کارکوونکي اداره کړئ"],
      ["لګښتونه", "هر لګښت ثبت کړئ"],
      ["خرڅلاو", "وګورئ چې څه خرڅوئ"],
      ["POS", "خرڅ کړئ او بل چاپ کړئ"],
      ["راپورونه", "په خپل کاروبار ځان پوه کړئ"],
      ["حاضري", "پوه شئ چې څوک کار ته راغلي"],
      ["معاش", "د کارکوونکو معاش اداره کړئ"],
      ["انلاین فرمایش", "له انټرنېټ څخه فرمایش واخلئ"],
      ["مینو", "توکي او بیې اضافه کړئ"],
      ["میزونه", "ډک او خالي میزونه وګورئ"],
      ["خونې", "خونې او مېلمانه اداره کړئ"],
      ["پېرودونکي", "د پېرودونکو معلومات وساتئ"],
    ],
  },
  prs: {
    title: "امکانات",
    subtitle: "همه چیز برای پیشبرد کاروبار شما",
    more: "و امکانات بیشتر",
    cta: "همین حالا شروع کنید",
    items: [
      ["کارمندان", "کارمندان خود را مدیریت کنید"],
      ["مصارف", "هر مصرف را ثبت کنید"],
      ["فروشات", "ببینید چه می‌فروشید"],
      ["POS", "بفروشید و بل چاپ کنید"],
      ["گزارش‌ها", "کاروبار خود را بهتر بشناسید"],
      ["حاضری", "بدانید کی به کار آمده"],
      ["معاش", "معاش کارمندان را مدیریت کنید"],
      ["فرمایش آنلاین", "از انترنت فرمایش بگیرید"],
      ["مینو", "اجناس و قیمت‌ها را اضافه کنید"],
      ["میزها", "میزهای پر و خالی را ببینید"],
      ["اتاق‌ها", "اتاق‌ها و مهمانان را مدیریت کنید"],
      ["مشتریان", "معلومات مشتریان را نگه دارید"],
    ],
  },
};

export default function AppShowcase({ ctaHref }: { ctaHref?: string }) {
  const { language } = useLanguage();
  const copy = COPY[language as keyof typeof COPY] || COPY.en;
  const isRTL = language === "ps" || language === "prs";

  return (
    <section
      dir={isRTL ? "rtl" : "ltr"}
      className="feat-root bg-[var(--f-bg)] px-3 py-14 sm:px-5 md:py-20"
    >
      {/* Wider container = less empty space on the sides */}
      <div className="mx-auto w-full max-w-[1500px]">
        <h2 className="text-start text-3xl font-bold text-[var(--f-head)] sm:text-4xl">
          {copy.title}
        </h2>
        <div
          aria-hidden
          className="mt-3 h-1 w-16 rounded-full bg-[var(--f-teal)]"
        />
        <p className="mt-3 text-start text-lg text-[var(--f-text)]">
          {copy.subtitle}
        </p>

        <ul className="mt-10 text-center grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {copy.items.map(([name, text], i) => {
            const Icon = ICONS[i];
            return (
              <li
                key={i}
                className="group relative overflow-hidden rounded-2xl border border-[var(--f-line)] bg-[var(--f-card)] p-4 transition duration-300 hover:-translate-y-1 hover:border-[var(--f-teal)] hover:shadow-lg hover:shadow-teal-900/10 motion-reduce:transform-none sm:p-6"
              >
                {/* Only this icon background changes color on hover */}
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--f-soft)] text-[var(--f-teal)] ring-0 ring-[var(--f-soft)] transition-all duration-300 group-hover:bg-[var(--f-teal)] group-hover:text-[var(--f-on)] group-hover:ring-8">
                  <Icon
                    size={28}
                    strokeWidth={1.5}
                    aria-hidden
                    className="transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 motion-reduce:transform-none"
                  />
                </div>
                <h3 className="mt-4 font-bold text-[var(--f-head)]">{name}</h3>
                <p className="mt-1 text-sm text-[var(--f-text)]">{text}</p>
                {/* Teal line that grows from the middle on hover */}
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-1 scale-x-0 bg-[var(--f-teal)] transition-transform duration-300 group-hover:scale-x-100"
                />
              </li>
            );
          })}
        </ul>

        <p className="mt-10 text-center text-lg font-semibold text-[var(--f-head)]">
          {copy.more}
        </p>

        {ctaHref && (
          <div className="text-center">
            <a
              href={ctaHref}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--f-teal)] px-8 py-3 font-semibold text-[var(--f-on)] transition hover:brightness-110"
            >
              <LogIn
                size={20}
                aria-hidden
                className={isRTL ? "-scale-x-100" : ""}
              />
              {copy.cta}
            </a>
          </div>
        )}
      </div>

      <style jsx global>{`
        .feat-root {
          --f-bg: #f8fafc;
          --f-card: #ffffff;
          --f-line: #e2e8f0;
          --f-head: #0f172a;
          --f-text: #475569;
          --f-teal: #0f766e;
          --f-soft: #dcf3ef;
          --f-on: #ffffff;
        }
        .dark .feat-root {
          --f-bg: #15121c;
          --f-card: #1b1823;
          --f-line: #2e2938;
          --f-head: #f0eae2;
          --f-text: #b7b2c4;
          --f-teal: #2dd4bf;
          --f-soft: #17302f;
          --f-on: #062a27;
        }
      `}</style>
    </section>
  );
}
