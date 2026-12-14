import { NextResponse } from "next/server";
import { getPublicMenuByToken } from "@/lib/public-menu";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const result = await getPublicMenuByToken(token);

  if ("error" in result) {
    const status = result.error === "invalid" ? 400 : 404;
    return NextResponse.json({ error: "Not found" }, { status });
  }

  return NextResponse.json(result.data, {
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
