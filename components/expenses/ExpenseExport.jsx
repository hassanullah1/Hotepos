"use client";
// components/expenses/ExpenseExport.jsx

import { useState } from "react";
import { FileDown, FileSpreadsheet, Loader2 } from "lucide-react";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

// Headings are always English. Names you typed in Pashto/Dari are drawn as images so they stay readable.
const STATUS = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
};
const isArabicScript = (v) =>
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(String(v ?? ""));

function textImage(text, { size = 9, bold = false, color = "#111111" } = {}) {
  const scale = 3;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const font = `${bold ? "bold " : ""}${size * scale}px "Noto Sans Arabic", "Segoe UI", Tahoma, sans-serif`;
  ctx.font = font;
  canvas.width = Math.ceil(ctx.measureText(text).width) + 8 * scale;
  canvas.height = Math.ceil(size * scale * 1.6);
  ctx.font = font; // resizing clears it
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = color;
  ctx.fillText(text, canvas.width - 4 * scale, 2 * scale);
  const mm = 25.4 / 96 / scale;
  return {
    url: canvas.toDataURL("image/png"),
    w: canvas.width * mm,
    h: canvas.height * mm,
  };
}

export default function ExpenseExport({ expenses, from, to, disabled }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const heads = [
    "Title",
    "Vendor",
    "Category",
    "Branch",
    "Amount",
    "Date",
    "Status",
  ];
  const rows = () =>
    expenses.map((e) => [
      e.title,
      e.vendor_name || "—",
      e.category?.name || "—",
      e.branch?.name || "—",
      Number(e.amount),
      e.expense_date?.slice(0, 10) || "—",
      STATUS[e.status] || e.status,
    ]);

  // Mixed statuses: count approved + paid only, like the top bar
  const mixed = new Set(expenses.map((e) => e.status)).size > 1;
  const total = expenses
    .filter((e) => !mixed || ["approved", "paid"].includes(e.status))
    .reduce((sum, e) => sum + Number(e.amount), 0);
  const totalLabel = mixed ? "Total (Approved + Paid)" : "Total";
  const dates = from || to ? `${from || "…"} / ${to || "…"}` : "";
  const fileName = `expenses_${from || "all"}_${to || new Date().toISOString().slice(0, 10)}`;

  async function pdf() {
    const { jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");
    const doc = new jsPDF({ orientation: "landscape" });
    const write = (text, y, size) => {
      doc.setFontSize(size);
      doc.text(text, 14, y);
    };

    write("Expenses Report", 16, 16);
    if (dates) write(dates, 24, 10);

    autoTable(doc, {
      startY: 30,
      head: [heads],
      body: rows().map((r) => r.map(String)),
      styles: {
        fontSize: 9,
        minCellHeight: 8,
        valign: "middle",
        halign: "left",
      },
      headStyles: { fillColor: [15, 118, 110] },
      didParseCell: (d) => {
        if (isArabicScript(d.cell.raw)) d.cell.text = [];
      },
      didDrawCell: (d) => {
        if (!isArabicScript(d.cell.raw)) return;
        const head = d.section === "head";
        const img = textImage(String(d.cell.raw), {
          bold: head,
          color: head ? "#ffffff" : "#111111",
        });
        const k = Math.min(1, (d.cell.width - 4) / img.w);
        const x = d.cell.x + 2;
        doc.addImage(
          img.url,
          "PNG",
          x,
          d.cell.y + (d.cell.height - img.h * k) / 2,
          img.w * k,
          img.h * k,
        );
      },
    });

    let y = doc.lastAutoTable.finalY + 10;
    if (y > doc.internal.pageSize.getHeight() - 10) {
      doc.addPage();
      y = 20;
    }
    write(`${totalLabel}: ${total.toLocaleString("en-US")}`, y, 11);
    doc.save(`${fileName}.pdf`);
  }

  async function excel() {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([
      heads,
      ...rows(),
      [],
      [totalLabel, "", "", "", total],
    ]);
    ws["!cols"] = [28, 20, 18, 18, 14, 14, 14].map((wch) => ({ wch }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  }

  async function run(type, job, message) {
    setBusy(type);
    setError("");
    try {
      await job();
    } catch (err) {
      console.error(err);
      setError(message);
    } finally {
      setBusy("");
    }
  }

  const button = (type, Icon, color, label, job, failed) => (
    <button
      type="button"
      disabled={disabled || !!busy || !expenses.length}
      onClick={() => run(type, job, failed)}
      className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 px-3 py-2 text-sm font-medium text-teal-900 dark:text-teal-100 disabled:opacity-50"
    >
      {busy === type ? (
        <Loader2 size={15} className="animate-spin" />
      ) : (
        <Icon size={15} className={color} />
      )}
      {label}
    </button>
  );

  return (
    <div className="mb-3">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
        {button(
          "pdf",
          FileDown,
          "text-red-500",
          "Export PDF",
          pdf,
          "Failed to generate PDF",
        )}
        {button(
          "xlsx",
          FileSpreadsheet,
          "text-emerald-600",
          "Export Excel",
          excel,
          "Failed to generate Excel file",
        )}
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
