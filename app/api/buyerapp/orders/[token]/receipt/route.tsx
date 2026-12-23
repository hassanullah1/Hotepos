// GET /api/buyerapp/orders/:token/receipt — the app opens this in the browser
import { prisma } from "@/lib/prisma";
import { page } from "../../../_lib/html";

// The logo is embedded in the page, so the canvas can still be saved as PNG
async function logoData(url: string | null, base: string) {
  if (!url) return "";
  if (url.startsWith("data:image/")) return url;
  try {
    const full = new URL(url, base);
    if (full.protocol !== "https:" && full.origin !== new URL(base).origin)
      return "";
    const res = await fetch(full, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return "";
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 2_000_000) return "";
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return "";
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const order = await prisma.orders.findUnique({
    where: { public_token: token },
    select: {
      order_number: true,
      order_type: true,
      subtotal: true,
      discount_amount: true,
      tax_amount: true,
      service_charge: true,
      total_amount: true,
      payment_status: true,
      created_at: true,
      branches: {
        select: {
          name: true,
          address: true,
          city: true,
          phone: true,
          hotels: { select: { name: true, logo_url: true } },
        },
      },
      order_items: {
        orderBy: { created_at: "asc" },
        select: {
          quantity: true,
          unit_price: true,
          line_total: true,
          menu_items: { select: { name: true } },
        },
      },
    },
  });
  if (!order) return page("Order not found", "", 404);
  if (order.payment_status !== "paid")
    return page("This order is not paid yet.", "", 404);

  const branch = order.branches;
  const subtotal = Number(order.subtotal);
  const discount = Number(order.discount_amount);
  const tax = Number(order.tax_amount);
  const service = Number(order.service_charge);
  const total = Number(order.total_amount);
  // Whatever is left of the total is the delivery fee
  const fee =
    Math.round((total - subtotal - tax - service + discount) * 100) / 100;

  const data = JSON.stringify({
    hotel: branch.hotels.name,
    branch: branch.name,
    address: [branch.address, branch.city].filter(Boolean).join(", "),
    phone: branch.phone ?? "",
    logo: await logoData(branch.hotels.logo_url, req.url),
    number: order.order_number,
    date: order.created_at
      ? order.created_at.toLocaleString("en-GB", { timeZone: "Asia/Kabul" })
      : "",
    items: order.order_items.map((i) => ({
      name: i.menu_items.name,
      qty: i.quantity,
      price: Number(i.unit_price),
      total: Number(i.line_total),
    })),
    totals: [
      ["Subtotal", subtotal],
      ["Discount", -discount],
      ["Tax", tax],
      ["Service charge", service],
      [order.order_type === "delivery" ? "Delivery fee" : "Other fees", fee],
    ].filter((r, i) => i === 0 || r[1] !== 0),
    total,
  }).replace(/</g, "\\u003c");

  return new Response(receiptHtml(data), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function receiptHtml(data: string) {
  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Receipt</title>
<style>
  body{margin:0;padding:20px;background:#0d9488;font-family:sans-serif;text-align:center}
  canvas{width:100%;max-width:380px;border-radius:24px;box-shadow:0 12px 32px #0005}
  a{display:block;max-width:348px;margin:18px auto;padding:16px;border-radius:30px;background:#fff;color:#06423d;font-weight:bold;text-decoration:none}
</style>
<canvas id="c" width="720" height="1000"></canvas>
<a id="save">⬇ Download PNG</a>
<script>
const d = ${data};
const c = document.getElementById('c');
const g = c.getContext('2d');
const money = n => n.toLocaleString('en-US') + ' AFN';

function font(size, weight) { g.font = (weight || 'bold') + ' ' + size + 'px sans-serif'; }
function text(t, x, y, size, color, align, weight) {
  font(size, weight);
  g.fillStyle = color;
  g.textAlign = align || 'center';
  g.fillText(t, x, y);
}
// Writes long text on several lines and returns the next y
function wrap(t, x, y, max, size, color, align) {
  font(size);
  let line = '';
  for (const word of String(t).split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && g.measureText(next).width > max) {
      text(line, x, y, size, color, align);
      y += size * 1.35;
      line = word;
    } else line = next;
  }
  text(line, x, y, size, color, align);
  return y + size * 1.35;
}
function circle(x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function tear(y) {
  g.setLineDash([12, 10]);
  g.strokeStyle = '#cbd5d3';
  g.lineWidth = 3;
  g.beginPath(); g.moveTo(40, y); g.lineTo(680, y); g.stroke();
  g.setLineDash([]);
  circle(0, y, 22, '#0d9488');
  circle(720, y, 22, '#0d9488');
}
// Keeps the logo's shape inside a square
function image(img, x, y, size) {
  const k = size / Math.max(img.width, img.height);
  const w = img.width * k, h = img.height * k;
  g.drawImage(img, x - w / 2, y - h / 2, w, h);
}

function draw(logo, brand) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 720, c.height);
  if (brand) {
    g.globalAlpha = 0.09;
    image(brand, 360, c.height / 2 + 100, 540);
    g.globalAlpha = 1;
  }
  g.fillStyle = '#0d9488'; g.fillRect(0, 0, 720, 230);
  circle(650, 30, 120, '#ffffff1f');
  circle(50, 210, 80, '#ffffff1f');
  circle(360, 230, 92, '#fff');
  if (logo) {
    g.save();
    g.beginPath(); g.arc(360, 230, 80, 0, Math.PI * 2); g.clip();
    image(logo, 360, 230, 150);
    g.restore();
  } else text('🍽️', 360, 256, 72, '#111');
  wrap(d.hotel, 360, 80, 640, 42, '#fff');

  let y = wrap(d.branch, 360, 370, 640, 34, '#111');
  if (d.address) y = wrap('📍 ' + d.address, 360, y, 620, 24, '#555');
  if (d.phone) y = wrap('📞 ' + d.phone, 360, y, 620, 24, '#555');
  tear(y + 6);
  y += 60;
  text('Order ' + d.number, 40, y, 26, '#111', 'left');
  text(d.date, 680, y, 22, '#666', 'right');
  y += 60;

  for (const item of d.items) {
    text(money(item.total), 680, y, 28, '#111', 'right');
    y = wrap(item.name, 40, y, 430, 28, '#111', 'left');
    text(item.qty + ' × ' + money(item.price), 40, y - 4, 22, '#777', 'left', 'normal');
    y += 52;
  }
  tear(y - 20);
  y += 30;
  for (const [label, value] of d.totals) {
    text(label, 40, y, 26, '#666', 'left', 'normal');
    text(money(value), 680, y, 26, '#111', 'right');
    y += 42;
  }
  g.fillStyle = '#0d9488'; g.fillRect(30, y - 10, 660, 100);
  text('Total', 60, y + 54, 34, '#fff', 'left');
  text(money(d.total), 660, y + 54, 42, '#fff', 'right');
  y += 150;
  text('✓ Paid with HesabPay', 360, y, 28, '#0d9488');
  text('Thank you, enjoy your food! 😋', 360, y + 50, 28, '#111');
  return y + 100;
}

// Resolves to null if a picture cannot load, so the receipt still appears
function load(src) {
  return new Promise(done => {
    if (!src) return done(null);
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

// Melmah.png is in the public folder, so it is served from the site root
Promise.all([load(d.logo), load('/Melmah.png')]).then(([hotel, brand]) => {
  const logo = hotel || brand; // hotels without a logo get yours
  c.height = draw(logo, brand); // first pass measures the height
  draw(logo, brand);
  const a = document.getElementById('save');
  a.href = c.toDataURL('image/png');
  a.download = 'receipt-' + d.number + '.png';
});
</script>`;
}
