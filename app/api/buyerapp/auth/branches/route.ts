import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openBranch } from "@/lib/mobile";

const rad = (d: number) => (d * Math.PI) / 180;
const km = (a: number, b: number, c: number, d: number) => {
  const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

// GET ?type=restaurant&hotel_id=&q=&lat=34.5&lng=69.1  (nearest first)
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const type = p.get("type");
  const hotelId = p.get("hotel_id");
  const q = (p.get("q") || "").trim();
  const lat = p.has("lat") ? Number(p.get("lat")) : NaN;
  const lng = p.has("lng") ? Number(p.get("lng")) : NaN;
  const here = Number.isFinite(lat) && Number.isFinite(lng);

  const rows = await prisma.branches.findMany({
    where: {
      ...openBranch,
      hotels: { is_online: true, ...(type ? { business_type: { key: type } } : {}), ...(hotelId ? { id: hotelId } : {}) },
      ...(q ? { AND: [{ OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { hotels: { name: { contains: q, mode: "insensitive" as const } } },
      ] }] } : {}),
    },
    include: { hotels: { select: { id: true, name: true, logo_url: true, delivery_type: true } } },
    orderBy: { name: "asc" },
  });

  const branches = rows.map((b) => {
    const latitude = b.latitude === null ? null : Number(b.latitude);
    const longitude = b.longitude === null ? null : Number(b.longitude);
    return {
      id: b.id, name: b.name, address: b.address, city: b.city, phone: b.phone,
      hotel_id: b.hotel_id, hotel_name: b.hotels.name, logo_url: b.hotels.logo_url,
      delivery_type: b.hotels.delivery_type, latitude, longitude,
      distance_km: here && latitude !== null && longitude !== null
        ? +km(lat, lng, latitude, longitude).toFixed(2) : null,
    };
  });
  if (here) branches.sort((a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity));

  return NextResponse.json({ branches });
}
