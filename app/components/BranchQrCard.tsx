"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  QrCode,
  Copy,
  Check,
  RefreshCw,
  Download,
  AlertCircle,
  Share2,
  ChevronDown,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

const EXPORT_SIZE = 1024;
const LOGO_PATH = "/Melmah.png";
const LOGO_BOX = EXPORT_SIZE * 0.22; // badge takes ~22% of the QR width
const BADGE_RING = "#0d9488"; // teal ring around the badge
const BG_TOLERANCE = 48; // raise if some background is left, lower if logo gets eaten

/* ------------------------------------------------------------------ */
/*  Logo helpers: remove background + build a cute round badge         */
/* ------------------------------------------------------------------ */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

/** Flood-fills from the edges using the corner color and makes it transparent. */
function removeBackground(img: HTMLImageElement): HTMLCanvasElement {
  const max = 512;
  const scale = Math.min(
    1,
    max / Math.max(img.naturalWidth, img.naturalHeight),
  );
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const d = imageData.data;

  // background color = top-left corner pixel
  const br = d[0];
  const bg = d[1];
  const bb = d[2];
  const ba = d[3];

  // already transparent background → nothing to do
  if (ba < 10) return canvas;

  const matches = (i: number) => {
    if (d[i + 3] < 10) return true;
    const dr = d[i] - br;
    const dg = d[i + 1] - bg;
    const db = d[i + 2] - bb;
    return Math.sqrt(dr * dr + dg * dg + db * db) <= BG_TOLERANCE;
  };

  const visited = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (visited[p]) return;
    if (!matches(p * 4)) return;
    visited[p] = 1;
    stack.push(p);
  };

  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }

  while (stack.length) {
    const p = stack.pop()!;
    const x = p % w;
    const y = (p - x) / w;
    d[p * 4 + 3] = 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/** Crops transparent padding so the logo fills the badge nicely. */
function trim(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const { width: w, height: h } = canvas;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w,
    minY = h,
    maxX = -1,
    maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return canvas;
  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  const out = document.createElement("canvas");
  out.width = tw;
  out.height = th;
  out.getContext("2d")!.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);
  return out;
}

