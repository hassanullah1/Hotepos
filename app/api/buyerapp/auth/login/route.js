import prisma from "@/lib/prisma";
import {
  fail,
  serializeBuyer,
  signBuyerToken,
  verifyPassword,
} from "@/lib/buyer-auth";

// Used so a missing account costs the same time as a wrong password.
const DUMMY_HASH =
  "$2a$12$C6UzMDM.H6dfI/f/IKcEeO5bY2b8xYQ1uM1n0Zk2bq0m3kq0m3kq0";

/** POST /buyerapp/auth/login  { email, password } */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "REQUIRED");
  }

  const email = String(body?.email ?? "")
    .trim()
    .toLowerCase();
  const password = String(body?.password ?? "");
  if (!email || !password) return fail(400, "REQUIRED");

  const buyer = await prisma.buyers.findUnique({ where: { email } });
  const ok = await verifyPassword(password, buyer?.password_hash ?? DUMMY_HASH);

  if (!buyer || !ok) {
    // Debug log to help you see why it's returning 401
    console.log(
      `[Login Failed] Email: ${email}, Buyer Found: ${!!buyer}, Password Valid: ${ok}`,
    );
    return fail(401, "INVALID_CREDENTIALS");
  }

  if (buyer.is_active === false) return fail(403, "ACCOUNT_DISABLED");

  // FIXED: Pass an object payload instead of a string
  const token = signBuyerToken({
    buyerId: buyer.id,
    email: buyer.email,
    full_name: buyer.full_name,
  });

  return Response.json({ token, buyer: serializeBuyer(buyer) });
}
