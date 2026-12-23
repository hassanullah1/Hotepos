// lib/expense-filters.js
import prisma from "@/lib/prisma";

export const isDay = (s) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(Date.parse(s));

// One place for permissions + filters, shared by the list and the summary.
// Dates and status are NOT included here; callers add them.
export async function buildExpenseWhere(scope, sp) {
  const where = {};
  if (scope.role === "branch_manager") {
    where.branch_id = scope.branchId; // client branch/hotel params are ignored
  } else {
    const hotelId = sp.get("hotel_id");
    if (!hotelId || !scope.hotelIds.includes(hotelId))
      return { error: "hotel_id is required" };
    const branches = await prisma.branches.findMany({
      where: { hotel_id: hotelId },
      select: { id: true },
    });
    const ids = branches.map((b) => b.id);
    const branchId = sp.get("branch_id");
    if (branchId && !ids.includes(branchId))
      return { error: "Invalid branch_id" };
    where.branch_id = { in: branchId ? [branchId] : ids };
  }

  if (sp.get("category_id")) where.category_id = sp.get("category_id");
  const q = (sp.get("q") || "").trim();
  if (q) {
    where.OR = ["title", "vendor_name", "description"].map((field) => ({
      [field]: { contains: q, mode: "insensitive" },
    }));
  }
  return { where };
}