/** White round badge + soft ring + the transparent logo in the middle. */
function buildBadge(logo: HTMLCanvasElement): string {
  const S = 512;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d")!;
  const c = S / 2;

  // soft shadow + white circle
  ctx.save();
  ctx.shadowColor = "rgba(13, 148, 136, 0.25)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(c, c, c - 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // thin teal ring
  ctx.lineWidth = 10;
  ctx.strokeStyle = BADGE_RING;
  ctx.beginPath();
  ctx.arc(c, c, c - 28, 0, Math.PI * 2);
  ctx.stroke();

  // logo, fitted inside the circle
  const inner = (c - 28) * 2 * 0.68;
  const ratio = logo.width / logo.height;
  const lw = ratio >= 1 ? inner : inner * ratio;
  const lh = ratio >= 1 ? inner / ratio : inner;
  ctx.drawImage(logo, c - lw / 2, c - lh / 2, lw, lh);

  return canvas.toDataURL("image/png");
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */
export function BranchQrCard({
  branchId,
  branchName,
}: {
  branchId: string;
  branchName?: string;
}) {
  const router = useRouter();
  const { t, dir } = useAdminPreferences();
  const qrWrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [badge, setBadge] = useState<string | null>(null);
  const [logoLoaded, setLogoLoaded] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await fetchWithAuth(`/api/branches/${branchId}/qr-token`);
      if (res.status === 401) {
        router.push("/hotel/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load");
      setUrl(data.url);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function rotate() {
    if (
      !confirm(
        t.hotel?.qrRotateConfirm ||
          "Regenerate QR? Any printed QR codes for this branch will stop working.",
      )
    )
      return;
    setRotating(true);
    setError("");
    try {
      const res = await fetchWithAuth(`/api/branches/${branchId}/qr-token`, {
        method: "POST",
      });
      if (res.status === 401) {
        router.push("/hotel/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to rotate");
      setUrl(data.url);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setRotating(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  // Load logo → remove background → trim → build round badge (data URL,
  // so it is embedded inside the SVG/PNG downloads).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(LOGO_PATH);
        if (!res.ok) throw new Error("Logo not found");
        const blob = await res.blob();
        const src = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.onerror = reject;
          r.readAsDataURL(blob);
        });
        const img = await loadImage(src);
        const cleaned = trim(removeBackground(img));
        const badgeUrl = buildBadge(cleaned);
        if (!cancelled) setBadge(badgeUrl);
      } catch {
        /* no logo, QR still works */
      } finally {
        if (!cancelled) setLogoLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // close the download menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    function onDown(e: MouseEvent | TouchEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [menuOpen]);

  /* ----------------------------- export helpers ----------------------------- */
  function serializeSvg(): string | null {
    const svg = qrWrapRef.current?.querySelector("svg");
    if (!svg) return null;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    clone.setAttribute("width", String(EXPORT_SIZE));
    clone.setAttribute("height", String(EXPORT_SIZE));
    return new XMLSerializer().serializeToString(clone);
  }

  function saveBlob(blob: Blob, filename: string) {
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  }

  async function makePngBlob(): Promise<Blob | null> {
    const xml = serializeSvg();
    if (!xml) return null;
    const svgUrl = URL.createObjectURL(
      new Blob([xml], { type: "image/svg+xml;charset=utf-8" }),
    );
    try {
      const img = await loadImage(svgUrl);
      const canvas = document.createElement("canvas");
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      ctx.drawImage(img, 0, 0, EXPORT_SIZE, EXPORT_SIZE);
      return await new Promise((res) => canvas.toBlob(res, "image/png"));
    } finally {
      URL.revokeObjectURL(svgUrl);
    }
  }

  async function download(format: "png" | "svg") {
    setMenuOpen(false);
    setBusy(true);
    setError("");
    try {
      if (format === "svg") {
        const xml = serializeSvg();
        if (xml) {
          saveBlob(
            new Blob([xml], { type: "image/svg+xml;charset=utf-8" }),
            `branch-${branchId}-qr.svg`,
          );
        }
      } else {
        const blob = await makePngBlob();
        if (blob) saveBlob(blob, `branch-${branchId}-qr.png`);
      }
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  /* ----------------------------- share (one button) ----------------------------- */
  const shareText = url
    ? `${branchName ? branchName + " – " : ""}${
        t.hotel?.qrShareText || "Scan the QR or open the menu"
      }: ${url}`
    : "";

  async function share() {
    if (!url) return;
    setBusy(true);
    try {
      // Phone: share sheet with QR image + link (WhatsApp, Telegram, SMS...)
      const blob = await makePngBlob();
      if (blob) {
        const file = new File([blob], `branch-${branchId}-qr.png`, {
          type: "image/png",
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text: shareText });
          return;
        }
      }
      // Share sheet without files
      if (navigator.share) {
        await navigator.share({ title: branchName, text: shareText, url });
        return;
      }
      // Desktop fallback: WhatsApp with the link
      window.open(
        `https://wa.me/?text=${encodeURIComponent(shareText)}`,
        "_blank",
        "noopener,noreferrer",
      );
    } catch {
      /* user cancelled */
    } finally {
      setBusy(false);
    }
  }

  function copy() {
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const secondaryBtn =
    "inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-full border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-50 transition";

  return (
    <div
      dir={dir}
      className="rounded-3xl border border-teal-200 dark:border-teal-800 bg-white/70 dark:bg-teal-950/30 p-5 shadow-sm"
    >
      <div className="flex items-center gap-2 mb-4">
        <span className="h-9 w-9 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-200 flex items-center justify-center">
          <QrCode className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-teal-950 dark:text-teal-50">
            {t.hotel?.qrTitle || "Menu QR code"}
          </h2>
          <p className="text-xs text-teal-700/70 dark:text-teal-300/70">
            {t.hotel?.qrSubtitle ||
              "Print it or share it — guests scan to see this branch's menu."}
          </p>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400 mb-3 inline-flex items-center gap-1">
          <AlertCircle className="h-3 w-3" /> {error}
        </p>
      )}

      {loading || !url || !logoLoaded ? (
        <div className="h-56 flex items-center justify-center text-sm text-teal-700/70 dark:text-teal-300/70">
          {error ? "—" : t.common?.loading || "Generating…"}
        </div>
      ) : (
        <>
          <div
            ref={qrWrapRef}
            className="mx-auto w-60 h-60 rounded-2xl overflow-hidden bg-white ring-1 ring-teal-100 dark:ring-teal-800"
          >
            <QRCodeSVG
              value={url}
              size={EXPORT_SIZE}
              level="H"
              bgColor="#ffffff"
              fgColor="#000000"
              marginSize={4}
              imageSettings={
                badge
                  ? {
                      src: badge,
                      width: LOGO_BOX,
                      height: LOGO_BOX,
                      excavate: true,
                    }
                  : undefined
              }
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl bg-teal-50 dark:bg-teal-900/30 px-3 py-2">
            <code
              dir="ltr"
              className="text-xs text-teal-800 dark:text-teal-200 truncate flex-1"
            >
              {url}
            </code>
            <button
              type="button"
              onClick={copy}
              className="h-7 w-7 rounded-lg hover:bg-teal-100 dark:hover:bg-teal-800 flex items-center justify-center"
              aria-label={t.hotel?.qrCopy || "Copy link"}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {/* 1. Share */}
            <button
              type="button"
              onClick={share}
              disabled={busy}
              className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-full bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-50 transition"
            >
              <Share2 className="h-4 w-4" />
              {t.hotel?.qrShare || "Share"}
            </button>

            {/* 2. Download (PNG / SVG) */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                disabled={busy}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className={`${secondaryBtn} w-full`}
              >
                <Download className="h-3.5 w-3.5" />
                {t.hotel?.qrDownload || "Download"}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute bottom-full mb-2 start-0 end-0 z-10 rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 shadow-lg overflow-hidden"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => download("png")}
                    className="w-full text-start px-4 py-2.5 text-xs text-teal-900 dark:text-teal-100 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                  >
                    PNG
                    <span className="block text-[10px] text-teal-700/60 dark:text-teal-300/60">
                      {t.hotel?.qrPngHint || "Best for WhatsApp & phones"}
                    </span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => download("svg")}
                    className="w-full text-start px-4 py-2.5 text-xs text-teal-900 dark:text-teal-100 hover:bg-teal-50 dark:hover:bg-teal-900/40 border-t border-teal-100 dark:border-teal-800"
                  >
                    SVG
                    <span className="block text-[10px] text-teal-700/60 dark:text-teal-300/60">
                      {t.hotel?.qrSvgHint || "Best for printing"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* 3. Rotate */}
            <button
              type="button"
              onClick={rotate}
              disabled={rotating}
              className={secondaryBtn}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${rotating ? "animate-spin" : ""}`}
              />
              {t.hotel?.qrRotate || "Rotate"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
