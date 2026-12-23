// app/api/expenses/summary/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { getExpenseScope } from "@/lib/expense-scope";
import { buildExpenseWhere, isDay } from "@/lib/expense-filters";

const day = (y, m, d) => new Date(Date.UTC(y, m, d));
const iso = (d) => d.toISOString().slice(0, 10);

// [start, end, previousStart, previousEnd]: each compares the same number of days so far
function periods(today) {
  const t = new Date(today);
  const y = t.getUTCFullYear(),
    m = t.getUTCMonth(),
    d = t.getUTCDate();
  const sinceSat = (t.getUTCDay() + 1) % 7; // week starts Saturday
  const lastDayPrevMonth = day(y, m, 0).getUTCDate();
  return {
    today: [t, t, day(y, m, d - 1), day(y, m, d - 1)],
    week: [
      day(y, m, d - sinceSat),
      t,
      day(y, m, d - sinceSat - 7),
      day(y, m, d - 7),
    ],
    month: [
      day(y, m, 1),
      t,
      day(y, m - 1, 1),
      day(y, m - 1, Math.min(d, lastDayPrevMonth)),
    ],
    year: [day(y, 0, 1), t, day(y - 1, 0, 1), day(y - 1, m, d)],
  };
}

export async function GET(request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const scope = await getExpenseScope(user.id);
  if (!scope) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const sp = new URL(request.url).searchParams;
  const { where, error } = await buildExpenseWhere(scope, sp);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const status = sp.get("status");
  // Without a status filter, "spent" means approved + paid.
  const spent = { ...where, status: status || { in: ["approved", "paid"] } };
  const total = async (gte, lte) => {
    const r = await prisma.expenses.aggregate({
      where: { ...spent, expense_date: { gte, lte } },
      _sum: { amount: true },
    });
    return Number(r._sum.amount || 0);
  };

  const today = isDay(sp.get("today")) ? sp.get("today") : iso(new Date());
  const cards = Object.fromEntries(
    await Promise.all(
      Object.entries(periods(today)).map(async ([key, [s, e, ps, pe]]) => {
        const [amount, previous] = await Promise.all([
          total(s, e),
          total(ps, pe),
        ]);
        return [key, { amount, previous, from: iso(s), to: iso(e) }];
      }),
    ),
  );

  const range = {};
  if (isDay(sp.get("from"))) range.gte = new Date(sp.get("from"));
  if (isDay(sp.get("to"))) range.lte = new Date(sp.get("to"));
  const inRange = {
    ...spent,
    ...(range.gte || range.lte ? { expense_date: range } : {}),
  };
  const group = (by) =>
    prisma.expenses.groupBy({
      by: [by],
      where: inRange,
      _sum: { amount: true },
      _count: { _all: true },
    });

  const [byCategory, byBranch, byDate, pending] = await Promise.all([
    group("category_id"),
    group("branch_id"),
    group("expense_date"),
    prisma.expenses.aggregate({
      where: { ...inRange, status: "pending" },
      _sum: { amount: true },
      _count: { _all: true },
    }),
  ]);

  const [categories, branches] = await Promise.all([
    prisma.expense_categories.findMany({
      where: {
        id: { in: byCategory.map((r) => r.category_id).filter(Boolean) },
      },
      select: { id: true, name: true },
    }),
    prisma.branches.findMany({
      where: { id: { in: byBranch.map((r) => r.branch_id) } },
      select: { id: true, name: true },
    }),
  ]);

  const named = (rows, key, list) =>
    rows
      .map((r) => ({
        name: list.find((x) => x.id === r[key])?.name || "—",
        amount: Number(r._sum.amount || 0),
      }))
      .sort((a, b) => b.amount - a.amount);

  // Trend: by day for short ranges, by month for long ones
  const dates = byDate.map((r) => r.expense_date.getTime());
  const monthly =
    dates.length && Math.max(...dates) - Math.min(...dates) > 62 * 864e5;
  const buckets = {};
  for (const r of byDate) {
    const k = iso(r.expense_date).slice(0, monthly ? 7 : 10);
    buckets[k] = (buckets[k] || 0) + Number(r._sum.amount || 0);
  }

  const sum = byDate.reduce((a, r) => a + Number(r._sum.amount || 0), 0);
  const count = byDate.reduce((a, r) => a + r._count._all, 0);

  return NextResponse.json({
    cards,
    range: {
      total: sum,
      count,
      average: count ? sum / count : 0,
      pendingTotal: Number(pending._sum.amount || 0),
      pendingCount: pending._count._all,
    },
    byCategory: named(byCategory, "category_id", categories),
    byBranch: named(byBranch, "branch_id", branches),
    trend: Object.keys(buckets)
      .sort()
      .map((label) => ({ label, amount: buckets[label] })),
  });
}
