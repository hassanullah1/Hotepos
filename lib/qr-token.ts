import { customAlphabet } from "nanoid";

const generate = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyz", 10);

export function generateQrToken(): string {
  return generate();
}

export function buildMenuUrl(token: string): string {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "https://melmah.app";
  return `${base}/m/${token}`;
}
