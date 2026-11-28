// app/api/owners/reports/profit/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel, assertWaiterManagedBranch } from "@/lib/owner-scope";

// GET /api/owners/reports/profit?branch_id=...&from=YYYY-MM-DD&to=YYYY-MM-DD
export async function GET(request: Request) {
  const user = await getAuthUser(request);
  if (!user)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const branchId = url.searchParams.get("branch_id");
  if (!branchId)
    return NextResponse.json({ error: "branch_id required" }, { status: 400 });

  const branch = await prisma.branches.findUnique({
    where: { id: branchId },
    select: { hotel_id: true },
  });
  if (!branch)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const isOwner = await ownsHotel(user.id, branch.hotel_id);
  if (!isOwner) {
    const managed = await assertWaiterManagedBranch(branchId, user.id);
    if (!managed)
      return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const fromParam = url.searchParams.get("from");
  const toParam = url.searchParams.get("to");
  const from = fromParam ? new Date(fromParam + "T00:00:00.000Z") : new Date(0);
  const to = toParam ? new Date(toParam + "T23:59:59.999Z") : new Date();
  const fromDate = new Date(from.toISOString().slice(0, 10));
  const toDate = new Date(to.toISOString().slice(0, 10));

  const ordersAgg = await prisma.orders.aggregate({
    where: {
      branch_id: branchId,
      payment_status: "paid",
      paid_at: { gte: from, lte: to },
    },
    _sum: { total_amount: true },
    _count: true,
  });

  const expAgg = await prisma.expenses.aggregate({
    where: {
      branch_id: branchId,
      status: { in: ["approved", "paid"] },
      expense_date: { gte: fromDate, lte: toDate },
    },
    _sum: { amount: true },
    _count: true,
  });

  const byCat = await prisma.expenses.groupBy({
    by: ["category_id"],
    where: {
      branch_id: branchId,
      status: { in: ["approved", "paid"] },
      expense_date: { gte: fromDate, lte: toDate },
    },
    _sum: { amount: true },
  });

  const catIds = byCat.map((r) => r.category_id).filter(Boolean) as string[];
  const cats = catIds.length
    ? await prisma.expense_categories.findMany({
        where: { id: { in: catIds } },
        select: { id: true, name: true },
      })
    : [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));

  // daily breakdown (optional — small, capped at 366 days)
  const dailyOrders = await prisma.orders.groupBy({
    by: ["paid_at"],
    where: {
      branch_id: branchId,
      payment_status: "paid",
      paid_at: { gte: from, lte: to },
    },
    _sum: { total_amount: true },
  });

  const revenue = Number(ordersAgg._sum.total_amount || 0);
  const expenses = Number(expAgg._sum.amount || 0);
  const profit = revenue - expenses;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

  return NextResponse.json({
    from: fromDate,
    to: toDate,
    revenue: +revenue.toFixed(2),
    expenses: +expenses.toFixed(2),
    profit: +profit.toFixed(2),
    margin_pct: +margin.toFixed(2),
    order_count: ordersAgg._count,
    expense_count: expAgg._count,
    by_category: byCat
      .map((r) => ({
        category_id: r.category_id,
        category_name: r.category_id
          ? (catName.get(r.category_id) ?? "Uncategorized")
          : "Uncategorized",
        amount: Number(r._sum.amount || 0),
      }))
      .sort((a, b) => b.amount - a.amount),
    daily_count: dailyOrders.length,
  });
}
