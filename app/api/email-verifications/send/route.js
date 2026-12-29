// PATH: WEB BACKEND: app/api/email-verifications/send/route.js  (replace, save as route.js)
import crypto from "crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendSignupOtpEmail } from "@/app/admin/email";

// Strip characters that could inject HTML into the email
const clean = (v) =>
  String(v || "")
    .replace(/[<>&"']/g, "")
    .slice(0, 100);

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "A valid email is required" },
      { status: 400 },
    );
  }

  try {
    // Buyer sign-up only: stop early if the email already has an account
    if (body.purpose === "buyer") {
      const existing = await prisma.buyers.findUnique({
        where: { email },
        select: { id: true },
      });
      if (existing) {
        return NextResponse.json(
          {
            code: "EMAIL_TAKEN",
            error:
              "This email is already in use. Please use another one, or log in.",
          },
          { status: 409 },
        );
      }
    }

    // Kill older unverified attempts so only the newest code is live
    await prisma.email_verifications.deleteMany({
      where: { email, verified_at: null },
    });

    const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
    const expires_at = new Date(Date.now() + 10 * 60 * 1000);

    const record = await prisma.email_verifications.create({
      data: { email, otp, expires_at },
    });

    const sent = await sendSignupOtpEmail({
      to: email,
      ownerName: clean(body.ownerName),
      hotelName: clean(body.hotelName) || "Hotel App",
      otp,
    });

    if (!sent.sent) {
      await prisma.email_verifications.delete({ where: { id: record.id } });
      return NextResponse.json(
        { error: "Could not send verification code. Please try again." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { verification_id: record.id, email },
      { status: 201 },
    );
  } catch (err) {
    console.error("email-verifications/send failed:", err);
    return NextResponse.json({ error: "Could not send code" }, { status: 500 });
  }
}
