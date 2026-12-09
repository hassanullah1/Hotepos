// app/components/HeaderClient.jsx
"use client";
import { useTheme } from "next-themes";
import { useLanguage } from "@/context/LanguageContext";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";

import {
  Moon,
  Sun,
  Globe,
  ChevronDown,
  Menu,
  X,
  Check,
  Home,
  Info,
  Book,
  Tag,
  Contact,
  User as UserIcon,
  LogIn,
  LogOut,
  Receipt,
  ShieldCheck,
} from "lucide-react";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "ps", label: "پښتو", flag: "🇦🇫" },
  { code: "prs", label: "دری", flag: "🇦🇫" },
];

export default function HeaderClient() {
  const { theme, setTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const [mounted, setMounted] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Buyer session
  const [buyer, setBuyer] = useState(null);
  const [buyerLoaded, setBuyerLoaded] = useState(false);

  const desktopLangRef = useRef(null);
  const mobileLangRef = useRef(null);
  const desktopAccountRef = useRef(null);

  useEffect(() => setMounted(true), []);

  // ---------- Load buyer session ----------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/buyer/auth/me", {
          credentials: "same-origin",
        });
        const data = await res.json();
        if (!cancelled) setBuyer(data?.user || null);
      } catch {
        if (!cancelled) setBuyer(null);
      } finally {
        if (!cancelled) setBuyerLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [pathname]); // refresh on route change (e.g. after login redirect)

  // ---------- Close dropdowns on outside click ----------
  useEffect(() => {
    function handleClick(e) {
      const insideLang =
        desktopLangRef.current?.contains(e.target) ||
        mobileLangRef.current?.contains(e.target);
      if (!insideLang) setIsLangOpen(false);

      const insideAccount = desktopAccountRef.current?.contains(e.target);
      if (!insideAccount) setIsAccountOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  // ---------- Escape closes everything ----------
  useEffect(() => {
    function handleKey(e) {
      if (e.key === "Escape") {
        setIsLangOpen(false);
        setIsMobileMenuOpen(false);
        setIsAccountOpen(false);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  // ---------- Scroll shadow ----------
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // ---------- Lock body scroll while drawer is open ----------
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  async function handleBuyerLogout() {
    try {
      await fetch("/api/buyer/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      /* ignore */
    }
    setBuyer(null);
    setIsAccountOpen(false);
    setIsMobileMenuOpen(false);
    router.push("/");
    router.refresh();
  }

  if (!mounted) return null;

  const currentLang = LANGUAGES.find((l) => l.code === language);
  const isDark = theme === "dark";
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const navLinks = [
    { href: "/", label: t("home"), icon: Home },
    { href: "/pricing", label: t("pricing"), icon: Tag },
    { href: "/tutorials", label: t("tutorials"), icon: Book },
    { href: "/about", label: t("about"), icon: Info },
    { href: "/policy", label: t("policy"), icon: ShieldCheck },
    { href: "/contact", label: t("contact"), icon: Contact },
  ];

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  // Shared classes
  const ring =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--h-accline)]";
  const popClass =
    "absolute end-0 z-50 mt-2 overflow-hidden rounded-2xl border border-[var(--h-line)] bg-[var(--h-pop)] shadow-[0_25px_50px_-12px_var(--h-shadow2)] backdrop-blur-md animate-in fade-in zoom-in-95 duration-150";

  // ---------- Language dropdown ----------
  const LangMenu = ({ compact }) => (
    <div role="listbox" className={`${popClass} ${compact ? "w-40" : "w-48"}`}>
      {LANGUAGES.map((lang) => {
        const active = language === lang.code;
        return (
          <button
            key={lang.code}
            role="option"
            aria-selected={active}
            onClick={() => {
              setLanguage(lang.code);
              setIsLangOpen(false);
            }}
            className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-sm transition-colors ${
              active
                ? "bg-[var(--h-accsoft)] font-semibold text-[var(--h-acctext)]"
                : "text-[var(--h-text)] hover:bg-[var(--h-hover)]"
            }`}
          >
            <span>{lang.flag}</span>
            <span className="flex-1">{lang.label}</span>
            {active && <Check size={15} className="text-[var(--h-acc)]" />}
          </button>
        );
      })}
    </div>
  );

  // ---------- Account dropdown ----------
  const AccountMenu = () => (
    <div role="menu" className={`${popClass} w-56`}>
      {buyer ? (
        <>
          <div className="border-b border-[var(--h-line)] px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-[var(--h-mute)]">
              Signed in
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-[var(--h-head)]">
              {buyer.full_name || "Buyer"}
            </p>
            {buyer.email || buyer.phone ? (
              <p className="truncate text-[11px] text-[var(--h-faint)]">
                {buyer.email || buyer.phone}
              </p>
            ) : null}
          </div>

          <Link
            href="/account"
            onClick={() => setIsAccountOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--h-text)] transition-colors hover:bg-[var(--h-hover)]"
          >
            <UserIcon size={15} className="text-[var(--h-acc)]" />
            My account
          </Link>

          <button
            onClick={handleBuyerLogout}
            className="flex w-full items-center gap-2.5 border-t border-[var(--h-line)] px-4 py-2.5 text-start text-sm text-[var(--h-danger)] transition-colors hover:bg-red-500/10"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </>
      ) : (
        <>
          <div className="border-b border-[var(--h-line)] px-4 py-3">
            <p className="text-xs text-[var(--h-faint)]">
              Sign in to order from any restaurant.
            </p>
          </div>

          <Link
            href={`/login?next=${encodeURIComponent(pathname || "/")}`}
            onClick={() => setIsAccountOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[var(--h-acctext)] transition-colors hover:bg-[var(--h-accsoft)]"
          >
            <LogIn size={15} />
            Sign in as buyer
          </Link>

          <Link
            href="/login?mode=signup&next=%2Fbuy%2Forder"
            onClick={() => setIsAccountOpen(false)}
            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-[var(--h-text)] transition-colors hover:bg-[var(--h-hover)]"
          >
            <UserIcon size={15} className="text-[var(--h-acc)]" />
            Create account
          </Link>
        </>
      )}
    </div>
  );

  // ---------- Compact sign-in / account button (used desktop + mobile) ----------
  const AuthButton = ({ compact = false }) => {
    if (!buyerLoaded) {
      return (
        <div
          className={`rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] ${
            compact ? "h-9 w-9" : "h-9 px-3"
          }`}
        />
      );
    }

    if (buyer) {
      return (
        <Link
          href="/account"
          aria-label="Account"
          className={`flex items-center gap-2 rounded-full border border-[var(--h-accline)] bg-[var(--h-panel)] px-3 py-2 text-[var(--h-acctext)] transition-colors hover:border-[var(--h-acc)] hover:bg-[var(--h-accsoft)] ${ring}`}
        >
          <UserIcon size={15} />
          {!compact && (
            <span className="max-w-[90px] truncate text-sm font-medium">
              {(buyer.full_name || "Account").split(" ")[0]}
            </span>
          )}
        </Link>
      );
    }

    return (
      <Link
        href={`/hotel/login?next=${encodeURIComponent(pathname || "/order")}`}
        aria-label="Sign in"
        className={`flex items-center gap-2 rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] px-3 py-2 text-[var(--h-text)] transition-colors hover:border-[var(--h-accline)] hover:text-[var(--h-acctext)] ${ring}`}
      >
        <LogIn size={17} className="text-[var(--h-acc)]" />
      </Link>
    );
  };

  return (
    <div className="header-root">
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-xl transition-all duration-300 ${
          scrolled
            ? "border-[var(--h-line)] bg-[var(--h-hdr-solid)] shadow-[0_10px_15px_-3px_var(--h-shadow)]"
            : "border-transparent bg-[var(--h-hdr-soft)]"
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[var(--h-accline)] to-transparent transition-opacity duration-300 ${
            scrolled ? "opacity-100" : "opacity-0"
          }`}
        />

        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div
            className={`flex items-center justify-between transition-all duration-300 ${
              scrolled ? "h-14 md:h-16" : "h-14 md:h-[4.5rem]"
            }`}
          >
            {/* Brand */}
            <Link
              href="/"
              className={`group flex shrink-0 items-center gap-3 rounded-lg ${ring}`}
            >
              <div className="relative h-9 w-9 rounded-full bg-gradient-to-br from-[var(--h-btn1)] to-[var(--h-btn2)] p-[2px] transition-transform duration-300 group-hover:rotate-6 md:h-11 md:w-11">
                <div className="h-full w-full overflow-hidden rounded-full bg-[var(--h-bg)]">
                  <Image
                    src="/Melmah.png"
                    alt="Melmah Logo"
                    width={44}
                    height={44}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <span
                className="whitespace-nowrap text-lg font-semibold tracking-tight text-[var(--h-head)] md:text-xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t("brand")}
              </span>
            </Link>

            {/* Desktop */}
            <div className="hidden items-center gap-4 md:flex lg:gap-6">
              <nav className="flex items-center gap-1 rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] p-1">
                {navLinks.map((link) => {
                  const active = isActive(link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${ring} ${
                        active
                          ? "bg-gradient-to-r from-[var(--h-btn1)] to-[var(--h-btn2)] text-[#1D1707] shadow-md"
                          : "text-[var(--h-text2)] hover:bg-[var(--h-chip)] hover:text-[var(--h-head)]"
                      }`}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Language */}
              <div className="relative" ref={desktopLangRef}>
                <button
                  onClick={() => setIsLangOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={isLangOpen}
                  className={`flex items-center gap-2 rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] px-3 py-2 text-[var(--h-text)] transition-colors hover:border-[var(--h-accline)] ${ring}`}
                >
                  <Globe size={16} className="text-[var(--h-acc)]" />
                  <span className="text-sm font-medium">
                    {currentLang?.flag} {currentLang?.label}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`text-[var(--h-mute)] transition-transform duration-200 ${
                      isLangOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isLangOpen && <LangMenu />}
              </div>

              {/* Account (buyer) — dropdown + inline account button */}
              <div className="relative" ref={desktopAccountRef}>
                {buyer ? (
                  <>
                    <button
                      onClick={() => setIsAccountOpen((v) => !v)}
                      aria-haspopup="menu"
                      aria-expanded={isAccountOpen}
                      className={`flex items-center gap-2 rounded-full border border-[var(--h-accline)] bg-[var(--h-panel)] px-3 py-2 text-[var(--h-acctext)] transition-colors hover:border-[var(--h-acc)] hover:bg-[var(--h-accsoft)] ${ring}`}
                    >
                      <UserIcon size={15} />
                      <span className="max-w-[100px] truncate text-sm font-medium">
                        {(buyer.full_name || "Account").split(" ")[0]}
                      </span>
                      <ChevronDown
                        size={13}
                        className={`text-[var(--h-acc)] transition-transform duration-200 ${
                          isAccountOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isAccountOpen && <AccountMenu />}
                  </>
                ) : (
                  <AuthButton />
                )}
              </div>

              {/* Theme toggle */}
              <button
                onClick={() => setTheme(isDark ? "light" : "dark")}
                aria-label="Toggle dark mode"
                className={`relative h-8 w-14 rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] transition-colors hover:border-[var(--h-accline)] ${ring}`}
              >
                <span
                  className={`absolute start-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[var(--h-btn1)] to-[var(--h-btn2)] shadow-md transition-transform duration-300 ease-out ${
                    isDark
                      ? "translate-x-6 rtl:-translate-x-6"
                      : "translate-x-0"
                  }`}
                >
                  {isDark ? (
                    <Moon size={13} className="text-[#1D1707]" />
                  ) : (
                    <Sun size={13} className="text-[#1D1707]" />
                  )}
                </span>
              </button>
            </div>

            {/* Mobile controls */}
            <div className="flex items-center gap-1.5 md:hidden">
              <div className="relative" ref={mobileLangRef}>
                <button
                  onClick={() => setIsLangOpen((v) => !v)}
                  aria-label="Change language"
                  aria-expanded={isLangOpen}
                  className="flex items-center gap-1 rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] px-2.5 py-1.5 text-[var(--h-text)]"
                >
                  <Globe size={14} className="text-[var(--h-acc)]" />
                  <span className="text-xs">{currentLang?.flag}</span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${
                      isLangOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isLangOpen && <LangMenu compact />}
              </div>

              <button
                onClick={() => setTheme(isDark ? "light" : "dark")}
                aria-label="Toggle dark mode"
                className="rounded-full border border-[var(--h-line)] bg-[var(--h-panel)] p-2 text-[var(--h-text)]"
              >
                {isDark ? (
                  <Sun size={15} className="text-[var(--h-acc)]" />
                ) : (
                  <Moon size={15} className="text-[var(--h-acc)]" />
                )}
              </button>

              {/* Compact account */}
              <AuthButton compact />

              <button
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open menu"
                className="rounded-xl border border-[var(--h-line)] bg-[var(--h-panel)] p-2 text-[var(--h-head)] transition-colors hover:border-[var(--h-accline)]"
              >
                <Menu size={19} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={closeMobileMenu}
          />
          <div className="absolute end-0 top-0 flex h-full w-72 max-w-[82vw] flex-col border-s border-[var(--h-line)] bg-[var(--h-bg)] p-5 shadow-[0_25px_50px_-12px_var(--h-shadow2)] animate-in slide-in-from-right rtl:slide-in-from-left duration-300 ease-out">
            <div
              className="pointer-events-none absolute -top-16 -end-16 h-48 w-48 rounded-full blur-3xl"
              style={{ background: "var(--h-accsoft)" }}
            />

            <div className="relative mb-8 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[var(--h-btn1)] to-[var(--h-btn2)] p-[2px]">
                  <div className="h-full w-full overflow-hidden rounded-full bg-[var(--h-bg)]">
                    <Image
                      src="/Melmah.png"
                      alt=""
                      width={36}
                      height={36}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <span
                  className="text-base font-semibold text-[var(--h-head)]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {t("brand")}
                </span>
              </div>
              <button
                onClick={closeMobileMenu}
                aria-label="Close menu"
                className="rounded-full bg-[var(--h-chip)] p-1.5 text-[var(--h-text2)] transition-colors hover:text-[var(--h-acctext)]"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="relative flex flex-col gap-1.5">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeMobileMenu}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-[15px] font-medium transition-colors ${
                      active
                        ? "border-[var(--h-accline)] bg-[var(--h-accsoft)] text-[var(--h-acctext)]"
                        : "border-transparent text-[var(--h-text)] hover:bg-[var(--h-hover)]"
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        active
                          ? "bg-gradient-to-br from-[var(--h-btn1)] to-[var(--h-btn2)] text-[#1D1707]"
                          : "bg-[var(--h-chip)] text-[var(--h-acc)]"
                      }`}
                    >
                      <Icon size={15} />
                    </span>
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Buyer auth section in drawer */}
            <div className="relative mt-6 border-t border-[var(--h-line)] pt-4">
              {buyerLoaded && buyer ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 rounded-xl border border-[var(--h-accline)] bg-[var(--h-accsoft)] px-3.5 py-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[var(--h-btn1)] to-[var(--h-btn2)] text-[#1D1707]">
                      <UserIcon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--h-head)]">
                        {buyer.full_name || "Buyer"}
                      </p>
                      {buyer.email || buyer.phone ? (
                        <p className="truncate text-[11px] text-[var(--h-faint)]">
                          {buyer.email || buyer.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href="/account"
                    onClick={closeMobileMenu}
                    className="flex items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-[15px] font-medium text-[var(--h-text)] hover:bg-[var(--h-hover)]"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--h-chip)] text-[var(--h-acc)]">
                      <Receipt size={15} />
                    </span>
                    My orders
                  </Link>

                  <button
                    onClick={handleBuyerLogout}
                    className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3.5 py-2.5 text-start text-[15px] font-medium text-[var(--h-danger)] hover:bg-red-500/10"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-[var(--h-danger)]">
                      <LogOut size={15} />
                    </span>
                    Sign out
                  </button>
                </div>
              ) : buyerLoaded ? (
                <Link
                  href={`/login?next=${encodeURIComponent(pathname || "/order")}`}
                  onClick={closeMobileMenu}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--h-btn1)] to-[var(--h-btn2)] px-4 py-3 text-sm font-semibold text-[#1D1707] shadow-md"
                >
                  <LogIn size={16} />
                  Sign in as buyer
                </Link>
              ) : null}
            </div>

            <div className="relative mt-auto pt-4 text-xs text-[var(--h-mute)]">
              {currentLang?.flag} {currentLang?.label}
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        /* ---------- Light theme (default) ---------- */
        .header-root {
          --h-bg: #ffffff;
          --h-hdr-solid: rgba(255, 255, 255, 0.95);
          --h-hdr-soft: rgba(255, 255, 255, 0.75);
          --h-panel: #f1f5f9;
          --h-pop: #ffffff;
          --h-chip: #e2e8f0;
          --h-hover: #f1f5f9;
          --h-line: #e2e8f0;
          --h-head: #0f172a;
          --h-text: #334155;
          --h-text2: #475569;
          --h-faint: #64748b;
          --h-mute: #64748b;
          --h-acc: #b45309;
          --h-acctext: #b45309;
          --h-btn1: #fbbf24;
          --h-btn2: #f59e0b;
          --h-accsoft: rgba(217, 119, 6, 0.1);
          --h-accline: rgba(217, 119, 6, 0.4);
          --h-danger: #dc2626;
          --h-shadow: rgba(15, 23, 42, 0.08);
          --h-shadow2: rgba(15, 23, 42, 0.25);
        }

        /* ---------- Dark theme ---------- */
        .dark .header-root {
          --h-bg: #15121c;
          --h-hdr-solid: rgba(21, 18, 28, 0.95);
          --h-hdr-soft: rgba(21, 18, 28, 0.75);
          --h-panel: #1b1823;
          --h-pop: rgba(27, 24, 35, 0.95);
          --h-chip: #2a2534;
          --h-hover: #2a2534;
          --h-line: #2e2938;
          --h-head: #f0eae2;
          --h-text: #cfcadb;
          --h-text2: #b7b2c4;
          --h-faint: #9691a6;
          --h-mute: #6e687a;
          --h-acc: #c9a227;
          --h-acctext: #e0b93a;
          --h-btn1: #e0b93a;
          --h-btn2: #a9821e;
          --h-accsoft: rgba(201, 162, 39, 0.1);
          --h-accline: rgba(201, 162, 39, 0.45);
          --h-danger: #f87171;
          --h-shadow: rgba(0, 0, 0, 0.3);
          --h-shadow2: rgba(0, 0, 0, 0.5);
        }
      `}</style>
    </div>
  );
}
