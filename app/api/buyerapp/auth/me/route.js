import { fail, getAuthBuyer, serializeBuyer } from "@/lib/buyer-auth";

/** GET /buyerapp/auth/me  (Bearer token) */
export async function GET(request) {
  const buyer = await getAuthBuyer(request);
  if (!buyer) return fail(401, "INVALID_CREDENTIALS");
  return Response.json(
    { buyer: serializeBuyer(buyer) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
