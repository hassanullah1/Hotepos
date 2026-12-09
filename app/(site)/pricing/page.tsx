"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Building2,
  MonitorSmartphone,
  Sparkles,
  Crown,
  Zap,
  Store,
  Rocket,
  Gem,
  Infinity as InfinityIcon,
  ShoppingBag,
  BedDouble,
  ChefHat,
  Package,
  Users,
  Wallet,
  BarChart3,
  Contact,
  CalendarCheck,
  ShieldCheck,
  Layers,
  Globe,
} from "lucide-react";
import { fraunces as displayFont } from "@/app/fonts/fraunces";
import { useTranslation } from "@/hooks/useTranslation";

const PLANS_ENDPOINT = "/api/public/subscription-plans";

const TIER_ICONS = [Store, Building2, Zap, Rocket, Crown, Gem];

const SECTION_ICONS: Record<string, any> = {
  pos: ShoppingBag,
  online_order: ShoppingBag,
  rooms: BedDouble,
  kitchen: ChefHat,
  inventory: Package,
  payroll: Users,
  staffs: Users,
  expenses: Wallet,
  reports: BarChart3,
  online: Globe,
  customers: Contact,
  attendance: CalendarCheck,
  security: ShieldCheck,
};
const getSectionIcon = (key: string) => SECTION_ICONS[key] ?? Sparkles;

const isNil = (v: unknown) => v === null || v === undefined;

/* ---------- hooks ---------- */

function useCountUp(value: number, duration = 900) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (isNil(value)) return undefined;
    const start = prevRef.current ?? 0;
    const end = value;
    const startTime = performance.now();

    function tick(now: number) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + (end - start) * eased);
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
      else prevRef.current = end;
    }
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value, duration]);

  return display;
}

function useIsRTL() {
  const [isRTL, setIsRTL] = useState(false);
  useEffect(() => {
    const read = () =>
      setIsRTL(document.documentElement.getAttribute("dir") === "rtl");
    read();
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["dir", "lang"],
    });
    return () => observer.disconnect();
  }, []);
  return isRTL;
}

/* ---------- small pieces ---------- */

function AnimatedPrice({ value }: { value: number }) {
  const animated = useCountUp(value ?? 0);
  return <>{Math.round(animated).toLocaleString()}</>;
}

function Meter({
  icon: Icon,
  label,
  value,
  max,
  visible,
  delay,
}: {
  icon: any;
  label: string;
  value: number | null;
  max: number;
  visible: boolean;
  delay: number;
}) {
  const unlimited = isNil(value);
  const pct = unlimited
    ? 100
    : Math.max(8, Math.round(((value as number) / max) * 100));
  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-[var(--p-text)]">
        <Icon size={14} className="shrink-0 text-[var(--p-acc)]" />
        <span className="flex-1">{label}</span>
        {unlimited && (
          <InfinityIcon size={15} className="text-[var(--p-acc2)]" />
        )}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--p-chip)]">
        <div
          className={
            "h-full rounded-full transition-[width] duration-1000 ease-out " +
            (unlimited
              ? "meter-unlimited"
              : "bg-gradient-to-r from-[var(--p-acc3)] to-[var(--p-acc2)]")
          }
          style={{
            width: visible ? `${pct}%` : "0%",
            transitionDelay: `${delay}ms`,
          }}
        />
      </div>
    </div>
  );
}

function PlanCTA({
  plan,
  featured,
  t,
}: {
  plan: any;
  featured: boolean;
  t: any;
}) {
  const isCustom = isNil(plan.price_monthly);
  const href = isCustom
    ? "/contact"
    : `/signup?plan=${encodeURIComponent(plan.id)}`;
  return (
    <Link
      href={href}
      className={
        "inline-flex w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-acc2)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--p-card)] " +
        (featured
          ? "bg-gradient-to-r from-[var(--p-btn1)] to-[var(--p-btn2)] text-[#1D1707] shadow-lg hover:shadow-xl"
          : "border border-[var(--p-line2)] text-[var(--p-head)] hover:border-[var(--p-acc)] hover:bg-[var(--p-accsoft)] hover:text-[var(--p-acc)]")
      }
    >
      {isCustom ? t.pricingTalkToSales : t.pricingGetStarted}
    </Link>
  );
}

/* ---------- plan card ---------- */

