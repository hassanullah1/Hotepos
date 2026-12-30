"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useAdminAuth } from "@/providers/AdminAuthProvider";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { NAV_ITEMS } from "./AdminSidebar";

export default function RouteGuard({ children }) {
  const pathname = usePathname();
  const { role } = useAdminAuth();
  const [keys, setKeys] = useState(null);
  const isAdmin = role === "admin" || role === "super_admin";

  useEffect(() => {
    if (!role || isAdmin) return;
    fetchWithAuth("/api/owner/sections")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setKeys(data?.section_keys ?? []))
      .catch(() => setKeys([]));
  }, [role, isAdmin]);

  // the most specific menu item that matches this URL
  const item = NAV_ITEMS.filter(
    (i) =>
      pathname === i.href ||
      (i.href !== "/admin" && pathname.startsWith(i.href + "/")),
  ).sort((a, b) => b.href.length - a.href.length)[0];

  if (!item) return children;

  const needsPlan = item.requiresSection && !isAdmin;
  if (needsPlan && keys === null) return <p className="p-10">Loading…</p>;

  const allowed =
    item.roles.includes(role) &&
    (!needsPlan || keys.includes(item.requiresSection));

  if (allowed) return children;

  return (
    <div className="p-10 text-center">
      <h1 className="text-xl font-semibold">
        You don’t have access to this page
      </h1>
      <Link href="/admin/profile" className="mt-4 inline-block underline">
        Go to your profile
      </Link>
    </div>
  );
}
