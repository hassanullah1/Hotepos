"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Fredoka, Nunito } from "next/font/google";
import {
  ArrowUp,
  ChefHat,
  ChevronDown,
  Heart,
  Image as ImageIcon,
  MapPin,
  Minus,
  Phone,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  X,
} from "lucide-react";

const display = Fredoka({ subsets: ["latin"], variable: "--font-display" });
const body = Nunito({ subsets: ["latin"], variable: "--font-body" });

const CURRENCY = "AFN";
const DEFAULT_COUNTRY_CODE = "93"; // used to turn 07xxxxxxxx into 937xxxxxxxx

/* ================================================================== */
/*  Helpers                                                            */
/* ================================================================== */
function formatPrice(price: number | string): string {
  const n = Number(price);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function toWhatsAppNumber(raw?: string | null): string | null {
  if (!raw) return null;
  let d = raw.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  else if (d.startsWith("0")) d = DEFAULT_COUNTRY_CODE + d.slice(1);
  return d.length >= 8 ? d : null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const ACCENTS = [
  {
    dot: "bg-[#FF7A6B]",
    badge: "bg-[#FF7A6B] text-white",
    line: "text-[#FF7A6B]",
    tile: "bg-[#FFE3DE] text-[#C2432F]",
  },
  {
    dot: "bg-[#FFD866]",
    badge: "bg-[#FFD866] text-[#0E3B3A]",
    line: "text-[#F2B705]",
    tile: "bg-[#FFF1BF] text-[#8A6A00]",
  },
  {
    dot: "bg-[#2DD4BF]",
    badge: "bg-[#5EEAD4] text-[#0E3B3A]",
    line: "text-[#2DD4BF]",
    tile: "bg-[#D5F3EA] text-[#0E6B5C]",
  },
  {
    dot: "bg-[#9B8CFF]",
    badge: "bg-[#B8A9FF] text-[#0E3B3A]",
    line: "text-[#9B8CFF]",
    tile: "bg-[#E4E1FF] text-[#4B3FC4]",
  },
];

const chip =
  "inline-flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-sm font-semibold ring-1 ring-white/20 backdrop-blur";

/* ================================================================== */
/*  Cart types                                                         */
/* ================================================================== */
type CartItem = {
  id: string;
  name: string;
  price: number;
  image_url?: string | null;
};
type Line = CartItem & { qty: number };

/* ================================================================== */
/*  Bill image generator (draws a receipt-style PNG on a canvas)       */
/* ================================================================== */
type BillInput = {
  hotelName: string;
  logoUrl?: string | null;
  branchName: string;
  city?: string | null;
  lines: Line[];
  total: number;
  customer: string;
  note: string;
  orderNo: string;
};

const isRtl = (s: string) => /[\u0590-\u08FF]/.test(s);

function loadImage(url?: string | null): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    const t = setTimeout(() => resolve(null), 7000);
    img.onload = () => {
      clearTimeout(t);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(t);
      resolve(null);
    };
    img.src = url;
  });
}

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function coverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  const s = Math.max(w / img.width, h / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function txt(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  o: {
    size: number;
    weight?: number | string;
    color: string;
    align?: CanvasTextAlign;
    maxW?: number;
  },
) {
  ctx.font = `${o.weight ?? 600} ${o.size}px sans-serif`;
  ctx.fillStyle = o.color;
  ctx.textAlign = o.align ?? "left";
  ctx.textBaseline = "alphabetic";
  ctx.direction = isRtl(s) ? "rtl" : "ltr";
  let out = s;
  if (o.maxW) {
    while (out.length > 1 && ctx.measureText(out).width > o.maxW) {
      out = out.slice(0, -1);
    }
    if (out !== s) out = out.trimEnd() + "…";
  }
  ctx.fillText(out, x, y);
}

function wrap(
  ctx: CanvasRenderingContext2D,
  s: string,
  maxW: number,
  size: number,
): string[] {
  ctx.font = `500 ${size}px sans-serif`;
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = t;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 6);
}

