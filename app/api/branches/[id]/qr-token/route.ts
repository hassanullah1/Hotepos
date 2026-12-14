import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { ownsHotel } from "@/lib/owner-scope";
import { generateQrToken, buildMenuUrl } from "@/lib/qr-token";

async function loadOwnedBranch(request: Request, branchId: string) {
  const user = await getAuthUser(request);
  if (!user)
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };

  const branch = await prisma.branches.findUnique({ where: { id: branchId } });
  if (!branch)
    return {
      error: NextResponse.json({ error: "Branch not found" }, { status: 404 }),
    };

  const owns = await ownsHotel(user.id, branch.hotel_id);
  if (!owns)
    return {
      error: NextResponse.json({ error: "Branch not found" }, { status: 404 }),
    };

  if (branch.status !== "active")
    return {
      error: NextResponse.json(
        { error: "Branch is not active" },
        { status: 403 },
      ),
    };

  return { branch };
}

// GET — returns existing token, or lazily creates one
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const r = await loadOwnedBranch(request, id);
  if (r.error) return r.error;

  let token = r.branch.qr_token;
  if (!token) {
    token = generateQrToken();
    await prisma.branches.update({
      where: { id },
      data: { qr_token: token },
    });
  }

  return NextResponse.json({ qr_token: token, url: buildMenuUrl(token) });
}

// POST — rotate (invalidates old QR)
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const r = await loadOwnedBranch(request, id);
  if (r.error) return r.error;

  const token = generateQrToken();
  await prisma.branches.update({
    where: { id },
    data: { qr_token: token },
  });

  return NextResponse.json({ qr_token: token, url: buildMenuUrl(token) });
}
