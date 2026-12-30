import prisma from "@/lib/prisma";

export async function getHotelId(user: any): Promise<string | null> {
  if (user.roles?.name === "hotel_owner") {
    const link = await prisma.hotel_owners.findFirst({
      where: { user_id: user.id },
      select: { hotel_id: true },
    });
    return link?.hotel_id ?? null;
  }
  if (user.branch_id) {
    const branch = await prisma.branches.findUnique({
      where: { id: user.branch_id },
      select: { hotel_id: true },
    });
    return branch?.hotel_id ?? null;
  }
  return user.hotel_id ?? null;
}

export async function getPlanAccess(user: any) {
  const id = await getHotelId(user);
  if (!id) return { active: false, keys: [] as string[] };

  const hotel = await prisma.hotels.findUnique({
    where: { id },
    select: {
      verification_status: true,
      subscription_expires_at: true,
      subscription_plans: {
        select: {
          sections: {
            where: { is_enabled: true },
            select: { sections: { select: { key: true, is_active: true } } },
          },
        },
      },
    },
  });

  const expires = hotel?.subscription_expires_at;
  const active =
    hotel?.verification_status === "verified" &&
    (!expires || expires > new Date());

  const keys: string[] = (hotel?.subscription_plans?.sections ?? [])
    .filter((s: any) => s.sections?.key && s.sections.is_active !== false)
    .map((s: any) => s.sections.key);

  return { active, keys };
}
