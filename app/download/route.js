import { readFile } from "fs/promises";
import path from "path";

export async function GET() {
  const filePath = path.join(process.cwd(), "public", "waiter.apk");
  const file = await readFile(filePath);

  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.android.package-archive",
      "Content-Disposition": 'attachment; filename="HotelApp.apk"',
      "Cache-Control": "no-store", // ⭐ was max-age=3600
    },
  });
}
