import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openBranch, listed, isUuid } from "@/lib/mobile";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const branch = isUuid(id) ? await prisma.branches.findFirst({
    where: { id, ...openBranch },
    select: {
      id: true, name: true, address: true, phone: true, currency: true, opening_time: true, closing_time: true,
      hotels: { select: { id: true, name: true, logo_url: true, delivery_type: true } },
    },
  }) : null;
  if (!branch) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  // Only categories that have food at this branch
  const categories = await prisma.menu_categories.findMany({
    where: {
      hotel_id: branch.hotels.id,
      is_active: { not: false },
      menu_items: { some: { branch_items: { some: { branch_id: id, ...listed } } } },
    },
    select: { id: true, name: true },
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });

  return NextResponse.json({ branch, categories });
}
