// app/policy/page.js
"use client";

import { Fragment, useEffect, useState } from "react";
import { ShieldCheck, Check } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import LoadingScreen from "@/components/LoadingScreen";
import { fraunces as displayFont } from "@/app/fonts/fraunces";

/* TODO: replace with real values, and have a lawyer review */
const CONTACT_EMAIL = "info@melmah.app";
const UPDATED = { y: 2026, m: 11, d: 23 };

const policyText = {
  en: {
    loading: "Loading…",
    title: "Privacy & data policy",
    subtitle:
      "Plain answers about what Melmah collects, why we collect it, and what you can do about it.",
    updatedLabel: "Last updated",
    summaryTitle: "In short",
    summary: [
      "Your restaurant's orders, menu and sales belong to you.",
      "We never sell your data or your customers' data.",
      "You can ask us to delete your data whenever you want.",
    ],
    tocLabel: "On this page",
    contactLabel: "Questions? Contact us at",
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
  },
  ps: {
    loading: "بارول…",
    title: "د محرمیت او معلوماتو پالیسي",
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
    contactLabel: "پوښتنې لرئ؟ موږ سره اړیکه ونیسئ:",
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
  },
  prs: {
    loading: "در حال بارگذاری…",
    title: "پالیسی حریم خصوصی و داده‌ها",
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
    contactLabel: "سوالی دارید؟ با ما تماس بگیرید:",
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
      {
        id: "changes",
        title: "تغییرات این پالیسی",
        body: [
          "اگر این پالیسی را به شکل مهمی تغییر دهیم، پیش از آغاز تغییر در میلمه یا از طریق پیام به شما اطلاع می‌دهیم. تاریخ بالای صفحه همیشه آخرین نسخه را نشان می‌دهد.",
        ],
      },
    ],
  },
};

// Writes text on screen one word at a time.
function Typed({ text, delay = 0, step = 60, hold = false }) {
  return text.split(" ").map((w, i) => (
    <Fragment key={i}>
      <span
        className={hold ? "tw-hold" : "tw"}
        style={
          hold ? { opacity: 0 } : { animationDelay: `${delay + i * step}ms` }
        }
      >
        {w}
      </span>{" "}
    </Fragment>
  ));
}

