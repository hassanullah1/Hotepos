// app/policy/page.js
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import { fraunces as displayFont } from "@/app/fonts/fraunces";
import { ShieldCheck } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Config (TODO: replace with real values, and have a lawyer review)   */
/* ------------------------------------------------------------------ */
const CONTACT_EMAIL = "support@example.com";
// One week before today (2026-11-30) → 2026-11-23
const UPDATED = { y: 2026, m: 11, d: 23 };

/* ------------------------------------------------------------------ */
/* Copy                                                                */
/* Each section: { id, title, body: [paragraphs], list?: [bullets] }   */
/* ------------------------------------------------------------------ */
const policyText = {
  en: {
    loading: "Loading…",
    badge: "Privacy & data policy",
    title: "How Melmah handles your data",
    subtitle:
      "Plain answers about what we collect, why we collect it, and what you can do about it.",
    updatedLabel: "Last updated",
    summaryTitle: "In short",
    summary: [
      "Your restaurant's orders, menu and sales belong to you.",
      "We never sell your data or your customers' data.",
      "You can ask us to delete your data whenever you want.",
    ],
    tocLabel: "On this page",
    sections: [
      {
        id: "who",
        title: "Who we are",
        body: [
          "Melmah is a restaurant management system made for restaurants in Afghanistan. In this policy, “we” means the Melmah team and “you” means the restaurant owner or staff member using Melmah.",
        ],
      },
      {
        id: "collect",
        title: "What we collect",
        body: ["We only collect what is needed to run the service:"],
        list: [
          "Account details: your name, phone number or email, and your role in the restaurant.",
          "Restaurant details: restaurant name, address, tables, menu items and prices.",
          "Activity data: orders, kitchen status, bills and daily sales that your staff create.",
          "Technical data: device type, language and basic error logs, so we can fix problems.",
        ],
      },
      {
        id: "use",
        title: "How we use it",
        body: ["We use your data to:"],
        list: [
          "Run Melmah: show orders in the kitchen, close bills and build your sales reports.",
          "Give you support when you contact us.",
          "Keep the service secure and fix bugs.",
          "Tell you about important changes to Melmah or to this policy.",
        ],
      },
      {
        id: "yours",
        title: "Your restaurant's data",
        body: [
          "Menus, orders, bills and sales figures that you enter are your business records. We store and process them only to provide Melmah to you. We do not use them for advertising, and we do not sell them.",
          "Customer details, such as a name or phone number on an order, are used only for that order. You are responsible for handling them fairly and in line with the rules that apply to your restaurant.",
        ],
      },
      {
        id: "devices",
        title: "Our system and your devices",
        body: [
          "Melmah, the system itself, belongs to us. We give you the right to use it as a service while your account is active.",
          "The devices you use with it belong to you: phones, tablets, computers, printers and anything else in your restaurant. You look after them and you decide which ones to use. We provide the service only. We do not own, repair or insure your devices.",
          "Sometimes we can help you find the best devices for your restaurant. That help is advice, not a guarantee. If you buy a device from someone else, the purchase and the warranty are between you and the seller.",
        ],
      },
      {
        id: "security",
        title: "Security",
        body: [
          "Data is sent over encrypted connections and stored on protected servers. Access inside our team is limited to the people who need it. Staff accounts in your restaurant only see the screens that their role allows.",
          "No system is perfectly safe. If we find a breach that affects you, we will tell you promptly and explain what to do.",
          "Your data is private and we do not share it with anyone. Please keep your account to yourself and do not share your password.",
        ],
      },
      {
        id: "keep",
        title: "How long we keep it",
        body: [
          "We keep your data while your account is active. If you close your account, we delete your restaurant's data within 90 days, except for records we must keep by law. Backups are overwritten on their normal schedule.",
        ],
      },
      {
        id: "rights",
        title: "Your choices",
        body: ["You can ask us at any time to:"],
        list: [
          "Correct information that is wrong.",
          "Delete your account and your restaurant's data.",
        ],
      },
      {
        id: "changes",
        title: "Changes to this policy",
        body: [
          "If we change this policy in a way that matters, we will tell you inside Melmah or by message before the change starts. The date at the top always shows the latest version.",
        ],
      },
    ],
    hint: "Scroll down to turn the page",
  },
  ps: {
    loading: "بارول…",
    badge: "د محرمیت او معلوماتو پالیسي",
    title: "میلمه ستاسو معلومات څنګه سمبالوي",
    subtitle:
      "ساده ځوابونه چې موږ څه راټولوو، ولې یې راټولوو، او تاسو څه کولی شئ.",
    updatedLabel: "وروستی تازه کول",
    summaryTitle: "په لنډه توګه",
    summary: [
      "ستاسو د رستورانت سفارشونه، مینو او پلور ستاسو دي.",
      "موږ ستاسو یا ستاسو د پیرودونکو معلومات هیڅکله نه پلورو.",
      "تاسو کولی شئ هر وخت خپل معلومات ړنګ کړئ.",
    ],
    tocLabel: "پدې پاڼه کې",
    sections: [
      {
        id: "who",
        title: "موږ څوک یو",
        body: [
          "میلمه د رستورانتونو د مدیریت سیستم دی چې د افغانستان د رستورانتونو لپاره جوړ شوی دی. پدې پالیسي کې «موږ» د میلمه ټیم او «تاسو» د میلمه کارونکي، یعنې د رستورانت مالک یا کارکوونکي لپاره کارول شوی.",
        ],
      },
      {
        id: "collect",
        title: "موږ څه راټولوو",
        body: [
          "موږ یوازې هغه معلومات راټولوو چې د خدمت د چلولو لپاره اړین دي:",
        ],
        list: [
          "د حساب معلومات: ستاسو نوم، د تلیفون شمېره یا بریښنالیک، او په رستورانت کې ستاسو دنده.",
          "د رستورانت معلومات: د رستورانت نوم، پته، میزونه، د مینو توکي او بیې.",
          "د فعالیت معلومات: سفارشونه، د پخلنځي حالت، بلونه او ورځنی پلور چې ستاسو کارکوونکي یې جوړوي.",
          "تخنیکي معلومات: د وسیلې ډول، ژبه او د ستونزو ساده ثبتونه، څو موږ ستونزې حل کړو.",
        ],
      },
      {
        id: "use",
        title: "موږ یې څنګه کاروو",
        body: ["موږ ستاسو معلومات د دې لپاره کاروو:"],
        list: [
          "د میلمه چلول: په پخلنځي کې سفارشونه ښودل، بلونه تړل او د پلور راپورونه جوړول.",
          "کله چې موږ سره اړیکه نیسئ، تاسو ته ملاتړ کول.",
          "خدمت خوندي ساتل او خطاګانې سمول.",
          "د میلمه یا دې پالیسي د مهمو بدلونونو په اړه خبرول.",
        ],
      },
      {
        id: "yours",
        title: "ستاسو د رستورانت معلومات",
        body: [
          "مینو، سفارشونه، بلونه او د پلور ارقام چې تاسو یې دننه کوئ ستاسو د سوداګرۍ سوابق دي. موږ یې یوازې د میلمه د وړاندې کولو لپاره ساتو او پروسس کوو. موږ یې د اعلاناتو لپاره نه کاروو او نه یې پلورو.",
          "د پیرودونکو معلومات، لکه په سفارش کې نوم یا د تلیفون شمېره، یوازې د همغه سفارش لپاره کارول کیږي. د دوی سم سمبالول ستاسو مسؤلیت دی، د هغو قوانینو سره سم چې ستاسو رستورانت ته تطبیق کیږي.",
        ],
      },
      {
        id: "devices",
        title: "زموږ سیستم او ستاسو وسایل",
        body: [
          "میلمه، یعنې پخپله سیستم، زموږ دی. کله چې ستاسو حساب فعال وي، موږ تاسو ته د دې حق درکوو چې د یو خدمت په توګه یې وکاروئ.",
          "هغه وسایل چې تاسو ورسره کاروئ ستاسو دي: موبایلونه، ټابلیټونه، کمپیوټرونه، چاپګرونه او په رستورانت کې نور هر څه. تاسو یې ساتنه کوئ او تاسو پریکړه کوئ چې کوم وکاروئ. موږ یوازې خدمت وړاندې کوو. موږ ستاسو وسایل نه لرو، نه یې ترمیم کوو او نه یې بیمه کوو.",
          "کله ناکله موږ کولی شو تاسو سره مرسته وکړو چې د خپل رستورانت لپاره غوره وسایل ومومئ. دا مرسته مشوره ده، ضمانت نه دی. که تاسو له بل چا څخه وسیله واخلئ، نو پیرود او تضمین ستاسو او پلورونکي ترمنځ دی.",
        ],
      },
      {
        id: "security",
        title: "امنیت",
        body: [
          "معلومات د کوډ شویو اړیکو له لارې لیږدول کیږي او په خوندي سرورونو کې ساتل کیږي. زموږ په ټیم کې لاسرسی یوازې هغو کسانو ته ورکول کیږي چې اړتیا لري. ستاسو د رستورانت د کارکوونکو حسابونه یوازې هغه پردې ویني چې د دندې له مخې ورته اجازه ورکړل شوې.",
          "هیڅ سیستم بشپړ خوندي نه دی. که موږ داسې نقض ومومو چې تاسو ته زیان رسوي، نو ژر به تاسو ته خبر درکړو او ووایو چې څه وکړئ.",
          "ستاسو معلومات خصوصي دي او موږ یې له هیچا سره نه شریکوو. مهرباني وکړئ خپل حساب پخپله وساتئ او خپل پټنوم له بل چا سره شریک نه کړئ.",
        ],
      },
      {
        id: "keep",
        title: "تر کومې مودې یې ساتو",
        body: [
          "کله چې ستاسو حساب فعال وي، موږ ستاسو معلومات ساتو. که خپل حساب وتړئ، نو د ستاسو د رستورانت معلومات په ۹۰ ورځو کې ړنګوو، پرته له هغو سوابقو چې قانون ایجاب کوي وساتل شي. پشتیبان نسخې په خپل عادي مهال ویش سره بدلیږي.",
        ],
      },
      {
        id: "rights",
        title: "ستاسو انتخابونه",
        body: ["تاسو کولی شئ هر وخت له موږ وغواړئ چې:"],
        list: [
          "غلط معلومات سم کړو.",
          "ستاسو حساب او د رستورانت معلومات ړنګ کړو.",
        ],
      },
      {
        id: "changes",
        title: "پدې پالیسي کې بدلونونه",
        body: [
          "که موږ پدې پالیسي کې کوم مهم بدلون راولو، نو د بدلون له پیلیدو مخکې به تاسو ته په میلمه کې یا په پیغام سره خبر درکړو. په پاڼې کې پورتنۍ نېټه تل وروستۍ نسخه ښیي.",
        ],
      },
    ],
    hint: "د پاڼې بدلولو لپاره ښکته سکرول کړئ",
  },
  prs: {
    loading: "در حال بارگذاری…",
    badge: "پالیسی حریم خصوصی و داده‌ها",
    title: "میلمه با داده‌های شما چگونه برخورد می‌کند",
    subtitle:
      "پاسخ‌های ساده درباره اینکه چه چیزی جمع می‌کنیم، چرا جمع می‌کنیم و شما چه کاری می‌توانید بکنید.",
    updatedLabel: "آخرین به‌روزرسانی",
    summaryTitle: "به‌طور خلاصه",
    summary: [
      "سفارش‌ها، منو و فروش رستورانت شما متعلق به شماست.",
      "ما هرگز داده‌های شما یا مشتریان شما را نمی‌فروشیم.",
      "هر زمان بخواهید می‌توانید داده‌های خود را حذف کنید.",
    ],
    tocLabel: "در این صفحه",
    sections: [
      {
        id: "who",
        title: "ما کی هستیم",
        body: [
          "میلمه یک سیستم مدیریت رستورانت است که برای رستورانت‌های افغانستان ساخته شده است. در این پالیسی «ما» به تیم میلمه و «شما» به کاربر میلمه، یعنی مالک یا کارمند رستورانت، اشاره دارد.",
        ],
      },
      {
        id: "collect",
        title: "چه چیزی جمع می‌کنیم",
        body: ["ما فقط چیزی را جمع می‌کنیم که برای اجرای خدمت لازم است:"],
        list: [
          "معلومات حساب: نام، شماره تلفون یا ایمیل و وظیفه شما در رستورانت.",
          "معلومات رستورانت: نام رستورانت، آدرس، میزها، اقلام منو و قیمت‌ها.",
          "داده‌های فعالیت: سفارش‌ها، وضعیت آشپزخانه، بل‌ها و فروش روزانه که کارمندان شما ثبت می‌کنند.",
          "داده‌های فنی: نوع دستگاه، زبان و گزارش‌های ساده خطا تا بتوانیم مشکلات را حل کنیم.",
        ],
      },
      {
        id: "use",
        title: "چگونه استفاده می‌کنیم",
        body: ["از داده‌های شما برای این کارها استفاده می‌کنیم:"],
        list: [
          "اجرای میلمه: نمایش سفارش‌ها در آشپزخانه، بستن بل‌ها و ساختن گزارش فروش.",
          "پشتیبانی از شما وقتی با ما تماس می‌گیرید.",
          "امن نگه‌داشتن خدمت و رفع خطاها.",
          "اطلاع‌رسانی درباره تغییرات مهم میلمه یا این پالیسی.",
        ],
      },
      {
        id: "yours",
        title: "داده‌های رستورانت شما",
        body: [
          "منو، سفارش‌ها، بل‌ها و ارقام فروشی که وارد می‌کنید سوابق تجارتی شماست. ما آن‌ها را فقط برای ارائه میلمه به شما ذخیره و پردازش می‌کنیم. از آن‌ها برای تبلیغات استفاده نمی‌کنیم و نمی‌فروشیم.",
          "معلومات مشتریان، مانند نام یا شماره تلفون روی یک سفارش، فقط برای همان سفارش استفاده می‌شود. برخورد درست با آن‌ها، مطابق مقررات قابل تطبیق بر رستورانت شما، مسئولیت خود شماست.",
        ],
      },
      {
        id: "devices",
        title: "سیستم ما و دستگاه‌های شما",
        body: [
          "میلمه، یعنی خود سیستم، متعلق به ما است. تا زمانی که حساب شما فعال باشد، ما حق استفاده از آن را به‌صورت یک خدمت به شما می‌دهیم.",
          "دستگاه‌هایی که همراه آن استفاده می‌کنید مال شماست: موبایل، تبلت، کمپیوتر، چاپگر و هر چیز دیگر در رستورانت. شما از آن‌ها نگهداری می‌کنید و شما تصمیم می‌گیرید کدام را استفاده کنید. ما فقط خدمت ارائه می‌کنیم. ما دستگاه‌های شما را نه مالک هستیم، نه ترمیم می‌کنیم و نه بیمه می‌کنیم.",
          "گاهی می‌توانیم به شما کمک کنیم تا بهترین دستگاه‌ها را برای رستورانت خود پیدا کنید. این کمک یک مشوره است، نه ضمانت. اگر دستگاهی را از کس دیگری بخرید، خرید و گارانتی میان شما و فروشنده است.",
        ],
      },
      {
        id: "security",
        title: "امنیت",
        body: [
          "داده‌ها از طریق ارتباط رمزگذاری‌شده ارسال و در سرورهای محافظت‌شده نگهداری می‌شوند. دسترسی در تیم ما محدود به کسانی است که به آن ضرورت دارند. حساب‌های کارمندان رستورانت شما فقط صفحاتی را می‌بینند که وظیفه‌شان اجازه می‌دهد.",
          "هیچ سیستمی کاملاً امن نیست. اگر نقضی پیدا کنیم که شما را متأثر کند، به زودی اطلاع می‌دهیم و می‌گوییم چه باید کرد.",
          "داده‌های شما خصوصی است و ما آن را با هیچ‌کس شریک نمی‌کنیم. لطفاً حساب خود را خودتان نگه دارید و رمز عبور خود را با کسی شریک نکنید.",
        ],
      },
      {
        id: "keep",
        title: "تا چه مدت نگه می‌داریم",
        body: [
          "تا زمانی که حساب شما فعال باشد، داده‌های شما را نگه می‌داریم. اگر حساب خود را ببندید، داده‌های رستورانت شما را ظرف ۹۰ روز حذف می‌کنیم، به‌جز سوابقی که قانون ایجاب می‌کند نگه داشته شود. نسخه‌های پشتیبان طبق جدول عادی خود بازنویسی می‌شوند.",
        ],
      },
      {
        id: "rights",
        title: "انتخاب‌های شما",
        body: ["شما هر زمان می‌توانید از ما بخواهید که:"],
        list: [
          "معلومات نادرست را اصلاح کنیم.",
          "حساب شما و داده‌های رستورانت را حذف کنیم.",
        ],
      },
    ],
    hint: "برای ورق زدن، صفحه را پایین بکشید",
  },
};

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const STICKY_TOP = 32; // px kept above the pinned notebook
const STEP_VH = 0.5; // scroll distance per page, in viewport heights

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const RULED =
  "repeating-linear-gradient(to bottom, transparent 0, transparent calc(2rem - 1px), rgba(201,162,39,.12) calc(2rem - 1px), rgba(201,162,39,.12) 2rem)";

