import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { visibleHotel } from "@/lib/discovery";

export async function GET() {
  const provinces = await prisma.provinces.findMany({
    where: { branches: { some: { status: "active", hotels: visibleHotel() } } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ provinces });
}
