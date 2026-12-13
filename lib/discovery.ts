import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

export const isUuid = (v: string) =>
  /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);

/** All verified restaurants, online and offline */
export const visibleHotel = (): Prisma.hotelsWhereInput => ({
  verification_status: "verified",
});

export function readPoint(sp: URLSearchParams) {
  if (!sp.get("lat") || !sp.get("lng")) return null;
  const lat = Number(sp.get("lat")),
    lng = Number(sp.get("lng"));
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}

/** Straight-line distance (Haversine), not road distance */
export function distanceKm(
  from: { lat: number; lng: number } | null,
  lat: unknown,
  lng: unknown,
) {
  if (!from || lat == null || lng == null) return null;
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(Number(lat) - from.lat) / 2) ** 2 +
    Math.cos(rad(from.lat)) *
      Math.cos(rad(Number(lat))) *
      Math.sin(rad(Number(lng) - from.lng) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export async function branchRatings(ids: string[]) {
  const rows = await prisma.reviews.groupBy({
    by: ["branch_id"],
    where: { branch_id: { in: ids } },
    _sum: { rating: true },
    _count: { rating: true },
  });
  return new Map(
    rows.map((r) => [
      r.branch_id,
      { sum: r._sum.rating ?? 0, count: r._count.rating },
    ]),
  );
}

export const average = (sum: number, count: number) =>
  count ? Math.round((sum / count) * 10) / 10 : null;
/** Fair ranking: one 5-star review must not beat 200 reviews of 4.8 */
export const score = (sum: number, count: number) =>
  (sum + 5 * 3.5) / (count + 5);