// Binding holes down the start edge of the notebook.
function Holes() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-8 start-3 flex flex-col justify-between sm:start-6"
    >
      {Array.from({ length: 9 }).map((_, i) => (
        <span
          key={i}
          className="h-3 w-3 rounded-full border border-[#3A3347] bg-[#15121C] shadow-inner"
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function PolicyPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1); // 1 = forward, -1 = back
  const [stickyH, setStickyH] = useState(0);
  const wrapRef = useRef(null);
  const stickyRef = useRef(null);
  const pageRef = useRef(0);
  const hashDone = useRef(false);

  useEffect(() => setMounted(true), []);

  const lang = policyText[language] ? language : "en";
  const t = policyText[lang];
  const isRTL = lang === "ps" || lang === "prs";
  const numLocale = lang === "en" ? "en-US" : "fa-AF";
  const fmt = (n) => n.toLocaleString(numLocale);

  // Every section is one page of the notebook.
  const pages = t.sections.map((s) => ({ ...s, tab: s.title }));
  const total = pages.length;
  const current = pages[page];

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", isRTL ? "rtl" : "ltr");
  }, [lang, mounted, isRTL]);

  // Measure the pinned notebook so the scroll track fits it exactly.
  useEffect(() => {
    if (!mounted || !stickyRef.current) return;
    const el = stickyRef.current;
    const measure = () => setStickyH(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mounted]);

  // Scrolling decides which page is showing.
  useEffect(() => {
    if (!mounted) return;
    const onScroll = () => {
      const el = wrapRef.current;
      if (!el) return;
      const passed = STICKY_TOP - el.getBoundingClientRect().top;
      const i = Math.max(
        0,
        Math.min(
          total - 1,
          Math.floor(passed / (window.innerHeight * STEP_VH)),
        ),
      );
      if (i !== pageRef.current) {
        setDir(i > pageRef.current ? 1 : -1);
        pageRef.current = i;
        setPage(i);
        history.replaceState(null, "", `#${pages[i].id}`);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, total, lang]);

  const scrollToPage = (i, smooth = true) => {
    const el = wrapRef.current;
    if (!el) return;
    const top =
      window.scrollY +
      el.getBoundingClientRect().top -
      STICKY_TOP +
      i * window.innerHeight * STEP_VH +
      2;
    window.scrollTo({
      top,
      behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto",
    });
  };

  // Open straight to a page when the URL has a #hash.
  useEffect(() => {
    if (!mounted || !stickyH || hashDone.current) return;
    hashDone.current = true;
    const id = window.location.hash.slice(1);
    const i = pages.findIndex((p) => p.id === id);
    if (i > 0) requestAnimationFrame(() => scrollToPage(i, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, stickyH]);

  if (!mounted) {
    return <LoadingScreen text={policyText.en.loading} fullScreen />;
  }

  const date = new Date(UPDATED.y, UPDATED.m - 1, UPDATED.d).toLocaleDateString(
    numLocale,
    { year: "numeric", month: "long", day: "numeric" },
  );

  // s flips with reading direction so pages always turn from the binding side.
  const s = dir * (isRTL ? -1 : 1);

  return (
    <div
      className={`${displayFont.variable} relative min-h-screen overflow-x-clip bg-[#15121C] text-[#F0EAE2]`}
    >
      <style>{`
        @keyframes page-in{
          from{opacity:0;transform:perspective(1400px) rotateY(calc(var(--s) * 12deg)) translateX(calc(var(--s) * 32px))}
          to{opacity:1;transform:none}
        }
        .page-turn{animation:page-in 520ms cubic-bezier(.22,1,.36,1) both}
        @media (prefers-reduced-motion: reduce){.page-turn{animation:none!important}}
      `}</style>

      {/* Soft gold glow behind the heading (static) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[26rem] overflow-hidden"
      >
        <div className="absolute -top-32 start-1/4 h-80 w-80 rounded-full bg-[#C9A227]/15 blur-3xl" />
        <div className="absolute -top-24 end-0 h-72 w-72 rounded-full bg-[#7C4DDB]/15 blur-3xl" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#15121C]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 py-16 sm:py-24">
        {/* ---------------- Header ---------------- */}
        <header className="max-w-2xl">
          <span className="mt-8 inline-flex items-center gap-1.5 rounded-full border border-[#C9A227]/40 bg-[#C9A227]/10 px-3 py-1 text-xs font-semibold text-[#C9A227]">
            <ShieldCheck size={12} />
            {t.badge}
          </span>

          <h1
            className="mt-5 text-4xl font-medium leading-[1.12] tracking-tight sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#B7B2C4]">
            {t.subtitle}
          </p>
          <p className="mt-4 text-sm text-[#9691A6]">
            {t.updatedLabel}: <time>{date}</time>
          </p>
        </header>

        {/* ---------------- In short ---------------- */}
        <aside className="mt-10 rounded-2xl border border-[#C9A227]/30 bg-gradient-to-br from-[#C9A227]/10 to-transparent p-6 sm:p-7">
          <h2
            className="text-lg font-medium"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.summaryTitle}
          </h2>
          <ul className="mt-3 space-y-2.5">
            {t.summary.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-sm leading-relaxed text-[#F0EAE2] sm:text-base"
              >
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A227]" />
                {item}
              </li>
            ))}
          </ul>
        </aside>

        {/* ---------------- Notebook: pinned while you scroll ---------------- */}
        <div
          ref={wrapRef}
          className="mt-14"
          style={{
            height: `calc(${total * STEP_VH * 100}vh + ${stickyH}px)`,
          }}
        >
          <div
            ref={stickyRef}
            className="sticky grid gap-6 lg:grid-cols-[14rem_1fr] lg:gap-10"
            style={{ top: STICKY_TOP }}
          >
            {/* Index: click to scroll to a page */}
            <nav aria-label={t.tocLabel} className="hidden lg:block">
              <p className="mb-3 text-sm font-semibold text-[#C9A227]">
                {t.tocLabel}
              </p>
              <ol className="flex flex-col gap-1">
                {pages.map((p, i) => {
                  const on = i === page;
                  return (
                    <li key={p.id} className="shrink-0">
                      <button
                        type="button"
                        onClick={() => scrollToPage(i)}
                        aria-current={on ? "page" : undefined}
                        className={`flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg border px-3 py-2 text-start text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C9A227] lg:whitespace-normal ${
                          on
                            ? "border-[#C9A227]/60 bg-[#C9A227]/15 font-medium text-[#F0EAE2]"
                            : "border-[#2E2938] text-[#B7B2C4] hover:border-[#C9A227]/30 hover:text-[#F0EAE2]"
                        }`}
                      >
                        <span className="w-4 shrink-0 text-xs tabular-nums text-[#9691A6]">
                          {fmt(i + 1)}
                        </span>
                        {p.tab}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* The notebook */}
            <div className="relative isolate min-w-0">
              {/* Pages stacked underneath */}
              <div
                aria-hidden="true"
                className="absolute inset-x-4 -bottom-2 -z-10 h-6 rounded-b-2xl border border-[#2E2938] bg-[#1A1722]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-8 -bottom-4 -z-20 h-6 rounded-b-2xl border border-[#2E2938] bg-[#17141F]"
              />

              <div className="relative overflow-hidden rounded-2xl border border-[#2E2938] bg-[#1E1B26] shadow-xl shadow-black/30">
                <Holes />
                {/* Margin line, like a school notebook */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 start-9 w-px bg-[#C9A227]/25 sm:start-16"
                />

                {/* The page that turns */}
                <div style={{ perspective: "1400px" }}>
                  <article
                    key={page}
                    aria-live="polite"
                    className="page-turn max-h-[calc(100svh-10rem)] min-h-[14rem] overflow-y-auto py-6 ps-12 pe-4 sm:py-8 sm:ps-24 sm:pe-10 lg:max-h-[calc(100svh-13rem)]"
                    style={{
                      "--s": s,
                      transformOrigin: isRTL ? "right center" : "left center",
                    }}
                  >
                    <h2
                      className="text-2xl font-medium sm:text-3xl"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      <span className="me-3 text-[#C9A227]">
                        {fmt(page + 1)}.
                      </span>
                      {current.title}
                    </h2>

                    <div
                      className="mt-6 max-w-prose space-y-8 text-base leading-8 text-[#B7B2C4]"
                      style={{ backgroundImage: RULED }}
                    >
                      {current.body.map((p, j) => (
                        <p key={j}>{p}</p>
                      ))}
                      {current.list && (
                        <ul>
                          {current.list.map((li, j) => (
                            <li key={j} className="flex items-start gap-3">
                              <span className="mt-[0.8rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[#C9A227]/70" />
                              <span>{li}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                </div>

                {/* Progress through the notebook */}
                <div className="flex items-center gap-4 border-t border-[#2E2938] px-5 py-3 sm:px-8">
                  <div
                    className="h-1 flex-1 overflow-hidden rounded-full bg-[#2E2938]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E0B93A] to-[#A9821E]"
                      style={{
                        width: `${((page + 1) / total) * 100}%`,
                        transition: "width 500ms cubic-bezier(.22,1,.36,1)",
                      }}
                    />
                  </div>
                  <span
                    className="text-sm tabular-nums text-[#9691A6]"
                    dir="ltr"
                  >
                    {fmt(page + 1)} / {fmt(total)}
                  </span>
                </div>
              </div>

              <p
                className="mt-6 text-center text-xs text-[#9691A6] transition-opacity duration-500"
                style={{ opacity: page === 0 ? 1 : 0 }}
                aria-hidden={page !== 0}
              >
                {t.hint}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
