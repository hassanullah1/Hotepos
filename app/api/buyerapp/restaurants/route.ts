import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  average,
  branchRatings,
  distanceKm,
  isUuid,
  readPoint,
  score,
  visibleHotel,
} from "@/lib/discovery";

const num = (v: unknown) => (v == null ? null : Number(v));

// GET ?type=restaurant&q=&province=<id>&lat=&lng=&sort=all|top|orders|near
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const type = sp.get("type") ?? "restaurant";
  const q = sp.get("q")?.trim();
  const province = sp.get("province");
  const point = readPoint(sp);
  const asked = sp.get("sort") ?? "all";
  const sort =
    asked === "top" || asked === "orders" || (asked === "near" && point)
      ? asked
      : "all";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const size = 50;
  if (province && !isUuid(province))
    return NextResponse.json({ error: "Bad province" }, { status: 400 });

  const text = q ? { contains: q, mode: "insensitive" as const } : undefined;
  const branches = await prisma.branches.findMany({
    where: {
      status: "active",
      ...(province && { province_id: province }),
      hotels: {
        ...visibleHotel(),
        ...(type !== "all" && type && { business_type: { key: type } }),
      },
      ...(text && {
        OR: [{ name: text }, { city: text }, { hotels: { name: text } }],
      }),
    },
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      latitude: true,
      longitude: true,
      opening_time: true,
      closing_time: true,
      provinces: { select: { name: true } },
      hotels: {
        select: { id: true, name: true, logo_url: true, is_online: true },
      },
    },
  });
  const ratings = await branchRatings(branches.map((b) => b.id));

  // Most ordered: live orders + older orders already moved to the weekly summaries
  const ids = branches.map((b) => b.id);
  const orders = new Map<string, number>();
  const [live, old] = await Promise.all([
    prisma.orders.groupBy({
      by: ["branch_id"],
      where: {
        branch_id: { in: ids },
        status: { notIn: ["cancelled", "rejected"] },
      },
      _count: { _all: true },
    }),
    prisma.order_weekly_summaries.groupBy({
      by: ["branch_id"],
      where: { branch_id: { in: ids } },
      _sum: { order_count: true, cancelled_count: true, rejected_count: true },
    }),
  ]);
  for (const o of live) orders.set(o.branch_id, o._count._all);
  for (const o of old)
    orders.set(
      o.branch_id,
      (orders.get(o.branch_id) ?? 0) +
        (o._sum.order_count ?? 0) -
        (o._sum.cancelled_count ?? 0) -
        (o._sum.rejected_count ?? 0),
    );

  // One card per brand; its branches are grouped together
  const brands = new Map<string, typeof branches>();
  for (const b of branches)
    brands.set(b.hotels.id, [...(brands.get(b.hotels.id) ?? []), b]);

  const list = [...brands.values()].map((group) => {
    const rated = group.map((b) => ({
      ...b,
      km: distanceKm(point, b.latitude, b.longitude),
      r: ratings.get(b.id) ?? { sum: 0, count: 0 },
    }));
    // Branch shown on the card: nearest if we know the location, otherwise best rated
    rated.sort((a, b) =>
      point
        ? (a.km ?? Infinity) - (b.km ?? Infinity)
        : score(b.r.sum, b.r.count) - score(a.r.sum, a.r.count),
    );
    const main = rated[0];
    const sum = rated.reduce((n, b) => n + b.r.sum, 0);
    const count = rated.reduce((n, b) => n + b.r.count, 0);

    // Shape used by the app for a branch (same fields the Menu screen reads)
    const shape = (b: (typeof rated)[number]) => ({
      id: b.id,
      name: b.name,
      address: b.address,
      city: b.city,
      province: b.provinces?.name ?? null,
      latitude: num(b.latitude),
      longitude: num(b.longitude),
      opening_time: b.opening_time,
      closing_time: b.closing_time,
      distance_km: b.km,
    });

    return {
      hotel_id: main.hotels.id,
      name: main.hotels.name,
      logo_url: main.hotels.logo_url,
      is_online: main.hotels.is_online,
      rating: average(sum, count),
      review_count: count,
      branch_count: rated.length,
      score: score(sum, count),
      order_count: rated.reduce((n, b) => n + (orders.get(b.id) ?? 0), 0),
      branch: shape(main),
      // ALL branches of this restaurant (same order as above), for the branch picker
      branches: rated.map(shape),
    };
  });

  list.sort((a, b) =>
    sort === "top"
      ? b.score - a.score
      : sort === "orders"
        ? b.order_count - a.order_count
        : sort === "near"
          ? (a.branch.distance_km ?? Infinity) -
            (b.branch.distance_km ?? Infinity)
          : a.name.localeCompare(b.name),
  );

  return NextResponse.json({
    sort,
    page,
    total: list.length,
    restaurants: list
      .slice((page - 1) * size, page * size)
      .map(({ score: _, ...r }) => r),
  });
}