function PlanCard({
  plan,
  index,
  featured,
  mounted,
  maxes,
  t,
  isRTL,
  widthClass,
}: {
  plan: any;
  index: number;
  featured: boolean;
  mounted: boolean;
  maxes: { branches: number; pos: number };
  t: any;
  isRTL: boolean;
  widthClass: string;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const Icon = TIER_ICONS[index % TIER_ICONS.length];
  const hasPrice = !isNil(plan.price_monthly);

  const sections: any[] = Array.isArray(plan.sections) ? plan.sections : [];
  const delay = Math.min(index, 8) * 90;

  const branchLabel = isNil(plan.max_branches)
    ? t.pricingBranchesUnlimited
    : plan.max_branches === 1
      ? t.pricingBranchesSingular
      : t.pricingBranchesPlural.replace("{count}", plan.max_branches);

  const posLabel = isNil(plan.max_pos_devices)
    ? t.pricingPosUnlimited
    : plan.max_pos_devices === 1
      ? t.pricingPosSingular
      : t.pricingPosPlural.replace("{count}", plan.max_pos_devices);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  const featureRow = (key: string, Ico: any, label: string) => (
    <li
      key={key}
      className="flex items-center gap-2.5 text-sm text-[var(--p-text)]"
    >
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[var(--p-accsoft)] text-[var(--p-acc)]">
        <Ico size={12} />
      </span>
      <span className="truncate">{label}</span>
    </li>
  );

  return (
    <div
      className={`${widthClass} transition-all duration-700 ease-out ${
        mounted ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
      }`}
      style={{ transitionDelay: mounted ? `${delay}ms` : "0ms" }}
    >
      <div
        ref={cardRef}
        onMouseMove={onMove}
        className={
          "plan-card group relative h-full overflow-hidden rounded-[22px] p-px " +
          (featured ? "featured-shadow" : "")
        }
      >
        {featured ? (
          <div className="spin-border pointer-events-none absolute inset-0" />
        ) : (
          <div className="pointer-events-none absolute inset-0 bg-[var(--p-line)] transition-colors duration-300 group-hover:bg-[var(--p-accline)]" />
        )}

        <div className="relative flex h-full flex-col rounded-[21px] bg-[var(--p-card)] p-6">
          <div className="spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

          {featured && (
            <span className="absolute top-4 end-4 inline-flex items-center gap-1 rounded-full bg-[var(--p-accsoft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--p-acc)]">
              <Sparkles size={11} className="sparkle-spin" />
              {t.pricingMostPopular}
            </span>
          )}

          <div className="relative flex items-center gap-3">
            <div
              className={
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
                (featured
                  ? "bg-gradient-to-br from-[var(--p-btn1)] to-[var(--p-btn2)] text-[#1D1707]"
                  : "bg-[var(--p-chip)] text-[var(--p-acc)]")
              }
            >
              <Icon size={19} />
            </div>
            <h3
              className="text-xl font-semibold text-[var(--p-head)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {plan.name}
            </h3>
          </div>

          {plan.description && (
            <p className="relative mt-3 min-h-[2.75rem] text-sm leading-relaxed text-[var(--p-faint)]">
              {plan.description}
            </p>
          )}

          <div className="relative mt-5 flex items-baseline gap-1">
            {hasPrice ? (
              <>
                <span className="text-2xl font-semibold text-[var(--p-acc)]">
                  ؋
                </span>
                <span
                  className="text-5xl font-bold tabular-nums tracking-tight text-[var(--p-head)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {mounted ? (
                    <AnimatedPrice value={Number(plan.price_monthly)} />
                  ) : (
                    0
                  )}
                </span>
                <span className="text-sm font-medium text-[var(--p-mute)]">
                  /mo
                </span>
              </>
            ) : (
              <span
                className={
                  "text-4xl font-semibold text-[var(--p-head)] " +
                  (isRTL ? "not-italic" : "italic")
                }
                style={{ fontFamily: "var(--font-display)" }}
              >
                Custom
              </span>
            )}
          </div>

          <div className="relative mt-5">
            <PlanCTA plan={plan} featured={featured} t={t} />
          </div>

          <div className="relative mt-6 space-y-4 rounded-xl bg-[var(--p-inset)] p-4">
            <Meter
              icon={Building2}
              label={branchLabel}
              value={plan.max_branches}
              max={maxes.branches}
              visible={mounted}
              delay={delay + 300}
            />
            <Meter
              icon={MonitorSmartphone}
              label={posLabel}
              value={plan.max_pos_devices}
              max={maxes.pos}
              visible={mounted}
              delay={delay + 380}
            />
          </div>

          <div className="relative mt-5 flex-1">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--p-mute)]">
              {t.pricingIncludes || "Includes"}
            </p>
            <ul className="space-y-2">
              {featureRow(
                "basic",
                Layers,
                t.pricingBasicFeatures || "Basic Features",
              )}
              {featureRow(
                "online-features",
                Globe,
                t.pricingOnlineFeatures || "Online Features",
              )}
              {sections.map((section: any) =>
                featureRow(
                  section.key,
                  getSectionIcon(section.key),
                  t[section.name] || section.name,
                ),
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- page ---------- */

function widthFor(count: number) {
  const base = "w-full sm:w-[calc(50%-12px)]";
  if (count <= 3) return `${base} lg:w-[calc(33.333%-16px)]`;
  if (count === 4 || count >= 7)
    return `${base} lg:w-[calc(33.333%-16px)] xl:w-[calc(25%-18px)]`;
  return `${base} lg:w-[calc(33.333%-16px)]`;
}

export default function PricingPage() {
  const t = useTranslation();
  const isRTL = useIsRTL();
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);
  const tRef = useRef(t);
  tRef.current = t;

  useEffect(() => {
    let cancelled = false;
    async function loadPlans() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(PLANS_ENDPOINT, { cache: "no-store" });
        if (!res.ok) throw new Error(tRef.current.pricingErrorLoad);
        const data = await res.json();
        if (!cancelled) {
          const active = (data.plans || []).filter(
            (p: any) => p.is_active !== false,
          );
          active.sort((a: any, b: any) => {
            if (isNil(a.price_monthly)) return isNil(b.price_monthly) ? 0 : 1;
            if (isNil(b.price_monthly)) return -1;
            return Number(a.price_monthly) - Number(b.price_monthly);
          });
          setPlans(active);
          requestAnimationFrame(() => setMounted(true));
        }
      } catch (err: any) {
        if (!cancelled) setError(err.message || tRef.current.pricingErrorLoad);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadPlans();
    return () => {
      cancelled = true;
    };
  }, []);

  const featuredId = useMemo(() => {
    if (!plans.length) return null;
    const flagged = plans.find((p) => p.is_popular);
    if (flagged) return flagged.id;
    return plans[Math.floor((plans.length - 1) / 2)]?.id ?? null;
  }, [plans]);

  const maxes = useMemo(() => {
    const max = (key: "max_branches" | "max_pos_devices") =>
      Math.max(
        1,
        ...plans
          .map((p) => p[key])
          .filter((v) => !isNil(v))
          .map(Number),
      );
    return { branches: max("max_branches"), pos: max("max_pos_devices") };
  }, [plans]);

  const widthClass = widthFor(loading ? 4 : plans.length);

  return (
    <div
      className={`${displayFont.variable} pricing-root relative min-h-screen overflow-hidden bg-[var(--p-bg)]`}
    >
      {/* Soft gradient mesh background (adapts to light / dark) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[44rem] overflow-hidden"
      >
        <div
          className="blob-a absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: "var(--p-blob1)" }}
        />
        <div
          className="blob-b absolute top-10 -right-24 h-[28rem] w-[28rem] rounded-full blur-3xl"
          style={{ background: "var(--p-blob2)" }}
        />
        <div
          className="blob-c absolute top-56 left-1/3 h-72 w-72 rounded-full blur-3xl"
          style={{ background: "var(--p-blob3)" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--p-bg)]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1
            className="mt-5 text-xl font-medium tracking-tight text-[var(--p-head)] sm:text-2xl"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.pricingTitleBefore}{" "}
            <span
              className={
                "text-[var(--p-acc)] " + (isRTL ? "not-italic" : "italic")
              }
            >
              {t.pricingTitleHighlight}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-md text-base text-[var(--p-text)]">
            {t.pricingSubtitle}
          </p>
        </div>

        {error && (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#E5484D]/50 bg-[#E5484D]/10 px-4 py-3 text-center text-sm text-[var(--p-err)]">
            {error}. {t.pricingReload}
          </div>
        )}

        <div className="mt-16 flex flex-wrap justify-center gap-6">
          {loading ? (
            [0, 1, 2, 3].map((i) => (
              <div key={i} className={widthClass}>
                <div className="h-[520px] animate-pulse rounded-[22px] border border-[var(--p-line)] bg-[var(--p-card)] p-6">
                  <div className="h-10 w-10 rounded-xl bg-[var(--p-chip)]" />
                  <div className="mt-5 h-4 w-28 rounded bg-[var(--p-chip)]" />
                  <div className="mt-8 h-12 w-32 rounded bg-[var(--p-chip)]" />
                  <div className="mt-6 h-11 w-full rounded-xl bg-[var(--p-chip)]" />
                  <div className="mt-6 h-20 rounded-xl bg-[var(--p-inset)]" />
                  <div className="mt-5 space-y-2">
                    <div className="h-4 w-full rounded bg-[var(--p-chip)]" />
                    <div className="h-4 w-5/6 rounded bg-[var(--p-chip)]" />
                    <div className="h-4 w-2/3 rounded bg-[var(--p-chip)]" />
                  </div>
                </div>
              </div>
            ))
          ) : plans.length === 0 ? (
            <div className="w-full rounded-2xl border border-[var(--p-line)] bg-[var(--p-card)] py-16 text-center text-sm text-[var(--p-faint)]">
              {t.pricingNoPlans}
            </div>
          ) : (
            plans.map((plan, idx) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                index={idx}
                featured={plan.id === featuredId}
                mounted={mounted}
                maxes={maxes}
                t={t}
                isRTL={isRTL}
                widthClass={widthClass}
              />
            ))
          )}
        </div>

        <p className="mx-auto mt-14 max-w-md text-center text-xs text-[var(--p-mute)]">
          {t.pricingNote}
        </p>
      </div>

      <style jsx global>{`
        /* ---------- Light theme (default) ---------- */
        .pricing-root {
          --p-bg: #f8fafc;
          --p-card: #ffffff;
          --p-inset: #f1f5f9;
          --p-chip: #e2e8f0;
          --p-line: #e2e8f0;
          --p-line2: #cbd5e1;
          --p-head: #0f172a;
          --p-text: #475569;
          --p-faint: #64748b;
          --p-mute: #64748b;
          --p-acc: #b45309;
          --p-acc2: #d97706;
          --p-acc3: #b45309;
          --p-btn1: #fbbf24;
          --p-btn2: #f59e0b;
          --p-accsoft: rgba(217, 119, 6, 0.1);
          --p-accline: rgba(217, 119, 6, 0.4);
          --p-glow: rgba(217, 119, 6, 0.14);
          --p-err: #b91c1c;
          --p-feat-shadow: rgba(217, 119, 6, 0.22);
          --p-blob1: rgba(245, 158, 11, 0.2);
          --p-blob2: rgba(124, 77, 219, 0.12);
          --p-blob3: rgba(251, 191, 36, 0.14);
        }

        /* ---------- Dark theme ---------- */
        .dark .pricing-root {
          --p-bg: #15121c;
          --p-card: #1b1823;
          --p-inset: #15121c;
          --p-chip: #2a2534;
          --p-line: #2e2938;
          --p-line2: #3a3347;
          --p-head: #f0eae2;
          --p-text: #b7b2c4;
          --p-faint: #9691a6;
          --p-mute: #6e687a;
          --p-acc: #c9a227;
          --p-acc2: #e0b93a;
          --p-acc3: #a9821e;
          --p-btn1: #e0b93a;
          --p-btn2: #c9a227;
          --p-accsoft: rgba(201, 162, 39, 0.12);
          --p-accline: rgba(201, 162, 39, 0.5);
          --p-glow: rgba(201, 162, 39, 0.13);
          --p-err: #ff9b9e;
          --p-feat-shadow: rgba(201, 162, 39, 0.2);
          --p-blob1: rgba(201, 162, 39, 0.1);
          --p-blob2: rgba(139, 92, 246, 0.1);
          --p-blob3: rgba(224, 185, 58, 0.08);
        }

        .featured-shadow {
          box-shadow: 0 25px 50px -12px var(--p-feat-shadow);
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
        .blob-a {
          animation: drift-a 9s ease-in-out infinite;
        }
        .blob-b {
          animation: drift-b 11s ease-in-out infinite;
        }
        .blob-c {
          animation: drift-c 13s ease-in-out infinite;
        }

        @keyframes sparkle-turn {
          0%,
          100% {
            transform: rotate(0deg);
          }
          50% {
            transform: rotate(20deg);
          }
        }
        .sparkle-spin {
          animation: sparkle-turn 1.8s ease-in-out infinite;
        }

        @property --angle {
          syntax: "<angle>";
          initial-value: 0deg;
          inherits: false;
        }
        @keyframes spin-border {
          to {
            --angle: 360deg;
          }
        }
        .spin-border {
          background: conic-gradient(
            from var(--angle),
            var(--p-line) 0deg,
            var(--p-line) 230deg,
            var(--p-acc2) 300deg,
            var(--p-line) 360deg
          );
          animation: spin-border 6s linear infinite;
        }

        .plan-card .spotlight {
          background: radial-gradient(
            320px circle at var(--mx, 50%) var(--my, 0%),
            var(--p-glow),
            transparent 65%
          );
        }

        .meter-unlimited {
          background: repeating-linear-gradient(
            -45deg,
            var(--p-acc2) 0 6px,
            var(--p-acc3) 6px 12px
          );
        }

        @media (prefers-reduced-motion: reduce) {
          .blob-a,
          .blob-b,
          .blob-c,
          .sparkle-spin,
          .spin-border {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
