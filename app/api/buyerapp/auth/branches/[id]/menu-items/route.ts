import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { openBranch, listed, isUuid } from "@/lib/mobile";

// GET ?category_id=&q=&page=1
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const branch = isUuid(id) ? await prisma.branches.findFirst({ where: { id, ...openBranch }, select: { id: true } }) : null;
  if (!branch) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const p = new URL(request.url).searchParams;
  const page = Math.max(1, Math.floor(Number(p.get("page"))) || 1);
  const category = p.get("category_id");
  const q = (p.get("q") || "").trim();

  const rows = await prisma.branch_menu_items.findMany({
    where: {
      branch_id: id,
      ...listed,
      menu_item: {
        ...(category && isUuid(category) ? { category_id: category } : {}),
        ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}),
      },
    },
    include: { menu_item: true },
    orderBy: [{ sort_order: "asc" }, { menu_item: { name: "asc" } }],
    skip: (page - 1) * 30,
    take: 31,
  });

  return NextResponse.json({
    items: rows.slice(0, 30).map((r) => ({
      id: r.menu_item.id,
      name: r.menu_item.name,
      description: r.menu_item.description,
      image_url: r.menu_item.image_url,
      price: Number(r.price_override ?? r.menu_item.base_price),
      category_id: r.menu_item.category_id,
    })),
    page,
    has_more: rows.length > 30,
  });
}
