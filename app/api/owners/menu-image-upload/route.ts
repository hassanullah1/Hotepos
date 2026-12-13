// /api/owners/menu-image-upload/route.ts
import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import sharp from "sharp"; // ← NEW: resize library
import { getAuthUser } from "@/lib/auth";
import { r2, R2_BUCKET, R2_PUBLIC_URL } from "@/lib/r2";

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
];

// ─── Limits ───
const MAX_SIZE = 1 * 1024 * 1024; // 1 MB upload cap (was 5 MB)
const MAX_DIMENSION = 1200; // longest side after resize
const TARGET_QUALITY = 75; // WebP quality

export async function POST(request: Request) {
  // ── auth (unchanged) ──
  const user = await getAuthUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roleName = user.roles?.name;
  if (
    !roleName ||
    !["hotel_owner", "branch_manager", "super_admin"].includes(roleName)
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // ── parse form (unchanged) ──
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, WEBP or GIF images are allowed" },
      { status: 400 },
    );
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json(
      {
        error: `Image is ${(file.size / 1024 / 1024).toFixed(
          2,
        )} MB — maximum allowed is 1 MB.`,
      },
      { status: 400 },
    );
  }

  // ── resize + upload ──
  try {
    const inputBuffer = Buffer.from(await file.arrayBuffer());

    console.log(
      `[upload] Received: ${file.type} | ${(inputBuffer.length / 1024).toFixed(
        0,
      )} KB`,
    );

    // ✅ THIS IS THE FIX — resize to 1200px max + convert to WebP
    const resizedBuffer = await sharp(inputBuffer)
      .rotate() // handle EXIF orientation from phone cameras
      .resize(MAX_DIMENSION, MAX_DIMENSION, {
        fit: "inside",
        withoutEnlargement: true, // never upscale small images
      })
      .webp({ quality: TARGET_QUALITY, effort: 4 })
      .toBuffer();

    console.log(
      `[upload] Resized → ${(resizedBuffer.length / 1024).toFixed(0)} KB WebP`,
    );

    const key = `menu-items/${randomUUID()}.webp`;

    await r2.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
        Body: resizedBuffer, // ← 60-100 KB WebP
        ContentType: "image/webp", // ← always webp
        CacheControl: "public, max-age=31536000, immutable",
      }),
    );

    const url = `${R2_PUBLIC_URL}/${key}`;
    console.log(`[upload] ✅ ${url}`);

    return NextResponse.json(
      {
        url,
        original_bytes: inputBuffer.length,
        final_bytes: resizedBuffer.length,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("Menu image upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload image" },
      { status: 500 },
    );
  }
}
