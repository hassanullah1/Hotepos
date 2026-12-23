// POST /api/buyerapp/orders
import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getAuthBuyer } from "@/lib/buyer-auth";

// Must be the same as DELIVERY_FEE in CartScreen.tsx
const DELIVERY_FEE = 60;
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) =>
  v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null;

// Straight-line distance, the same formula the app uses
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export async function POST(request: Request) {
  // The app sends "Authorization: Bearer <token>"
  const auth = await getAuthBuyer(request);
  const buyer = auth && { buyerId: auth.id };
  if (!buyer) return fail("LOGIN_REQUIRED", 401);

  const body = await request.json().catch(() => null);
  if (!body) return fail("INVALID_JSON");

  const pickup = body.order_type === "pickup";
  const branchId = str(body.branch_id);
  const address = str(body.delivery_address);
  if (!pickup && !address) return fail("DELIVERY_ADDRESS_REQUIRED");

  // Merge repeated items
  const wanted = new Map<string, number>();
  for (const i of Array.isArray(body.items) ? body.items : []) {
    const qty = Math.floor(Number(i?.quantity));
    if (typeof i?.menu_item_id === "string" && qty > 0 && qty <= 100)
      wanted.set(i.menu_item_id, (wanted.get(i.menu_item_id) ?? 0) + qty);
  }
  if (!wanted.size) return fail("EMPTY_CART");
  if (!branchId) return fail("BRANCH_NOT_FOUND", 404);

  const account = await prisma.buyers.findUnique({
    where: { id: buyer.buyerId },
    select: { full_name: true, phone: true },
  });
  const name = str(body.contact_name) || account?.full_name?.trim() || "";
  const phone = str(body.contact_phone) || account?.phone?.trim() || "";
  if (!name) return fail("BUYER_NAME_MISSING");
  if (!phone) return fail("BUYER_PHONE_MISSING");

  const branch = await prisma.branches.findFirst({
    where: { id: branchId, status: "active", hotels: { is_online: true } },
    select: {
      id: true,
      latitude: true,
      longitude: true,
      hotels: {
        select: {
          delivery_type: true,
          min_order_amount: true,
          max_delivery_distance: true,
        },
      },
    },
  });
  if (!branch) return fail("BRANCH_NOT_FOUND", 404);
  const deliveryType = branch.hotels.delivery_type;
  if (!pickup && deliveryType === "none") return fail("DELIVERY_NOT_AVAILABLE");

  // Delivery distance limit
  const maxKm = Number(branch.hotels.max_delivery_distance);
  const lat = num(body.delivery_lat);
  const lng = num(body.delivery_lng);
  if (
    !pickup &&
    maxKm > 0 &&
    branch.latitude != null &&
    branch.longitude != null
  ) {
    if (lat === null || lng === null) return fail("DELIVERY_LOCATION_REQUIRED");
    const km = distanceKm(
      Number(branch.latitude),
      Number(branch.longitude),
      lat,
      lng,
    );
    if (km > maxKm) return fail("TOO_FAR");
  }

  const rows = await prisma.menu_items.findMany({
    where: {
      id: { in: [...wanted.keys()] },
      branch_items: {
        some: { branch_id: branch.id, is_online: true, is_available: true },
      },
    },
    select: {
      id: true,
      base_price: true,
      branch_items: {
        where: { branch_id: branch.id },
        select: { price_override: true },
      },
    },
  });
  if (rows.length !== wanted.size) return fail("ITEM_NOT_AVAILABLE");

  // Prices always come from the database
  const lines = rows.map((m) => {
    const unit = Number(m.branch_items[0]?.price_override ?? m.base_price);
    const quantity = wanted.get(m.id)!;
    return {
      menu_item_id: m.id,
      quantity,
      unit_price: unit,
      line_total: +(unit * quantity).toFixed(2),
      status: "pending",
    };
  });
  const subtotal = +lines.reduce((s, l) => s + l.line_total, 0).toFixed(2);
  if (subtotal < Number(branch.hotels.min_order_amount))
    return fail("BELOW_MINIMUM");
  const fee = pickup || deliveryType === "free" ? 0 : DELIVERY_FEE;

  const count = await prisma.orders.count({ where: { branch_id: branch.id } });

  // Retry if the order number is already taken
  for (let n = 1; n <= 5; n++) {
    try {
      const order = await prisma.orders.create({
        data: {
          branch_id: branch.id,
          buyer_id: buyer.buyerId,
          order_number: `${branch.id.slice(0, 4).toUpperCase()}-${String(count + n).padStart(5, "0")}`,
          order_type: pickup ? "pickup" : "delivery",
          status: "open",
          source: "customer",
          public_token: crypto.randomBytes(24).toString("hex"),
          subtotal,
          total_amount: +(subtotal + fee).toFixed(2),
          notes: str(body.note) || null,
          // not null = the customer chose HesabPay
          payment_reference:
            body.payment_method === "hesab" ? "hesabpay" : null,
          online_details: {
            create: {
              contact_name: name.slice(0, 150),
              contact_phone: phone.slice(0, 30),
              delivery_address: pickup ? null : address,
              delivery_lat: pickup ? null : lat,
              delivery_lng: pickup ? null : lng,
            },
          },
          order_items: { create: lines },
        },
        select: { public_token: true, order_number: true, total_amount: true },
      });
      return NextResponse.json(
        { order: { ...order, total_amount: Number(order.total_amount) } },
        { status: 201 },
      );
    } catch (err: any) {
      if (err?.code !== "P2002") {
        console.error("Buyer app order error:", err);
        break;
      }
    }
  }
  return fail("ORDER_FAILED");
}
