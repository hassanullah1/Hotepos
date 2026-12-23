"use client";

import { useEffect, useRef, useState } from "react";
import {
  ShoppingBag,
  CreditCard,
  Check,
  Zap,
  Receipt,
  Wifi,
  ArrowRight,
} from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

/* ------------------------------------------------------------------ */
/* Demo data                                                           */
/* ------------------------------------------------------------------ */

const FOOD: { name: string; price: number }[][] = [
  [
    { name: "Margherita", price: 300 },
    { name: "Pepperoni", price: 350 },
  ],
  [
    { name: "Grilled Chicken", price: 400 },
    { name: "Chicken Tikka", price: 420 },
  ],
  [
    { name: "Coffee", price: 150 },
    { name: "Soda", price: 120 },
  ],
];

type Phase = "idle" | "ordering" | "paying" | "paid" | "taking";
type Item = { name: string; price: number };

const GOLD = "#C9A227";
const NAVY = "#0B1220";

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function AppShowcase({
  isRTL,
  ctaHref,
}: {
  isRTL?: boolean;
  /** Optional: show a call-to-action button that links here */
  ctaHref?: string;
}) {
  const t: any = useTranslation();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  const [phase, setPhase] = useState<Phase>("idle");
  const [items, setItems] = useState<Item[]>([]);
  const [showTotals, setShowTotals] = useState(false);
  const [orderNo, setOrderNo] = useState(1001);

  /* ---------- start / stop when the section is on screen ---------- */
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(node);
    return () => io.disconnect();
  }, []);

  /* ---------- the story, repeated while visible ---------- */
  useEffect(() => {
    if (!inView) return;
    let dead = false;
    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    (async () => {
      while (!dead) {
        setItems([]);
        setShowTotals(false);
        setOrderNo(1000 + Math.floor(Math.random() * 900));
        setPhase("ordering");
        await sleep(700);

        // 1) items land on the bill one by one
        const chosen: Item[] = [];
        for (const list of FOOD) {
          chosen.push(list[Math.floor(Math.random() * list.length)]);
          setItems([...chosen]);
          await sleep(750);
          if (dead) return;
        }
        setShowTotals(true);
        await sleep(900);
        if (dead) return;

        // 2) card taps
        setPhase("paying");
        await sleep(2600);
        if (dead) return;

        // 3) paid
        setPhase("paid");
        await sleep(2400);
        if (dead) return;

        // 4) bill leaves, loop again
        setPhase("taking");
        await sleep(1000);
      }
    })();

    return () => {
      dead = true;
    };
  }, [inView]);

  /* ---------- text (translations with friendly fallbacks) ---------- */
  const s = {
    title: t.showcaseTitle || "From order to paid, in seconds",
    subtitle:
      t.showcaseSubtitle ||
      "Add the items, tap a card, done. Your team spends less time at the counter and more time with guests.",
    paid: t.showcasePaid || "Paid",
    tap: t.showcaseTapCard || "Tap card to pay",
    cta: t.showcaseCta || "Start now",
  };

  const steps = [
    {
      Icon: ShoppingBag,
      label: t.showcaseStepOrder || "Add the order to the bill",
    },
    { Icon: CreditCard, label: t.showcaseStepPay || "Tap the card" },
    { Icon: Check, label: t.showcaseStepPaid || "Payment received" },
  ];

  const chips = [
    { Icon: Zap, label: t.showcaseChipFast || "Faster service" },
    { Icon: Receipt, label: t.showcaseChipReceipt || "Instant receipts" },
    { Icon: Wifi, label: t.showcaseChipContactless || "Contactless pay" },
  ];

  const activeStep =
    phase === "ordering"
      ? 0
      : phase === "paying"
        ? 1
        : phase === "paid" || phase === "taking"
          ? 3
          : -1;

  const subtotal = items.reduce((n, i) => n + i.price, 0);
  const extra = Math.round(subtotal * 0.15); // 5% tax + 10% service
  const grand = subtotal + extra;
  const isPaid = phase === "paid" || phase === "taking";
  const leaving = phase === "taking";

  /* ---------------------------------------------------------------- */

  return (
    <section
      ref={sectionRef}
      dir={isRTL ? "rtl" : "ltr"}
      className="relative overflow-hidden bg-[#F8F7F4] py-14 md:py-20"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -start-24 top-10 h-72 w-72 rounded-full opacity-40 blur-3xl"
        style={{ background: "rgba(201,162,39,0.25)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -end-24 bottom-0 h-72 w-72 rounded-full opacity-30 blur-3xl"
        style={{ background: "rgba(218,61,29,0.18)" }}
      />

      <div className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-4 lg:grid-cols-2 lg:gap-14">
        {/* ============ LEFT: bill + card ============ */}
        <div
          dir="ltr"
          aria-hidden="true"
          className="relative mx-auto h-[400px] w-full max-w-[400px] transition-all duration-700 ease-out"
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
          }}
        >
          {/* the bill */}
          <div
            className="absolute start-6 top-0 w-[250px] bg-[#FFFDF7] px-5 pb-6 pt-5 font-mono text-[12px] leading-[1.7] text-[#2b2b2b] transition-all duration-700 ease-out"
            style={{
              minHeight: 330,
              opacity: leaving ? 0 : 1,
              transform: leaving
                ? "translateY(-30px) rotate(-5deg)"
                : "rotate(-2deg)",
              boxShadow: "0 24px 40px -20px rgba(0,0,0,0.35)",
              clipPath:
                "polygon(0 0,100% 0,100% calc(100% - 6px),94% 100%,88% calc(100% - 6px),82% 100%,76% calc(100% - 6px),70% 100%,64% calc(100% - 6px),58% 100%,52% calc(100% - 6px),46% 100%,40% calc(100% - 6px),34% 100%,28% calc(100% - 6px),22% 100%,16% calc(100% - 6px),10% 100%,4% calc(100% - 6px),0 100%)",
            }}
          >
            <div className="text-center text-sm font-bold tracking-wide">
              FLAVOR KITCHEN
            </div>
            <div className="text-center text-[11px] text-slate-500">
              Order #{orderNo}
            </div>
            <div className="my-2 border-t border-dashed border-slate-400" />

            {items.map((it, i) => (
              <div
                key={`${it.name}-${i}`}
                className="sc-in flex justify-between gap-2"
              >
                <span>{it.name}</span>
                <span>{it.price} Af</span>
              </div>
            ))}

            {showTotals && (
              <div className="sc-in">
                <div className="my-2 border-t border-dashed border-slate-400" />
                <div className="flex justify-between text-slate-500">
                  <span>Tax + service</span>
                  <span>{extra} Af</span>
                </div>
                <div
                  className="mt-1 flex justify-between text-[15px] font-bold transition-colors duration-300"
                  style={{ color: isPaid ? "#15803D" : "#2b2b2b" }}
                >
                  <span>TOTAL</span>
                  <span>{grand} Af</span>
                </div>
                <div className="mt-3 text-center text-[11px] text-slate-500">
                  Thank you for dining
                </div>
              </div>
            )}

            {isPaid && (
              <div
                className="sc-stamp absolute start-1/2 top-[56%] rounded border-[3px] px-4 py-0.5 text-2xl font-extrabold uppercase tracking-widest"
                style={{
                  borderColor: "#D6402B",
                  color: "#D6402B",
                  background: "rgba(255,253,247,0.7)",
                  fontFamily: "system-ui, sans-serif",
                }}
              >
                {s.paid}
              </div>
            )}
          </div>

          {/* the bank card */}
          {(phase === "paying" || isPaid) && (
            <div
              className="absolute bottom-2 end-0 transition-opacity duration-700"
              style={{ opacity: leaving ? 0 : 1 }}
            >
              {/* contactless rings */}
              {phase === "paying" && (
                <>
                  <span className="sc-ring absolute start-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-400" />
                  <span
                    className="sc-ring absolute start-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-400"
                    style={{ animationDelay: "0.6s" }}
                  />
                </>
              )}

              <div className="sc-card relative">
                <div
                  className="relative h-[116px] w-[184px] overflow-hidden rounded-2xl p-4 shadow-2xl"
                  style={{
                    background:
                      "linear-gradient(135deg,#2A3A66 0%,#16213E 55%,#0B1220 100%)",
                    boxShadow: "0 24px 40px -16px rgba(11,18,32,0.6)",
                  }}
                >
                  {/* shine */}
                  <span
                    className="absolute -end-6 -top-10 h-40 w-16 rotate-[18deg] bg-white/10"
                    aria-hidden
                  />
                  {/* chip */}
                  <span className="absolute start-4 top-4 h-[22px] w-[30px] rounded-[5px] bg-gradient-to-br from-yellow-200 via-yellow-400 to-yellow-600" />
                  {/* contactless symbol */}
                  <Wifi
                    size={20}
                    className="absolute end-4 top-4 rotate-90 text-amber-300"
                  />
                  <div className="absolute bottom-4 start-4 text-left">
                    <div className="font-mono text-[13px] tracking-[0.16em] text-slate-100">
                      •••• 4821
                    </div>
                    <div className="mt-0.5 text-[9px] tracking-[0.2em] text-slate-400">
                      MELMAH PAY
                    </div>
                  </div>
                </div>

                {/* success badge */}
                {isPaid && (
                  <span className="sc-pop absolute -end-3 -top-3 flex h-9 w-9 items-center justify-center rounded-full bg-green-600 text-white shadow-lg ring-4 ring-[#F8F7F4]">
                    <Check size={18} strokeWidth={3} />
                  </span>
                )}
              </div>

              {phase === "paying" && (
                <p className="mt-2 text-center text-[11px] font-semibold text-amber-700">
                  {s.tap}
                </p>
              )}
            </div>
          )}
        </div>

        {/* ============ RIGHT: message ============ */}
        <div
          className="transition-all duration-700 ease-out"
          style={{
            opacity: inView ? 1 : 0,
            transform: inView ? "translateY(0)" : "translateY(20px)",
          }}
        >
          <h2
            className="font-serif text-3xl font-bold leading-tight sm:text-4xl"
            style={{ color: NAVY }}
          >
            {s.title}
          </h2>
          <p className="mt-3 max-w-[46ch] text-base leading-relaxed text-slate-600">
            {s.subtitle}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {chips.map(({ Icon, label }) => (
              <span
                key={label}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm"
              >
                <Icon size={14} color={GOLD} />
                {label}
              </span>
            ))}
          </div>

          <ol className="mt-7 space-y-1">
            {steps.map(({ Icon, label }, i) => {
              const done = activeStep > i;
              const active = activeStep === i;
              return (
                <li key={i} className="relative flex items-center gap-3 py-1.5">
                  {i < steps.length - 1 && (
                    <span
                      className="absolute top-[2.4rem] h-5 w-px bg-slate-200"
                      style={{ insetInlineStart: "1.05rem" }}
                    />
                  )}
                  <span
                    className="relative z-10 flex h-[2.1rem] w-[2.1rem] shrink-0 items-center justify-center rounded-full border transition-all duration-300"
                    style={{
                      background: done ? "#16A34A" : active ? GOLD : "#fff",
                      borderColor: done ? "#16A34A" : active ? GOLD : "#E2E8F0",
                      color: done || active ? "#fff" : "#94A3B8",
                      boxShadow: active
                        ? "0 0 0 4px rgba(201,162,39,0.22)"
                        : "none",
                    }}
                  >
                    {done ? (
                      <Check size={16} strokeWidth={3} />
                    ) : (
                      <Icon size={16} />
                    )}
                  </span>
                  <span
                    className="text-sm font-medium transition-colors duration-300"
                    style={{
                      color: active ? NAVY : done ? "#475569" : "#94A3B8",
                    }}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {ctaHref && (
            <a
              href={ctaHref}
              className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-amber-200"
              style={{ background: NAVY }}
            >
              {s.cta}
              <ArrowRight size={16} className="rtl:rotate-180" />
            </a>
          )}
        </div>
      </div>

      <style jsx global>{`
        @keyframes sc-in {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes sc-pop {
          0% {
            transform: scale(0.4);
            opacity: 0;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        @keyframes sc-card {
          0% {
            opacity: 0;
            transform: translate(70px, 50px) rotate(16deg);
          }
          55% {
            opacity: 1;
            transform: translate(-10px, -6px) rotate(-5deg);
          }
          100% {
            opacity: 1;
            transform: translate(0, 0) rotate(-4deg);
          }
        }
        @keyframes sc-ring {
          0% {
            opacity: 0.7;
            transform: translate(-50%, -50%) scale(0.6);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(2.2);
          }
        }
        @keyframes sc-stamp {
          0% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(-14deg) scale(2);
          }
          60% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(-14deg) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(-14deg) scale(1);
          }
        }
        .sc-in {
          animation: sc-in 0.35s ease-out both;
        }
        .sc-pop {
          animation: sc-pop 0.35s cubic-bezier(0.2, 1.4, 0.4, 1) both;
        }
        .sc-card {
          animation: sc-card 0.9s ease-out both;
        }
        .sc-ring {
          animation: sc-ring 1.4s ease-out infinite;
        }
        .sc-stamp {
          animation: sc-stamp 0.45s cubic-bezier(0.2, 1.2, 0.4, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .sc-in,
          .sc-pop,
          .sc-card,
          .sc-ring,
          .sc-stamp {
            animation: none !important;
          }
        }
      `}</style>
    </section>
  );
}
