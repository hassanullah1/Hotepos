import { notFound } from "next/navigation";
import { getPublicMenuByToken } from "@/lib/public-menu";
import MenuClient from "./menu-client";

export const revalidate = 60;

export default async function PublicMenuPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const result = await getPublicMenuByToken(token);
  if ("error" in result) notFound();
  return <MenuClient data={result.data} />;
}