async function buildBillImage(o: BillInput): Promise<Blob> {
  const W = 800;
  const S = 2; // pixel density, makes the image sharp
  const measure = document.createElement("canvas").getContext("2d")!;
  const noteText = o.note.trim();
  const noteLines = noteText ? wrap(measure, noteText, 680, 22) : [];

  const [logo, ...thumbs] = await Promise.all([
    loadImage(o.logoUrl),
    ...o.lines.map((l) => loadImage(l.image_url)),
  ]);

  const HEADER = 270;
  const INFO = 130;
  const ROW = 108;
  const noteH = noteLines.length ? 80 + noteLines.length * 32 : 0;
  const H = HEADER + INFO + o.lines.length * ROW + 30 + 130 + noteH + 120;

  const canvas = document.createElement("canvas");
  canvas.width = W * S;
  canvas.height = H * S;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(S, S);

  /* background */
  ctx.fillStyle = "#F2FBF7";
  ctx.fillRect(0, 0, W, H);

  /* header */
  ctx.save();
  rr(ctx, 0, -40, W, HEADER + 40, 40);
  ctx.clip();
  ctx.fillStyle = "#0E3B3A";
  ctx.fillRect(0, 0, W, HEADER);
  ctx.fillStyle = "#FF7A6B";
  ctx.beginPath();
  ctx.arc(W - 20, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFD866";
  ctx.beginPath();
  ctx.arc(10, HEADER - 5, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5EEAD4";
  ctx.beginPath();
  ctx.arc(W - 150, HEADER - 40, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  /* logo */
  ctx.fillStyle = "#FFD866";
  rr(ctx, 48, 54, 120, 120, 30);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  rr(ctx, 40, 46, 120, 120, 30);
  ctx.fill();
  if (logo) {
    coverImage(ctx, logo, 46, 52, 108, 108, 24);
  } else {
    txt(ctx, o.hotelName.trim().charAt(0).toUpperCase() || "M", 100, 125, {
      size: 56,
      weight: 800,
      color: "#0E3B3A",
      align: "center",
    });
  }

  txt(ctx, o.hotelName, 184, 96, {
    size: 38,
    weight: 800,
    color: "#FFFFFF",
    maxW: W - 184 - 40,
  });
  txt(ctx, `${o.branchName}${o.city ? `, ${o.city}` : ""}`, 184, 136, {
    size: 22,
    weight: 600,
    color: "#CCFBF1",
    maxW: W - 184 - 40,
  });

  /* invitation badge */
  ctx.fillStyle = "#FFD866";
  rr(ctx, 184, 160, 330, 44, 22);
  ctx.fill();
  txt(ctx, "🍽  FOOD ORDER INVITATION", 349, 190, {
    size: 20,
    weight: 800,
    color: "#0E3B3A",
    align: "center",
  });

  txt(ctx, "Please prepare the dishes below", 40, 246, {
    size: 20,
    weight: 600,
    color: "#99F6E4",
  });

  /* info block */
  const iy = HEADER + 40;
  txt(ctx, "BILL TO", 40, iy, { size: 16, weight: 700, color: "#6B8E8C" });
  txt(ctx, o.customer.trim() || "Guest", 40, iy + 38, {
    size: 28,
    weight: 800,
    color: "#0E3B3A",
    maxW: 380,
  });
  txt(ctx, "ORDER", W - 40, iy, {
    size: 16,
    weight: 700,
    color: "#6B8E8C",
    align: "right",
  });
  txt(ctx, `#${o.orderNo}`, W - 40, iy + 38, {
    size: 28,
    weight: 800,
    color: "#C2432F",
    align: "right",
  });
  txt(ctx, new Date().toLocaleString(), W - 40, iy + 68, {
    size: 18,
    weight: 600,
    color: "#6B8E8C",
    align: "right",
  });

  /* item rows */
  let y = HEADER + INFO;
  const tints = [
    ["#FFE3DE", "#C2432F"],
    ["#FFF1BF", "#8A6A00"],
    ["#D5F3EA", "#0E6B5C"],
    ["#E4E1FF", "#4B3FC4"],
  ];
  o.lines.forEach((l, i) => {
    ctx.save();
    ctx.shadowColor = "rgba(14,59,58,.12)";
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#FFFFFF";
    rr(ctx, 40, y, W - 80, 96, 24);
    ctx.fill();
    ctx.restore();

    const th = thumbs[i];
    if (th) {
      coverImage(ctx, th, 52, y + 12, 72, 72, 18);
    } else {
      const [bg, fg] = tints[i % 4];
      ctx.fillStyle = bg;
      rr(ctx, 52, y + 12, 72, 72, 18);
      ctx.fill();
      txt(ctx, l.name.trim().charAt(0).toUpperCase(), 88, y + 62, {
        size: 36,
        weight: 800,
        color: fg,
        align: "center",
      });
    }

    txt(ctx, l.name, 142, y + 42, {
      size: 24,
      weight: 800,
      color: "#0E3B3A",
      maxW: 400,
    });
    txt(ctx, `${formatPrice(l.price)} ${CURRENCY}  ×  ${l.qty}`, 142, y + 72, {
      size: 20,
      weight: 600,
      color: "#6B8E8C",
    });
    txt(ctx, formatPrice(l.price * l.qty), W - 60, y + 50, {
      size: 26,
      weight: 800,
      color: "#0E3B3A",
      align: "right",
    });
    txt(ctx, CURRENCY, W - 60, y + 76, {
      size: 16,
      weight: 700,
      color: "#6B8E8C",
      align: "right",
    });
    y += ROW;
  });

  /* dashed divider */
  y += 6;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = "rgba(14,59,58,.3)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, y);
  ctx.lineTo(W - 40, y);
  ctx.stroke();
  ctx.restore();

  /* total */
  y += 24;
  const count = o.lines.reduce((s, l) => s + l.qty, 0);
  ctx.fillStyle = "#0E3B3A";
  rr(ctx, 40, y, W - 80, 96, 28);
  ctx.fill();
  txt(ctx, "TOTAL BILL", 70, y + 42, {
    size: 20,
    weight: 800,
    color: "#99F6E4",
  });
  txt(ctx, plural(count, "item"), 70, y + 72, {
    size: 18,
    weight: 600,
    color: "#CCFBF1",
  });
  txt(ctx, `${formatPrice(o.total)} ${CURRENCY}`, W - 70, y + 62, {
    size: 40,
    weight: 800,
    color: "#FFD866",
    align: "right",
  });
  y += 96 + 30;

  /* note */
  if (noteLines.length) {
    ctx.fillStyle = "#FFF1BF";
    rr(ctx, 40, y, W - 80, 50 + noteLines.length * 32, 24);
    ctx.fill();
    txt(ctx, "NOTE / DESCRIPTION", 64, y + 34, {
      size: 16,
      weight: 800,
      color: "#8A6A00",
    });
    noteLines.forEach((ln, i) => {
      txt(ctx, ln, 64, y + 68 + i * 32, {
        size: 22,
        weight: 500,
        color: "#0E3B3A",
      });
    });
    y += 50 + noteLines.length * 32 + 30;
  }

  /* footer */
  txt(ctx, "Thank you! Please confirm this order  ♥", W / 2, y + 30, {
    size: 22,
    weight: 700,
    color: "#0E3B3A",
    align: "center",
  });
  txt(ctx, "Powered by Melmah", W / 2, y + 62, {
    size: 16,
    weight: 600,
    color: "#6B8E8C",
    align: "center",
  });

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not create image"))),
      "image/png",
    ),
  );
}

/* ================================================================== */
/*  Cart                                                               */
/* ================================================================== */
type CartCtx = {
  lines: Record<string, Line>;
  add: (item: CartItem) => void;
  remove: (id: string) => void;
};

const CartContext = createContext<CartCtx | null>(null);
const useCart = () => {
  const c = useContext(CartContext);
  if (!c) throw new Error("CartProvider missing");
  return c;
};

function CartProvider({
  children,
  phone,
  hotelName,
  logoUrl,
  branchName,
  city,
}: {
  children: ReactNode;
  phone?: string | null;
  hotelName: string;
  logoUrl?: string | null;
  branchName: string;
  city?: string | null;
}) {
  const [lines, setLines] = useState<Record<string, Line>>({});
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");

  const add = (item: CartItem) =>
    setLines((p) => ({
      ...p,
      [item.id]: { ...item, qty: (p[item.id]?.qty ?? 0) + 1 },
    }));

  const remove = (id: string) =>
    setLines((p) => {
      const cur = p[id];
      if (!cur) return p;
      const next = { ...p };
      if (cur.qty <= 1) delete next[id];
      else next[id] = { ...cur, qty: cur.qty - 1 };
      return next;
    });

  const list = Object.values(lines);
  const count = list.reduce((s, l) => s + l.qty, 0);
  const total = list.reduce((s, l) => s + l.qty * l.price, 0);
  const wa = toWhatsAppNumber(phone);

  /* Short text, used as caption or as a plain-text fallback */
  const shortText = (orderNo: string) =>
    `🍽️ New order #${orderNo} - ${hotelName} (${branchName})\nTotal: ${formatPrice(total)} ${CURRENCY}`;

  const textLink = useMemo(() => {
    if (!wa || list.length === 0) return "#";
    const msg = [
      `🍽️ New order: ${hotelName} (${branchName})`,
      "",
      ...list.map(
        (l, i) =>
          `${i + 1}. ${l.name} × ${l.qty} = ${formatPrice(l.price * l.qty)} ${CURRENCY}`,
      ),
      "",
      `Total: ${formatPrice(total)} ${CURRENCY}`,
    ];
    if (name.trim()) msg.push("", `Name: ${name.trim()}`);
    if (note.trim()) msg.push(`Note: ${note.trim()}`);
    return `https://wa.me/${wa}?text=${encodeURIComponent(msg.join("\n"))}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lines, name, note, wa]);

  async function sendImage() {
    if (list.length === 0 || busy) return;

    if (!wa) {
      setHint("This branch does not have a valid WhatsApp number.");
      return;
    }

    setBusy(true);
    setHint("");

    try {
      const orderNo = Math.random().toString(36).slice(2, 7).toUpperCase();

      const message = [
        `🍽️ New Order #${orderNo}`,
        `Restaurant: ${hotelName}`,
        `Branch: ${branchName}`,
        "",
        ...list.map(
          (l, i) =>
            `${i + 1}. ${l.name} × ${l.qty} = ${formatPrice(l.price * l.qty)} AFN`,
        ),
        "",
        `Total: ${formatPrice(total)} AFN`,
        name.trim() ? `Customer: ${name.trim()}` : "",
        note.trim() ? `Note: ${note.trim()}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      // Open WhatsApp directly to the branch phone
      const whatsappUrl = `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;

      window.open(whatsappUrl, "_blank");

      // Generate and download bill image
      const blob = await buildBillImage({
        hotelName,
        logoUrl,
        branchName,
        city,
        lines: list,
        total,
        customer: name,
        note,
        orderNo,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = `MELMAH-ORDER-${orderNo}.png`;

      document.body.appendChild(a);
      a.click();
      a.remove();

      setTimeout(() => URL.revokeObjectURL(url), 10000);

      setHint(
        "WhatsApp opened and your bill image was downloaded. Attach the image and send your order.",
      );
    } catch (error) {
      console.error(error);
      setHint("Could not prepare your order. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <CartContext.Provider value={{ lines, add, remove }}>
      {children}

      {/* Floating bill bar */}
      {count > 0 && !open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 start-4 end-20 z-30 flex items-center justify-between gap-3 rounded-full border-2 border-[#0E3B3A] bg-[#FFD866] px-5 py-3 text-[#0E3B3A] shadow-[3px_3px_0_#0E3B3A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A6B]"
        >
          <span className="flex items-center gap-2 text-sm font-extrabold">
            <ShoppingBag className="h-5 w-5" />
            View order ({count})
          </span>
          <span className="text-sm font-extrabold tabular-nums">
            {formatPrice(total)} {CURRENCY}
          </span>
        </button>
      )}

      {/* Bill sheet */}
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-[#0E3B3A]/60"
            onClick={() => setOpen(false)}
          />
          <div
            dir="rtl"
            role="dialog"
            aria-label="Your order"
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-5 text-[#0E3B3A] dark:bg-[#0E3B3A] dark:text-white"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-extrabold">Your order</h2>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {list.length === 0 ? (
              <p className="py-8 text-center text-sm opacity-70">
                Your list is empty.
              </p>
            ) : (
              <ul className="divide-y divide-dashed divide-[#0E3B3A]/20 dark:divide-white/20">
                {list.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{l.name}</p>
                      <p className="text-xs tabular-nums opacity-70">
                        {formatPrice(l.price)} × {l.qty}
                      </p>
                    </div>
                    <Stepper item={l} />
                    <span className="w-20 text-end text-sm font-extrabold tabular-nums">
                      {formatPrice(l.price * l.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#FFF1BF] px-4 py-3 text-[#0E3B3A]">
              <span className="font-bold">Total</span>
              <span className="text-lg font-extrabold tabular-nums">
                {formatPrice(total)} {CURRENCY}
              </span>
            </div>

            <div className="mt-4 space-y-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-[#0E3B3A]/20 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[#FF7A6B]"
              />
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Description: table number, address, special requests..."
                className="w-full resize-none rounded-xl border border-[#0E3B3A]/20 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[#FF7A6B]"
              />
            </div>

            {list.length > 0 && (
              <>
                <button
                  onClick={sendImage}
                  disabled={busy}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3.5 text-sm font-extrabold text-white disabled:opacity-60"
                >
                  <ImageIcon className="h-4 w-4" />
                  {busy ? "Preparing your bill..." : "Send bill as image"}
                </button>

                {wa && (
                  <a
                    href={textLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 flex items-center justify-center gap-2 rounded-full border border-[#0E3B3A]/20 px-5 py-2.5 text-xs font-bold"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send as text instead
                  </a>
                )}

                {hint && (
                  <p className="mt-3 rounded-xl bg-[#FFF1BF] p-3 text-center text-xs font-semibold text-[#8A6A00]">
                    {hint}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
}

function Stepper({ item }: { item: CartItem }) {
  const { lines, add, remove } = useCart();
  const qty = lines[item.id]?.qty ?? 0;
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-[#F2FBF7] px-1 py-1 text-[#0E3B3A]">
      <button
        onClick={() => remove(item.id)}
        aria-label="Remove one"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-white ring-1 ring-[#0E3B3A]/15"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-4 text-center text-sm font-extrabold tabular-nums">
        {qty}
      </span>
      <button
        onClick={() => add(item)}
        aria-label="Add one"
        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FF7A6B] text-white"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function AddButton({ item }: { item: CartItem }) {
  const { lines, add } = useCart();
  if (!lines[item.id]) {
    return (
      <button
        onClick={() => add(item)}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#FF7A6B] px-4 py-1.5 text-sm font-extrabold text-white shadow-[2px_2px_0_#0E3B3A] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD866]"
      >
        <Plus className="h-4 w-4" />
        Add
      </button>
    );
  }
  return <Stepper item={item} />;
}

const toCartItem = (item: any): CartItem => ({
  id: String(item.id),
  name: item.name,
  price: Number(item.price),
  image_url: item.image_url ?? null,
});

/* ================================================================== */
/*  Page UI                                                            */
/* ================================================================== */
export default function MenuClient({ data }: { data: any }) {
  /* Group items by category */
  const itemsByCategory = new Map<string, any[]>();
  const uncategorized: any[] = [];
  for (const item of data.items) {
    if (!item.category_id) {
      uncategorized.push(item);
      continue;
    }
    if (!itemsByCategory.has(item.category_id)) {
      itemsByCategory.set(item.category_id, []);
    }
    itemsByCategory.get(item.category_id)!.push(item);
  }

  const groups = [
    ...data.categories
      .map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        items: itemsByCategory.get(cat.id) || [],
      }))
      .filter((g: any) => g.items.length > 0),
    ...(uncategorized.length
      ? [{ id: "__other", name: "Other items", items: uncategorized }]
      : []),
  ] as { id: string; name: string; items: any[] }[];

  const favorites = [...data.items]
    .filter((i: any) => Number(i.avg_rating) >= 4)
    .sort(
      (a: any, b: any) =>
        Number(b.avg_rating) - Number(a.avg_rating) ||
        Number(b.review_count) - Number(a.review_count),
    )
    .slice(0, 8);
  const showFavorites = favorites.length >= 3;

  const canOrder = true;

  return (
    <CartProvider
      phone={data.branch.phone}
      hotelName={data.hotel.name}
      logoUrl={data.hotel.logo_url}
      branchName={data.branch.name}
      city={data.branch.city}
    >
      <main
        id="top"
        dir="rtl"
        className={`${display.variable} ${body.variable} min-h-screen scroll-smooth bg-[#F2FBF7] pb-28 font-[family-name:var(--font-body)] dark:bg-[#082726]`}
      >
        <style>{`
          @keyframes logo-pop {
            0% { transform: rotate(-14deg) scale(.55); opacity: 0; }
            60% { transform: rotate(-2deg) scale(1.1); opacity: 1; }
            100% { transform: rotate(-5deg) scale(1); opacity: 1; }
          }
          .logo-pop { animation: logo-pop .75s cubic-bezier(.2,.9,.3,1.2) both; }
          @media (prefers-reduced-motion: reduce) { .logo-pop { animation: none; } }
        `}</style>

        {/* ---------- Hero ---------- */}
        <header className="relative overflow-hidden bg-[#0E3B3A] text-white">
          <div
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.09)_1.5px,transparent_1.5px)] [background-size:18px_18px]"
          />
          <div
            aria-hidden
            className="absolute -top-14 -end-10 h-48 w-48 rounded-full bg-[#FF7A6B]"
          />
          <div
            aria-hidden
            className="absolute bottom-10 start-[-2.5rem] h-36 w-36 rotate-12 rounded-[2.5rem] bg-[#FFD866]"
          />
          <div
            aria-hidden
            className="absolute bottom-16 end-[30%] h-6 w-6 rounded-full bg-[#5EEAD4]"
          />
          <div
            aria-hidden
            className="absolute top-8 start-[38%] h-3 w-3 rounded-full bg-[#B8A9FF]"
          />

          <div className="relative mx-auto max-w-3xl px-5 pb-16 pt-8">
            <div className="flex items-center gap-4">
              <div className="logo-pop h-20 w-20 shrink-0 overflow-hidden rounded-[1.75rem] border-4 border-white bg-white shadow-[6px_6px_0_#FFD866] sm:h-24 sm:w-24">
                {data.hotel.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.hotel.logo_url}
                    alt={data.hotel.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#D5F3EA] text-[#0E3B3A]">
                    <Store className="h-8 w-8" />
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-tight sm:text-4xl">
                  {data.hotel.name}
                </h1>
                <p className="mt-1 text-base font-semibold text-teal-100">
                  {data.branch.name}
                  {data.branch.city ? `, ${data.branch.city}` : ""}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className={`${chip} !bg-[#5EEAD4] !text-[#0E3B3A]`}>
                <span className="h-2 w-2 rounded-full bg-[#0E6B5C]" />
                Taking online orders
              </span>

              {data.hotel.delivery_type !== "none" && (
                <span className={chip}>
                  <Truck className="h-4 w-4 shrink-0" />
                  {data.hotel.delivery_type === "free"
                    ? "Free delivery"
                    : "Delivery available"}
                </span>
              )}

              {data.branch.address && (
                <span className={chip}>
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span className="truncate">{data.branch.address}</span>
                </span>
              )}

              {data.branch.phone && (
                <a
                  href={`tel:${data.branch.phone}`}
                  className={`${chip} hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD866]`}
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span dir="ltr">{data.branch.phone}</span>
                </a>
              )}

              {data.items.length > 0 && (
                <span className={chip}>
                  {plural(data.items.length, "dish")} in{" "}
                  {plural(groups.length, "category").replace(
                    "categorys",
                    "categories",
                  )}
                </span>
              )}
            </div>
          </div>

          <svg
            aria-hidden
            viewBox="0 0 1440 48"
            preserveAspectRatio="none"
            className="absolute inset-x-0 -bottom-px h-8 w-full fill-[#F2FBF7] dark:fill-[#082726]"
          >
            <path d="M0 48V24C120 4 240 4 360 20s240 24 360 12S960 4 1080 8s240 20 360 16v24z" />
          </svg>
        </header>

        {/* ---------- Category pills (sticky) ---------- */}
        {groups.length > 0 && (
          <nav
            aria-label="Menu categories"
            className="sticky top-0 z-20 border-b border-[#0E3B3A]/10 bg-[#F2FBF7]/90 backdrop-blur-md dark:border-white/10 dark:bg-[#082726]/90"
          >
            <div className="mx-auto max-w-3xl px-4 py-3">
              <div className="flex snap-x gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                {showFavorites && (
                  <a
                    href="#favorites"
                    className="inline-flex snap-start items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0E3B3A] px-4 py-1.5 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A6B] dark:bg-[#FFD866] dark:text-[#0E3B3A]"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    Favorites
                  </a>
                )}
                {groups.map((g, i) => (
                  <a
                    key={g.id}
                    href={`#cat-${g.id}`}
                    className="inline-flex snap-start items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#0E3B3A] ring-1 ring-[#0E3B3A]/10 transition-colors hover:bg-[#FFF1BF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF7A6B] dark:bg-[#0E3B3A] dark:text-white dark:ring-white/10 dark:hover:text-[#0E3B3A]"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${ACCENTS[i % 4].dot}`}
                    />
                    {g.name}
                  </a>
                ))}
              </div>
            </div>
          </nav>
        )}

        {/* ---------- Content ---------- */}
        <div className="mx-auto max-w-3xl px-4 pb-6 pt-6">
          {groups.length === 0 && (
            <div className="py-20 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 rotate-[-6deg] items-center justify-center rounded-[1.75rem] bg-[#FFD866] text-[#0E3B3A] shadow-[5px_5px_0_#0E3B3A]">
                <ChefHat className="h-9 w-9" />
              </div>
              <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#0E3B3A] dark:text-white">
                Menu coming soon
              </h2>
              <p className="mt-1 text-sm text-[#0E3B3A]/70 dark:text-white/70">
                This branch hasn&apos;t added any items yet.
              </p>
            </div>
          )}

          {/* Guest favourites strip */}
          {showFavorites && (
            <section id="favorites" className="mb-10 scroll-mt-20">
              <h2 className="mb-4 flex items-center gap-2 font-[family-name:var(--font-display)] text-2xl font-semibold text-[#0E3B3A] dark:text-white">
                <Heart className="h-5 w-5 fill-[#FF7A6B] text-[#FF7A6B]" />
                Guest favorites
              </h2>
              <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-5 pt-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
                {favorites.map((item: any, i: number) => (
                  <li
                    key={item.id}
                    className="group relative w-44 shrink-0 snap-start rounded-[1.75rem] bg-white p-2.5 shadow-[0_4px_0_rgba(14,59,58,.10)] ring-1 ring-[#0E3B3A]/10 dark:bg-[#0E3B3A] dark:shadow-none dark:ring-white/10"
                  >
                    <div className="h-32 w-full overflow-hidden rounded-[1.3rem]">
                      {item.image_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          aria-hidden
                          className={`flex h-full w-full items-center justify-center font-[family-name:var(--font-display)] text-5xl font-semibold ${ACCENTS[i % 4].tile}`}
                        >
                          {item.name?.trim()?.charAt(0)?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <span className="absolute end-4 top-4 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs font-extrabold text-[#8A6A00] shadow-sm">
                      <Star className="h-3 w-3 fill-[#FFB400] text-[#FFB400]" />
                      {item.avg_rating}
                    </span>
                    <div className="px-1 pb-1 pt-2.5">
                      <h3 className="line-clamp-1 text-sm font-bold text-[#0E3B3A] dark:text-white">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#C2432F] dark:text-[#FFD866]">
                        {formatPrice(item.price)}{" "}
                        <span className="text-[10px] font-bold opacity-70">
                          {CURRENCY}
                        </span>
                      </p>
                      {canOrder && (
                        <div className="mt-2">
                          <AddButton item={toCartItem(item)} />
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {groups.map((group, gi) => {
            const accent = ACCENTS[gi % 4];
            return (
              <section
                key={group.id}
                id={`cat-${group.id}`}
                className="mb-12 scroll-mt-20"
              >
                <div className="mb-5 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#0E3B3A] dark:text-white">
                      {group.name}
                    </h2>
                    <svg
                      aria-hidden
                      viewBox="0 0 84 10"
                      className={`mt-1 h-2.5 w-20 ${accent.line}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    >
                      <path d="M2 6Q12 0 22 6T42 6T62 6T82 6" />
                    </svg>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${accent.badge}`}
                  >
                    {plural(group.items.length, "item")}
                  </span>
                </div>

                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {group.items.map((item: any) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      tint={accent.tile}
                      canOrder={canOrder}
                    />
                  ))}
                </ul>
              </section>
            );
          })}

          <footer className="mt-12 text-center text-xs font-semibold text-[#0E3B3A]/55 dark:text-white/55">
            <p className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" />
              Powered by Melmah
            </p>
          </footer>
        </div>

        {/* Back to top */}
        <a
          href="#top"
          aria-label="Back to top"
          className="fixed bottom-5 end-5 z-30 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#0E3B3A] bg-[#FF7A6B] text-white shadow-[3px_3px_0_#0E3B3A] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFD866]"
        >
          <ArrowUp className="h-5 w-5" />
        </a>
      </main>
    </CartProvider>
  );
}

/* ------------------------------------------------------------------ */
/*  Item card: tap to expand description and add-ons, plus Add button  */
/* ------------------------------------------------------------------ */
function ItemCard({
  item,
  tint,
  canOrder,
}: {
  item: any;
  tint: string;
  canOrder: boolean;
}) {
  const mods: string[] = (item.modifier_groups ?? []).map((g: any) => g.name);
  const expandable = Boolean(item.description) || mods.length > 0;

  return (
    <li className="rounded-[1.75rem] bg-white p-3 shadow-[0_4px_0_rgba(14,59,58,.10)] ring-1 ring-[#0E3B3A]/10 transition-transform hover:-translate-y-0.5 dark:bg-[#0E3B3A] dark:shadow-none dark:ring-white/10">
      <details className="group/card">
        <summary
          className={`flex list-none gap-3 [&::-webkit-details-marker]:hidden ${
            expandable ? "cursor-pointer" : "pointer-events-none"
          }`}
        >
          <div className="relative h-28 w-28 shrink-0">
            {item.image_url ? (
              <div className="h-full w-full overflow-hidden rounded-[1.4rem] bg-[#D5F3EA]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover/card:scale-105"
                />
              </div>
            ) : (
              <div
                aria-hidden
                className={`flex h-full w-full items-center justify-center rounded-[1.4rem] font-[family-name:var(--font-display)] text-4xl font-semibold ${tint}`}
              >
                {item.name?.trim()?.charAt(0)?.toUpperCase()}
              </div>
            )}

            <span className="absolute -bottom-2 -start-2 inline-flex rotate-[-4deg] items-baseline gap-1 rounded-full border-2 border-[#0E3B3A] bg-[#FFD866] px-2.5 py-1 text-sm font-extrabold tabular-nums text-[#0E3B3A] shadow-[2px_2px_0_#0E3B3A] transition-transform group-hover/card:rotate-0">
              {formatPrice(item.price)}
              <span className="text-[10px] font-bold">{CURRENCY}</span>
            </span>
          </div>

          <div className="flex min-w-0 flex-1 flex-col py-1">
            <h3 className="line-clamp-2 text-base font-bold leading-snug text-[#0E3B3A] dark:text-white">
              {item.name}
            </h3>

            {item.description && (
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#0E3B3A]/65 group-open/card:hidden dark:text-white/65">
                {item.description}
              </p>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
              {item.avg_rating ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1BF] px-2 py-0.5 text-xs font-bold text-[#8A6A00]">
                  <Star className="h-3 w-3 fill-current" />
                  {item.avg_rating}
                  <span className="font-medium opacity-70">
                    ({item.review_count})
                  </span>
                </span>
              ) : null}

              {mods.length > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE3DE] px-2 py-0.5 text-xs font-semibold text-[#C2432F]">
                  <Plus className="h-3 w-3 shrink-0" />
                  {plural(mods.length, "add-on")}
                </span>
              )}

              {expandable && (
                <ChevronDown className="ms-auto h-4 w-4 text-[#0E3B3A]/50 transition-transform group-open/card:rotate-180 dark:text-white/50" />
              )}
            </div>
          </div>
        </summary>

        {expandable && (
          <div className="mt-4 border-t-2 border-dashed border-[#0E3B3A]/15 pt-3 dark:border-white/15">
            {item.description && (
              <p className="text-sm leading-relaxed text-[#0E3B3A]/80 dark:text-white/80">
                {item.description}
              </p>
            )}
            {mods.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {mods.map((m) => (
                  <span
                    key={m}
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE3DE] px-2.5 py-1 text-xs font-semibold text-[#C2432F]"
                  >
                    <Plus className="h-3 w-3 shrink-0" />
                    {m}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </details>

      {canOrder && (
        <div className="mt-3 flex justify-end">
          <AddButton item={toCartItem(item)} />
        </div>
      )}
    </li>
  );
}
