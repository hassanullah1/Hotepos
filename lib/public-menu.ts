import prisma from "@/lib/prisma";

const TOKEN_RE = /^[0-9a-z]{10}$/;

export async function getPublicMenuByToken(token: string) {
  if (!TOKEN_RE.test(token)) return { error: "invalid" as const };

  const branch = await prisma.branches.findUnique({
    where: { qr_token: token },
    select: {
      id: true,
      name: true,
      address: true,
      city: true,
      phone: true,
      status: true,
      hotel_id: true,
      hotels: {
        select: {
          name: true,
          logo_url: true,
          slug: true,
          delivery_type: true,
          is_online: true,
        },
      },
      provinces: { select: { name: true } },
    },
  });

  if (!branch || branch.status !== "active")
    return { error: "not_found" as const };

  const branchItems = await prisma.branch_menu_items.findMany({
    where: {
      branch_id: branch.id,
      is_available: true,
      is_online: true,
      menu_item: {
        is_available: true,
        product_kind: { not: "ingredient" },
      },
    },
    include: {
      menu_item: {
        include: {
          product_category: { select: { id: true, key: true, name: true } },
          menu_item_modifier_groups: {
            include: { menu_item_modifiers: true },
          },
          reviews: { select: { rating: true } },
        },
      },
    },
    orderBy: [{ sort_order: "asc" }, { menu_item: { sort_order: "asc" } }],
  });

  const categories = await prisma.menu_categories.findMany({
    where: { hotel_id: branch.hotel_id, is_active: true },
    orderBy: { sort_order: "asc" },
    select: { id: true, name: true },
  });

  const items = branchItems.map((bi) => {
    const mi = bi.menu_item;
    const ratings = mi.reviews.map((r) => r.rating);
    return {
      id: mi.id,
      name: mi.name,
      description: mi.description,
      image_url: mi.image_url,
      price: Number(bi.price_override ?? mi.base_price),
      category_id: mi.category_id,
      product_category: mi.product_category,
      modifier_groups: mi.menu_item_modifier_groups.map((g) => ({
        name: g.name,
        required: g.is_required,
        max: g.max_selectable,
        modifiers: g.menu_item_modifiers.map((m) => ({
          name: m.name,
          extra_price: Number(m.extra_price ?? 0),
        })),
      })),
      avg_rating: ratings.length
        ? Math.round(
            (ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10,
          ) / 10
        : null,
      review_count: ratings.length,
    };
  });

  return {
    data: {
      branch: {
        id: branch.id,
        name: branch.name,
        address: branch.address,
        city: branch.city,
        province: branch.provinces?.name ?? null,
        phone: branch.phone,
      },
      hotel: {
        name: branch.hotels.name,
        logo_url: branch.hotels.logo_url,
        slug: branch.hotels.slug,
        delivery_type: branch.hotels.delivery_type,
        is_online: branch.hotels.is_online,
      },
      categories,
      items,
    },
  };
}
