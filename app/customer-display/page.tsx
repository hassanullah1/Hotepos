"use client";

import { useEffect, useState } from "react";

// ── Change these two ──
const NAME = "My Restaurant";
const LOGO = "/logo.png"; // put your logo in the public folder

function read(key: string, fallback: any) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

const money = (n: any) => Number(n || 0).toFixed(2);

function Logo({ className }: { className: string }) {
  const [ok, setOk] = useState(true);
  if (!ok)
    return (
      <div
        className={`${className} shrink-0 rounded-full bg-[#F2B134] text-[#0F3D3A] flex items-center justify-center font-black`}
      >
        {NAME[0]}
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={LOGO}
      alt=""
      onError={() => setOk(false)}
      className={`${className} shrink-0 rounded-full bg-white object-contain`}
    />
  );
}

function Photo({ src, className }: { src?: string; className: string }) {
  if (!src) return <div className={`${className} bg-teal-100`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" className={`${className} object-cover`} />;
}

export default function CustomerDisplay() {
  const [order, setOrder] = useState<any>({ lines: [] });
  const [menu, setMenu] = useState<any[]>([]);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const load = (e?: StorageEvent) => {
      if (!e?.key || e.key === "customer_display")
        setOrder(read("customer_display", { lines: [] }));
      if (!e?.key || e.key === "customer_menu")
        setMenu(read("customer_menu", []));
    };
    load();
    window.addEventListener("storage", load);
    const timer = setInterval(() => setPage((p) => p + 1), 5000);
    return () => {
      window.removeEventListener("storage", load);
      clearInterval(timer);
    };
  }, []);

  // After "Thank you", go back to the menu
  useEffect(() => {
    if (!order.paid) return;
    const back = setTimeout(() => setOrder({ lines: [] }), 5000);
    return () => clearTimeout(back);
  }, [order]);

  const lines: any[] = order.lines || [];

  // the categories take turns, no touch needed
  const categories: string[] = Array.from(
    new Set<string>(menu.map((m) => m.category).filter(Boolean)),
  );
  const category = categories.length
    ? categories[page % categories.length]
    : "";
  const shown = category ? menu.filter((m) => m.category === category) : menu;
  const columns = Math.max(1, Math.ceil(Math.sqrt(shown.length)));

  const billColumns = lines.length > 14 ? 2 : 1;
  const billRows = Math.max(1, Math.ceil(lines.length / billColumns));

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-[#F6F3EC] text-teal-950">
      {/* a font that has all Pashto and Dari letters; line height leaves room for marks above and below */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;700&display=swap');
        .name, bdi { font-family: 'Noto Naskh Arabic', Tahoma, Arial, sans-serif; line-height: 1.9; letter-spacing: normal }
      `}</style>

      {order.paid ? (
        <div className="flex h-full flex-col items-center justify-center gap-6">
          <Logo className="h-48 w-48 text-7xl" />
          <h1 className="text-7xl font-bold">Thank you!</h1>
          <p className="text-3xl">Paid {money(order.total)}</p>
        </div>
      ) : lines.length > 0 ? (
        <div className="flex h-full flex-col gap-3 bg-[#0B2624] p-3 landscape:flex-row">
          <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
            {category && (
              <bdi className="text-center text-3xl font-bold text-[#F2B134]">
                {category}
              </bdi>
            )}
            <div
              className="grid min-h-0 flex-1 auto-rows-fr gap-2"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {shown.map((m) => {
                const chosen = lines.some((l) => l.name === m.name);
                return (
                  <div
                    key={m.name}
                    className="relative min-h-0 overflow-hidden rounded-xl bg-[#1B524E] text-white"
                  >
                    <Photo
                      src={m.image}
                      className="absolute inset-0 h-full w-full"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex justify-between gap-2 bg-black/70 px-2 py-1 text-lg">
                      <bdi className="name truncate font-bold">{m.name}</bdi>
                      <span className="tabular-nums text-[#F2B134]">
                        {money(m.price)}
                      </span>
                    </div>
                    {chosen && (
                      <div className="absolute inset-0 rounded-xl border-[6px] border-[#F2B134]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <main className="flex min-h-0 flex-1 flex-col bg-[#FFFDF6] px-5 py-3 font-mono text-[#1d1d1d] landscape:w-[40%] landscape:flex-none">
            <div
              className="min-h-0 flex-1 overflow-hidden"
              style={{ containerType: "size" }}
            >
              <ul
                className="grid content-start gap-x-6"
                style={{
                  gridTemplateColumns: `repeat(${billColumns}, minmax(0, 1fr))`,
                  fontSize: `min(22px, ${34 / billRows}cqh, ${4.5 / billColumns}cqw)`,
                }}
              >
                {lines.map((l, i) => (
                  <li
                    key={`${l.name}-${i}`}
                    className="flex items-center gap-3 border-b border-dotted border-black/30 py-[0.3em]"
                  >
                    <span
                      dir="auto"
                      className="name min-w-0 flex-1 break-words text-left font-bold"
                    >
                      {l.name}
                    </span>
                    <span className="shrink-0">× {l.quantity}</span>
                    <span className="w-[5.5em] shrink-0 text-right tabular-nums">
                      {money(l.total)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-between border-t-2 border-black pt-2 text-2xl font-bold">
              <span>TOTAL</span>
              <span className="tabular-nums">{money(order.total)}</span>
            </div>
          </main>
        </div>
      ) : (
        <main className="relative h-full overflow-hidden bg-[#0B2624]">
          {menu.map((m, i) => {
            const n = menu.length;
            let off = (((i - page) % n) + n) % n;
            if (off > n / 2) off -= n;
            const active = off === 0;
            const near = Math.abs(off) === 1;
            return (
              <div
                key={m.name}
                className="absolute top-[4%] left-[18%] h-[92%] w-[64%] bg-[#FBF6E9] p-4 text-[#3B2A1A] shadow-2xl transition-all duration-1000 ease-in-out motion-reduce:transition-none"
                style={{
                  transform: `translateX(${Math.sign(off) * (near ? 103 : 200)}%) scale(${active ? 1 : 0.82}) rotate(${off * 3}deg)`,
                  opacity: active ? 1 : near ? 0.35 : 0,
                  zIndex: active ? 2 : near ? 1 : 0,
                }}
              >
                <div className="flex h-full flex-col border-4 border-double border-[#B08D57] p-5 font-serif">
                  <p className="pb-3 text-center text-3xl italic text-[#8A6A38]">
                    ✦ Our Menu ✦
                  </p>
                  <Photo
                    src={m.image}
                    className="min-h-0 w-full flex-1 border-8 border-white shadow-md"
                  />
                  <div className="flex items-center gap-4 pt-4">
                    <bdi className="min-w-0 break-words text-[clamp(1.5rem,3.5vw,3rem)] font-bold leading-tight">
                      {m.name}
                    </bdi>
                    <span className="min-w-[2rem] flex-1 border-b-4 border-dotted border-[#B08D57]" />
                    <span
                      dir="ltr"
                      className="shrink-0 whitespace-nowrap text-[clamp(1.5rem,3.5vw,3rem)] font-bold tabular-nums"
                    >
                      {money(m.price)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </main>
      )}
    </div>
  );
}
