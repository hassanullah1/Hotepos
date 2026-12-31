// Usage: node add-customer-display.js path/to/your/orders/page.tsx
const fs = require("fs");
const file = process.argv[2];
if (!file) throw new Error("Give the path of your orders page.tsx");

const original = fs.readFileSync(file, "utf8");
let code = original.replace(/\r\n/g, "\n");
if (code.includes("customer_display")) {
  console.log("Already added. Nothing changed.");
  process.exit(0);
}

function edit(name, regex, times, make) {
  const found = (code.match(new RegExp(regex, "g")) || []).length;
  if (found !== times) {
    console.error(
      `Stopped at "${name}": expected ${times}, found ${found}. Nothing changed.`,
    );
    process.exit(1);
  }
  code = code.replace(new RegExp(regex, "g"), make);
}

const logic = `  // ── Customer display (second screen) ──
  const [shownId, setShownId] = useState<string | null>(null);

  useEffect(() => {
    if (draft) setShownId(null);
  }, [draft]);

  useEffect(() => {
    const picked = orders.find(
      (o: any) =>
        o.id === shownId && !["cancelled", "rejected"].includes(o.status),
    );
    const useDraft =
      !picked && draft && (draft.items.length > 0 || draft.mode === "add");
    const order =
      picked || (useDraft && orders.find((o: any) => o.id === draft.orderId));

    const lines = (order ? order.items : []).map((i: any) => ({
      name: i.name,
      quantity: i.quantity,
      total: Number(i.line_total),
    }));

    if (useDraft) {
      for (const ci of draft.items) {
        const m = menuItems.find((x: any) => x.id === ci.menu_item_id);
        if (m)
          lines.push({
            name: m.name,
            quantity: ci.quantity,
            total: Number(m.price) * ci.quantity,
          });
      }
    }

    const total =
      Number(order ? order.total_amount : 0) + (useDraft ? draftTotal : 0);

    try {
      localStorage.setItem(
        "customer_display",
        JSON.stringify({ lines, total, paid: picked?.status === "paid" }),
      );
    } catch {}
  }, [shownId, orders, draft, draftTotal, menuItems]);

`;

edit(
  "icon import",
  /  GripVertical,\n\} from "lucide-react";/,
  1,
  () => `  GripVertical,\n  Monitor,\n} from "lucide-react";`,
);

edit("display logic", /  function defaultScope\(\) \{/, 1, (m) => logic + m);

edit(
  "new order",
  /setOrders\(\(prev\) => \[data\.order, \.\.\.prev\]\);/,
  1,
  (m) => `${m}\n        setShownId(data.order.id);`,
);

edit(
  "add items",
  /if \(lastOrder\)\s*setOrders\(/,
  1,
  (m) => `if (lastOrder) setShownId(lastOrder.id);\n        ${m}`,
);

edit(
  "paid",
  /(o\.id === orderId \? data\.order : o\)\),\s*\);\n)(\s*setError\(""\);)/,
  1,
  (m, a, b) => `${a}      if (status === "paid") {
        setShownId(orderId);
        setTimeout(
          () => setShownId((c) => (c === orderId ? null : c)),
          8000,
        );
      }
${b}`,
);

edit(
  "order cards",
  /( +)onPrint=\{\(\) => printOrder\(o\)\}/,
  3,
  (m, space) => `${m}\n${space}onShow={() => setShownId(o.id)}`,
);

edit(
  "card props",
  /  onPrint,\n  onStatus,/,
  1,
  () => `  onPrint,\n  onShow,\n  onStatus,`,
);

edit(
  "card types",
  /  onPrint: \(\) => void;/,
  1,
  (m) => `${m}\n  onShow: () => void;`,
);

edit(
  "screen button",
  /<button\s+onClick=\{onPrint\}/,
  1,
  (m) =>
    `<button
            onClick={onShow}
            title="Show to customer"
            className="h-7 w-7 rounded-full flex items-center justify-center text-teal-700 hover:bg-teal-100/70 dark:text-teal-200 dark:hover:bg-teal-900/60"
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          ${m}`,
);

fs.writeFileSync(file + ".backup", original);
fs.writeFileSync(file, code);
console.log("Done. Backup saved as " + file + ".backup");