const REDUCED = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Types a section's text letter by letter, like a person writing:
// uneven speed, longer pauses at punctuation and between paragraphs,
// and a blinking cursor. The full text is always laid out (just hidden),
// so nothing jumps while it is being written.
function SectionText({ body, list, play }) {
  const items = [
    ...body.map((text) => ({ text, kind: "p" })),
    ...(list || []).map((text) => ({ text, kind: "li" })),
  ];
  const chars = items.map((it) => Array.from(it.text));
  const ends = [];
  chars.reduce((sum, c) => {
    ends.push(sum + c.length);
    return sum + c.length;
  }, 0);
  const total = ends[ends.length - 1] || 0;

  const [pos, setPos] = useState(0);
  const [caret, setCaret] = useState(false);

  useEffect(() => {
    if (REDUCED()) {
      setPos(total);
      return;
    }
    let timer;
    if (!play) {
      // Let the section fade out first, then clear it so it can be written again.
      timer = setTimeout(() => {
        setPos(0);
        setCaret(false);
      }, 700);
      return () => clearTimeout(timer);
    }
    const flat = chars.flat();
    let k = 0;
    setPos(0);
    setCaret(true);
    const tick = () => {
      if (k >= total) {
        timer = setTimeout(() => setCaret(false), 1200);
        return;
      }
      // Write a few letters at a time; stop exactly at the end of a paragraph.
      let next = Math.min(total, k + 2 + Math.floor(Math.random() * 3));
      const stop = ends.find((e) => e > k && e < next);
      if (stop) next = stop;
      const chunk = flat.slice(k, next);
      k = next;
      setPos(k);
      let d = 8 + Math.random() * 8;
      if (chunk.some((c) => ".!?:؟۔".includes(c))) d += 45;
      else if (chunk.some((c) => ",;،؛".includes(c))) d += 22;
      if (ends.includes(k)) d += 90;
      timer = setTimeout(tick, d);
    };
    timer = setTimeout(tick, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [play, total]);

  const current = Math.max(
    0,
    ends.findIndex((e) => pos < e),
  );
  const lastIdx = pos >= total ? items.length - 1 : current;

  const renderItem = (it, idx) => {
    const start = idx === 0 ? 0 : ends[idx - 1];
    const vc = Math.min(chars[idx].length, Math.max(0, pos - start));
    const showCaret = caret && pos > 0 && idx === lastIdx;
    return (
      <>
        <span className="sr-only">{it.text}</span>
        <span aria-hidden="true">{chars[idx].slice(0, vc).join("")}</span>
        {showCaret && <span className="caret" aria-hidden="true" />}
        <span aria-hidden="true" style={{ opacity: 0 }}>
          {chars[idx].slice(vc).join("")}
        </span>
      </>
    );
  };

  const bodyCount = body.length;
  return (
    <div className="mt-5 space-y-5 text-lg leading-9">
      {items.slice(0, bodyCount).map((it, idx) => (
        <p key={idx}>{renderItem(it, idx)}</p>
      ))}
      {list && (
        <ul className="space-y-3">
          {items.slice(bodyCount).map((it, k) => {
            const idx = bodyCount + k;
            const started = pos > (idx === 0 ? 0 : ends[idx - 1]);
            return (
              <li key={idx} className="flex items-start gap-3">
                <span
                  className="mt-3.5 h-2 w-2 shrink-0 rounded-full bg-[var(--p-acc)] transition-opacity duration-300"
                  style={{ opacity: started || REDUCED() ? 1 : 0 }}
                />
                <span>{renderItem(it, idx)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default function PolicyPage() {
  const { language } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [active, setActive] = useState("");
  const [focus, setFocus] = useState("");

  useEffect(() => setMounted(true), []);

  const lang = policyText[language] ? language : "en";
  const t = policyText[lang];
  const isRTL = lang === "ps" || lang === "prs";
  const numLocale = lang === "en" ? "en-US" : "fa-AF";
  const fmt = (n) => n.toLocaleString(numLocale);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", isRTL ? "rtl" : "ltr");
  }, [lang, mounted, isRTL]);

  // The section nearest the middle of the screen is the one being read.
  useEffect(() => {
    if (!mounted) return;
    const els = t.sections
      .map((x) => document.getElementById(x.id))
      .filter(Boolean);
    const onScroll = () => {
      const mid = window.innerHeight / 2;
      let best = "";
      let bestDist = Infinity;
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        const dist =
          r.top <= mid && r.bottom >= mid
            ? 0
            : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
        if (dist < bestDist) {
          bestDist = dist;
          best = el.id;
        }
      });
      setActive(best);
      setFocus(best && bestDist < window.innerHeight * 0.4 ? best : "");
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [mounted, t]);

  // Fade sections in the first time they scroll into view.
  useEffect(() => {
    if (!mounted) return;
    const els = document.querySelectorAll(".policy-root .reveal");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [mounted]);

  if (!mounted) {
    return <LoadingScreen text={policyText.en.loading} fullScreen />;
  }

  const date = new Date(UPDATED.y, UPDATED.m - 1, UPDATED.d).toLocaleDateString(
    numLocale,
    { year: "numeric", month: "long", day: "numeric" },
  );

  // Timeline for the "writing" animation on load (milliseconds).
  const wc = (x) => x.split(" ").length;
  const T_STEP = 110;
  const S_STEP = 45;
  const titleAt = 250;
  const subAt = titleAt + wc(t.title) * T_STEP + 150;
  const dateAt = subAt + wc(t.subtitle) * S_STEP + 100;
  const sumAt = dateAt + 250;
  const itemAt = (i) =>
    sumAt + t.summary.slice(0, i).reduce((n, x) => n + wc(x) * S_STEP + 200, 0);

  return (
    <div
      className={`${displayFont.variable} min-h-screen policy-root bg-[var(--p-bg)] text-[var(--p-text)]`}
    >
      <style>{`
        .policy-root{
          --p-bg:#ffffff; --p-text:#334155; --p-head:#0f172a; --p-faint:#64748b;
          --p-line:#e2e8f0; --p-acc:#d97706; --p-link:#b45309;
          --p-box:#fffbeb; --p-box-line:#fde68a;
          --p-card:#ffffff; --p-shadow:rgba(15,23,42,.18);
        }
        .dark .policy-root{
          --p-bg:#15121C; --p-text:#B7B2C4; --p-head:#F0EAE2; --p-faint:#9691A6;
          --p-line:#2E2938; --p-acc:#C9A227; --p-link:#E0B93A;
          --p-box:rgba(201,162,39,.10); --p-box-line:rgba(201,162,39,.30);
          --p-card:#1E1B26; --p-shadow:rgba(0,0,0,.6);
        }
        .reveal{opacity:0;transform:translateY(18px);transition:opacity .6s cubic-bezier(.22,1,.36,1),transform .6s cubic-bezier(.22,1,.36,1)}
        .reveal.in{opacity:1;transform:none}
        .reveal .line{opacity:0;transform:translateY(12px);transition:opacity .7s cubic-bezier(.22,1,.36,1),transform .7s cubic-bezier(.22,1,.36,1);transition-delay:calc(var(--d,0) * 90ms + 150ms)}
        .reveal.in .line{opacity:1;transform:none}
        @keyframes p-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        @keyframes p-pop{0%{opacity:0;transform:scale(.4)}70%{transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}
        @keyframes p-word{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes p-blink{0%,49%{opacity:1}50%,100%{opacity:0}}
        .caret{position:relative;display:inline-block;width:0;height:1em}
        .caret::after{content:"";position:absolute;inset-inline-start:1px;top:-.1em;width:2px;height:1.2em;border-radius:1px;background:var(--p-acc);animation:p-blink 1s steps(1) infinite}
        .tw{display:inline-block;animation:p-word .45s cubic-bezier(.22,1,.36,1) both}
        .rise{animation:p-rise .7s cubic-bezier(.22,1,.36,1) both}
        .pop{animation:p-pop .5s cubic-bezier(.22,1,.36,1) both}
        @media (prefers-reduced-motion: no-preference){html{scroll-behavior:smooth}}
        @media (prefers-reduced-motion: reduce){
          .caret::after{animation:none}
          .reveal{opacity:1;transform:none;transition:none}
          .reveal .line{opacity:1;transform:none;transition:none}
          .rise,.pop,.tw{animation:none}
        }
      `}</style>
      <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
        {/* Header */}
        <header className="max-w-2xl">
          <span
            className="pop mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--p-box-line)] bg-[var(--p-box)] text-[var(--p-acc)]"
            aria-hidden="true"
          >
            <ShieldCheck size={24} />
          </span>
          <h1
            className="text-4xl font-medium tracking-tight text-[var(--p-head)] sm:text-5xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            <Typed text={t.title} delay={titleAt} step={T_STEP} />
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-[var(--p-text)]">
            <Typed text={t.subtitle} delay={subAt} step={S_STEP} />
          </p>
          <p
            className="rise mt-4 text-sm text-[var(--p-faint)]"
            style={{ animationDelay: `${dateAt}ms` }}
          >
            {t.updatedLabel}: <time>{date}</time>
          </p>
        </header>

        {/* Summary */}
        <aside
          className="rise mt-10 rounded-2xl border border-[var(--p-box-line)] bg-[var(--p-box)] p-6"
          style={{ animationDelay: `${sumAt}ms` }}
        >
          <h2 className="text-base font-semibold text-[var(--p-head)]">
            {t.summaryTitle}
          </h2>
          <ul className="mt-3 space-y-2">
            {t.summary.map((item, i) => (
              <li key={i} className="flex items-start gap-3 leading-relaxed">
                <span
                  className="pop mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--p-acc)] text-white"
                  style={{ animationDelay: `${itemAt(i)}ms` }}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
                <span>
                  <Typed text={item} delay={itemAt(i)} step={S_STEP} />
                </span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Content */}
        <div className="mt-14 grid gap-10 lg:grid-cols-[14rem_1fr] lg:gap-16">
          <nav aria-label={t.tocLabel} className="hidden lg:block">
            <div className="sticky top-8">
              <p className="mb-3 text-sm font-semibold text-[var(--p-head)]">
                {t.tocLabel}
              </p>
              <ol className="space-y-1 border-s border-[var(--p-line)]">
                {t.sections.map((s, i) => {
                  const on = active === s.id;
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        aria-current={on ? "true" : undefined}
                        className={`-ms-px block border-s-2 py-1.5 text-sm transition-all duration-200 ${on ? "ps-5" : "ps-4"} focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--p-acc)] ${
                          on
                            ? "border-[var(--p-acc)] font-medium text-[var(--p-head)]"
                            : "border-transparent text-[var(--p-faint)] hover:text-[var(--p-head)]"
                        }`}
                      >
                        {fmt(i + 1)}. {s.title}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </nav>

          <article className="min-w-0 max-w-3xl space-y-20">
            {t.sections.map((s, i) => {
              const isOn = active ? active === s.id : i === 0;
              const on = focus === s.id;
              return (
                <section
                  key={s.id}
                  id={s.id}
                  className={`scroll-mt-8 transition-all duration-500 ease-out motion-reduce:transition-none ${
                    isOn ? "scale-[1.1] opacity-100" : "scale-95 opacity-10"
                  }`}
                  style={{
                    transformOrigin: isRTL ? "right center" : "left center",
                  }}
                >
                  <h2
                    className="flex items-center gap-4 text-3xl font-medium leading-tight text-[var(--p-head)]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--p-box-line)] bg-[var(--p-box)] text-base font-semibold text-[var(--p-link)]">
                      {fmt(i + 1)}
                    </span>
                    <span>{s.title}</span>
                  </h2>
                  <SectionText body={s.body} list={s.list} play={on} />
                </section>
              );
            })}

            <p className="border-t border-[var(--p-line)] pt-8 text-sm text-[var(--p-faint)]">
              {t.contactLabel}{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-[var(--p-link)] underline underline-offset-2"
                dir="ltr"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}
