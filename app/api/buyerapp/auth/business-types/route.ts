import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const business_types = await prisma.business_types.findMany({
    where: { is_active: true },
    select: { id: true, key: true, name: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ business_types });
}
