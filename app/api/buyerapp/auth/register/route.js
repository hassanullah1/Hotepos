import prisma from "@/lib/prisma";
import { fail, hashPassword, serializeBuyer, signBuyerToken } from "@/lib/buyer-auth";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /buyerapp/auth/register  { full_name, email, password, phone? } */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return fail(400, "REQUIRED");
  }

  const full_name = String(body?.full_name ?? "").trim().slice(0, 150);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const phone = body?.phone ? String(body.phone).trim().slice(0, 30) : null;

  if (!full_name || !email) return fail(400, "REQUIRED");
  if (!EMAIL_RE.test(email) || email.length > 150) return fail(400, "INVALID_EMAIL");
  if (password.length < 8 || password.length > 128) return fail(400, "WEAK_PASSWORD");

  const [emailTaken, phoneTaken] = await Promise.all([
    prisma.buyers.findUnique({ where: { email }, select: { id: true } }),
    phone ? prisma.buyers.findUnique({ where: { phone }, select: { id: true } }) : null,
  ]);
  if (emailTaken) return fail(409, "EMAIL_TAKEN");
  if (phoneTaken) return fail(409, "PHONE_TAKEN");

  try {
    const buyer = await prisma.buyers.create({
      data: { full_name, email, phone, password_hash: await hashPassword(password) },
    });
    const token = await signBuyerToken(buyer.id);
    return Response.json({ token, buyer: serializeBuyer(buyer) }, { status: 201 });
  } catch (err) {
    // race condition on the unique indexes
    if (err?.code === "P2002") {
      const field = String(err.meta?.target ?? "");
      return fail(409, field.includes("phone") ? "PHONE_TAKEN" : "EMAIL_TAKEN");
    }
    console.error("[buyerapp/register]", err);
    return fail(500, "UNKNOWN");
  }
}
