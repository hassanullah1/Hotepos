"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Utensils,
  Plus,
  Printer,
  X,
  Check,
  Minus,
  Table2,
  BedDouble,
  ShoppingBag,
  Receipt,
  RefreshCw,
  ImageOff,
  Search,
  UserPlus,
  Globe,
  Ban,
  Clock,
  Phone,
  Mail,
  User,
  MapPin,
  Navigation,
  Maximize2,
  Minimize2,
  LayoutGrid,
  PanelRight,
  PanelRightClose,
  PanelRightOpen,
  ShoppingCart,
  Pin,
  GripVertical,
  Monitor,
} from "lucide-react";
import { fetchWithAuth } from "@/lib/fetchWithAuth";
import { useAdminPreferences } from "@/providers/AdminPreferencesProvider";

const OPEN_STATUSES = ["open", "in_progress", "served"];

// How often to refresh ONLY the orders list (ms)
const POLL_INTERVAL = 15000;

const STATUS_BG: Record<string, string> = {
  open: "bg-sky-50 dark:bg-sky-950/40",
  in_progress: "bg-amber-50 dark:bg-amber-950/40",
  served: "bg-teal-50 dark:bg-teal-950/40",
  paid: "bg-emerald-50 dark:bg-emerald-950/40",
  closed: "bg-gray-100 dark:bg-gray-800/40",
  cancelled: "bg-red-50 dark:bg-red-950/40",
  rejected: "bg-rose-50 dark:bg-rose-950/40",
};
const STATUS_TEXT: Record<string, string> = {
  open: "text-sky-700 dark:text-sky-300",
  in_progress: "text-amber-700 dark:text-amber-300",
  served: "text-teal-700 dark:text-teal-300",
  paid: "text-emerald-700 dark:text-emerald-300",
  closed: "text-gray-500 dark:text-gray-400",
  cancelled: "text-red-600 dark:text-red-300",
  rejected: "text-rose-700 dark:text-rose-300",
};
const STATUS_DOT: Record<string, string> = {
  open: "bg-sky-500",
  in_progress: "bg-amber-500",
  served: "bg-teal-500",
  paid: "bg-emerald-500",
  closed: "bg-gray-400",
  cancelled: "bg-red-500",
  rejected: "bg-rose-600",
};

function escapeHtml(s: any) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c] as string,
  );
}

export default function OrdersPage() {
  const router = useRouter();
  const { t, dir } = useAdminPreferences();

  const [me, setMe] = useState<any>(null);
  const isOwner = me?.role === "hotel_owner";
  const isBranchManager = me?.role === "branch_manager";
  // Any role that is locked to a single branch (manager, waiter, ...)
  const isBranchStaff = !!me && !isOwner;
  const isWaiter = me?.role === "waiter";

  const [hotels, setHotels] = useState<any[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState("");
  const [branches, setBranches] = useState<any[]>([]);
  const [branchesHotelId, setBranchesHotelId] = useState("");
  const [loadingBranches, setLoadingBranches] = useState(false);
  const [branchId, setBranchId] = useState("");

  const branchesReady = !loadingBranches && branchesHotelId === selectedHotelId;

  const [tables, setTables] = useState<any[]>([]);
  const [roomStays, setRoomStays] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [customersHotelId, setCustomersHotelId] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [tableFilter, setTableFilter] = useState("");

  // ── DEFAULT: POS (not "all") ──
  const [sourceFilter, setSourceFilter] = useState("pos");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [draft, setDraft] = useState<any>(null);

  // ── Full-screen POS mode ──
  // design "drawer" = orders slide over the menu, design "dock" = orders panel docked beside the menu
  const [fullscreen, setFullscreen] = useState(false);
  const [design, setDesign] = useState<"drawer" | "dock">("drawer");
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("pos_design");
      if (saved === "drawer" || saved === "dock") {
        setDesign(saved);
      }
    } catch {}
  }, []);

  function changeDesign(d: "drawer" | "dock") {
    setDesign(d);
    try {
      localStorage.setItem("pos_design", d);
    } catch {}
  }

  // Esc closes full screen, page does not scroll behind it
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [fullscreen]);

  // Guards for polling
  const ordersInFlight = useRef(false);
  const branchRef = useRef("");
  useEffect(() => {
    branchRef.current = branchId;
  }, [branchId]);

  function handle401(res: Response) {
    if (res.status === 401) {
      router.push("/hotel/login");
      return true;
    }
    return false;
  }

  // Hotel id used for the customers list (owner → selected hotel, staff → own hotel)
  function resolveHotelId() {
    return (
      selectedHotelId ||
      me?.hotel_id ||
      me?.branch?.hotel_id ||
      branches.find((b: any) => b.id === branchId)?.hotel_id ||
      ""
    );
  }

  /* ───────────── Load current user ───────────── */
  useEffect(() => {
    (async () => {
      try {
        const res = await fetchWithAuth("/api/auth/me");
        if (!res.ok) {
          if (res.status === 401) return router.push("/hotel/login");
          throw new Error(t.common?.loadUserError || "Failed to load user");
        }
        const data = await res.json();
        setMe(data.user);
      } catch (err: any) {
        setError(err.message);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ───────────── Owner: hotels + branches ───────────── */
  useEffect(() => {
    if (!isOwner) return;
    (async () => {
      try {
        const res = await fetchWithAuth("/api/owners/hotel");

        if (handle401(res)) return;
        const data = await res.json();
        console.log(data);
        setHotels(data.hotels || []);
        const only = data.hotels?.length === 1 ? data.hotels[0].id : "";
        setSelectedHotelId(data.selectedHotelId || only || "");
      } catch (err: any) {
        setError(err.message);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner]);

  async function loadBranches(hotelId: string) {
    if (!hotelId) return;
    setLoadingBranches(true);
    setBranches([]);
    setBranchesHotelId("");
    try {
      const res = await fetchWithAuth(`/api/branches?hotel_id=${hotelId}`);
      if (handle401(res)) return;
      const data = await res.json();
      setSelectedHotelId((cur) => {
        if (cur === hotelId) {
          const list = data.branches || [];
          setBranches(list);
          setBranchesHotelId(hotelId);
          setError("");
          if (list.length === 1) setBranchId(list[0].id);
        }
        return cur;
      });
    } catch (err: any) {
      setError(err.message);
      setBranches([]);
      setBranchesHotelId("");
    } finally {
      setLoadingBranches(false);
    }
  }

  useEffect(() => {
    if (isOwner && selectedHotelId) {
      setBranchId("");
      setTableFilter("");
      setSourceFilter("pos");
      setDraft(null);
      loadBranches(selectedHotelId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner, selectedHotelId]);

  /* ───────────── Branch manager / waiter: fixed branch ───────────── */
  useEffect(() => {
    if (isBranchStaff && me?.branch?.id) {
      setBranchId(me.branch.id);
    } else if (isBranchStaff && me && !me.branch?.id) {
      setError(
        "Your account is not assigned to a branch. Ask the owner to assign you.",
      );
    }
  }, [isBranchStaff, me]);

  /* ───────────── Data loading ───────────── */

  // Tables, menu, room stays, customers: rarely change → load once per branch
  async function loadStatic() {
    const bid = branchId;
    if (!bid) return;
    const hotelId = resolveHotelId();

    const [tRes, mRes, rRes, cRes] = await Promise.all([
      fetchWithAuth(`/api/owners/dining-tables?branch_id=${bid}`),
      // only items that are available at THIS branch
      fetchWithAuth(`/api/owners/menu-items?branch_id=${bid}&available_only=1`),
      fetchWithAuth(`/api/owners/room-stays?branch_id=${bid}&status=active`),
      hotelId
        ? fetchWithAuth(`/api/owners/customers?hotel_id=${hotelId}`)
        : Promise.resolve(null),
    ]);

    // ignore if user switched branch while loading
    if (branchRef.current !== bid) return;

    if (
      tRes.status === 401 ||
      mRes.status === 401 ||
      rRes.status === 401 ||
      (cRes && cRes.status === 401)
    ) {
      router.push("/hotel/login");
      return;
    }

    if (!tRes.ok) throw new Error("Failed to load tables");
    if (!mRes.ok) throw new Error("Failed to load menu");

    setTables((await tRes.json()).tables || []);

    // keep only items available at this branch (server already filters;
    // this is a second safety net)
    const available = ((await mRes.json()).items || [])
      .filter((m: any) => m.is_available !== false)
      .sort((a: any, b: any) => {
        // 1) category sort_order first
        const ca = a.category?.sort_order ?? Number.MAX_SAFE_INTEGER;
        const cb = b.category?.sort_order ?? Number.MAX_SAFE_INTEGER;
        if (ca !== cb) return ca - cb;

        // 2) item sort_order inside the same category
        const sa = a.sort_order ?? 0;
        const sb = b.sort_order ?? 0;
        if (sa !== sb) return sa - sb;

        // 3) alphabetical fallback so the order is stable
        return String(a.name).localeCompare(String(b.name));
      });

    setMenuItems(available);

    // drop anything in the cart that is no longer available
    const okIds = new Set(available.map((m: any) => m.id));
    setDraft((prev: any) =>
      prev?.items
        ? {
            ...prev,
            items: prev.items.filter((ci: any) => okIds.has(ci.menu_item_id)),
          }
        : prev,
    );

    // 403 (role not allowed) → just no room service, page still works
    if (rRes.ok) setRoomStays((await rRes.json()).stays || []);
    else setRoomStays([]);

    if (cRes && cRes.ok) {
      setCustomers((await cRes.json()).customers || []);
    } else {
      setCustomers([]);
    }
    setCustomersHotelId(hotelId);
  }

  // Orders: the only thing that changes often → this is what we poll
  async function loadOrders({ silent = false }: { silent?: boolean } = {}) {
    const bid = branchId;
    if (!bid || ordersInFlight.current) return; // never overlap requests
    ordersInFlight.current = true;
    try {
      const res = await fetchWithAuth(`/api/owners/orders?branch_id=${bid}`);
      if (branchRef.current !== bid) return;
      if (res.status === 401) {
        router.push("/hotel/login");
        return;
      }
      if (!res.ok) throw new Error("Failed to load orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (err: any) {
      if (!silent) setError(err.message);
    } finally {
      ordersInFlight.current = false;
    }
  }

  // Full refresh (first load + manual refresh button)
  async function loadAll() {
    if (!branchId) return;
    setLoading(true);
    setError("");
    try {
      await Promise.all([loadStatic(), loadOrders()]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (branchId) {
      setTableFilter("");
      setSourceFilter("pos");
      setDraft(null);
      setOrders([]);
      ordersInFlight.current = false;
      loadAll();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  // Poll ONLY orders, only while the tab is visible
  useEffect(() => {
    if (!branchId) return;

    const tick = () => {
      if (document.visibilityState === "visible") {
        loadOrders({ silent: true });
      }
    };
    const id = setInterval(tick, POLL_INTERVAL);
    document.addEventListener("visibilitychange", tick); // refresh when tab is shown again

    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchId]);

  /* ───────────── Derived data ───────────── */

  const openOrders = useMemo(
    () => orders.filter((o: any) => OPEN_STATUSES.includes(o.status)),
    [orders],
  );

  const visibleOrders = useMemo(() => {
    let list = openOrders;

    if (sourceFilter === "pos") {
      list = list.filter(
        (o: any) => o.source === "pos" || !o.source || o.source === null,
      );
    } else if (sourceFilter === "online") {
      list = list.filter((o: any) => o.source === "customer");
    } else if (sourceFilter === "qr") {
      list = list.filter((o: any) => o.source === "qr");
    }

    if (tableFilter) {
      list = list.filter((o: any) => o.table?.id === tableFilter);
    }

    return list;
  }, [openOrders, tableFilter, sourceFilter]);

  const openCountByTable = useMemo(() => {
    const map: Record<string, number> = {};
    for (const o of openOrders) {
      const key = o.table?.id || "_no_table";
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [openOrders]);

  const sourceCounts = useMemo(
    () => ({
      pos: openOrders.filter(
        (o: any) => o.source === "pos" || !o.source || o.source === null,
      ).length,
      online: openOrders.filter((o: any) => o.source === "customer").length,
      qr: openOrders.filter((o: any) => o.source === "qr").length,
    }),
    [openOrders],
  );

  const draftTotal = useMemo(() => {
    if (!draft) return 0;
    return draft.items.reduce((s: number, ci: any) => {
      const item = menuItems.find((m: any) => m.id === ci.menu_item_id);
      return s + (item ? Number(item.price) * ci.quantity : 0);
    }, 0);
  }, [draft, menuItems]);

  /* ───────────── Draft helpers ───────────── */

  // ── Customer display (second screen) ──
  const [shownId, setShownId] = useState<string | null>(null);

  useEffect(() => {
    if (draft) setShownId(null);
  }, [draft]);

  useEffect(() => {
    const picked = orders.find(
      (o: any) =>
        o.id === shownId && !["cancelled", "rejected"].includes(o.status),
    );
    const useDraft =
      !picked && draft && (draft.items.length > 0 || draft.mode === "add");
    const order =
      picked || (useDraft && orders.find((o: any) => o.id === draft.orderId));

    const lines = (order ? order.items : []).map((i: any) => ({
      name: i.name,
      quantity: i.quantity,
      total: Number(i.line_total),
    }));

    if (useDraft) {
      for (const ci of draft.items) {
        const m = menuItems.find((x: any) => x.id === ci.menu_item_id);
        if (m)
          lines.push({
            name: m.name,
            quantity: ci.quantity,
            total: Number(m.price) * ci.quantity,
          });
      }
    }

    const total =
      Number(order ? order.total_amount : 0) + (useDraft ? draftTotal : 0);

    try {
      localStorage.setItem(
        "customer_display",
        JSON.stringify({ lines, total, paid: picked?.status === "paid" }),
      );
    } catch {}
  }, [shownId, orders, draft, draftTotal, menuItems]);

  useEffect(() => {
    if (!menuItems.length) return;
    try {
      localStorage.setItem(
        "customer_menu",
        JSON.stringify(
          menuItems.map((m: any) => ({
            name: m.name,
            price: Number(m.price),
            image: m.image_url,
          })),
        ),
      );
    } catch {}
  }, [menuItems]);

  function defaultScope() {
    return "takeaway";
  }

  function pickTable(id: string) {
    setDraft((prev: any) => ({
      mode: prev?.mode || "new",
      orderId: prev?.orderId,
      items: prev?.items || [],
      scope: "table",
      tableId: id,
      roomStayId: null,
      customerId: prev?.customerId || "",
    }));
  }

  function pickRoom(stayId: string) {
    const stay = roomStays.find((s: any) => s.id === stayId);
    setDraft((prev: any) => ({
      mode: prev?.mode || "new",
      orderId: prev?.orderId,
      items: prev?.items || [],
      scope: "room",
      tableId: null,
      roomStayId: stayId,
      customerId: stay?.customer?.id || prev?.customerId || "",
    }));
  }

  function setScope(scope: string) {
    setDraft((prev: any) => ({
      mode: prev?.mode || "new",
      orderId: prev?.orderId,
      items: prev?.items || [],
      scope,
      tableId: scope === "table" ? prev?.tableId || "" : null,
      roomStayId: scope === "room" ? prev?.roomStayId || "" : null,
      customerId: prev?.customerId || "",
    }));
  }

  function setCustomer(customerId: string) {
    setDraft((prev: any) => ({
      mode: prev?.mode || "new",
      orderId: prev?.orderId,
      items: prev?.items || [],
      scope: prev?.scope || defaultScope(),
      tableId: prev?.tableId || "",
      roomStayId: prev?.roomStayId || "",
      customerId,
    }));
  }

  function handleCustomerCreated(customer: any) {
    if (!customer) return;
    setCustomers((prev: any[]) => {
      if (prev.some((c) => c.id === customer.id)) return prev;
      return [customer, ...prev];
    });
    setCustomer(customer.id);
  }

  function addItem(menuItemId: string) {
    setDraft((prev: any) => {
      const base = prev || {
        mode: "new",
        scope: defaultScope(),
        tableId: "",
        roomStayId: "",
        customerId: "",
        items: [],
      };
      const ex = base.items.find((i: any) => i.menu_item_id === menuItemId);
      if (ex) {
        return {
          ...base,
          items: base.items.map((i: any) =>
            i.menu_item_id === menuItemId
              ? { ...i, quantity: i.quantity + 1 }
              : i,
          ),
        };
      }
      return {
        ...base,
        items: [...base.items, { menu_item_id: menuItemId, quantity: 1 }],
      };
    });
  }

  function decItem(menuItemId: string) {
    setDraft((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items
          .map((i: any) =>
            i.menu_item_id === menuItemId
              ? { ...i, quantity: i.quantity - 1 }
              : i,
          )
          .filter((i: any) => i.quantity > 0),
      };
    });
  }

  function removeItem(menuItemId: string) {
    setDraft((prev: any) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.filter((i: any) => i.menu_item_id !== menuItemId),
      };
    });
  }

  function cancelDraft() {
    setDraft(null);
  }

  function startAddToOrder(orderId: string) {
    setError("");
    setDraft({ mode: "add", orderId, items: [] });
  }

  /* ───────────── Mutations ───────────── */

  async function submitDraft() {
    if (!draft || draft.items.length === 0) return;

    if (draft.mode === "new") {
      if (draft.scope === "table" && !draft.tableId) {
        setError("Choose a table first");
        return;
      }
      if (draft.scope === "room" && !draft.roomStayId) {
        setError("Choose a room first");
        return;
      }
    }

    setSaving(true);
    setError("");
    try {
      if (draft.mode === "new") {
        const res = await fetchWithAuth(`/api/owners/orders`, {
          method: "POST",
          body: JSON.stringify({
            branch_id: branchId,
            table_id: draft.scope === "table" ? draft.tableId : null,
            room_stay_id: draft.scope === "room" ? draft.roomStayId : null,
            customer_id: draft.customerId || null,
            order_type:
              draft.scope === "room"
                ? "room_service"
                : draft.scope === "takeaway"
                  ? "takeaway"
                  : "dine_in",
            items: draft.items,
          }),
        });
        if (handle401(res)) return;
        const data = await res.json();
        if (!res.ok) {
          // an item was switched off meanwhile → refresh the menu + cart
          if (String(data.error || "").startsWith("Not available")) {
            loadStatic().catch(() => {});
          }
          return setError(data.error || "Failed to create order");
        }
        setOrders((prev) => [data.order, ...prev]);

        if (draft.scope === "room") loadStatic().catch(() => {});
        cancelDraft();
      } else {
        let lastOrder = null;
        for (const line of draft.items) {
          const res = await fetchWithAuth(
            `/api/owners/orders/${draft.orderId}/items`,
            {
              method: "POST",
              body: JSON.stringify({
                menu_item_id: line.menu_item_id,
                quantity: line.quantity,
              }),
            },
          );
          if (handle401(res)) return;
          const data = await res.json();
          if (!res.ok) {
            if (String(data.error || "").startsWith("Not available")) {
              loadStatic().catch(() => {});
            }
            return setError(data.error || "Failed to add item");
          }
          lastOrder = data.order;
        }

        if (lastOrder)
          setOrders((prev) =>
            prev.map((o: any) => (o.id === lastOrder.id ? lastOrder : o)),
          );
        cancelDraft();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function updateOrderStatus(orderId: string, status: string) {
    try {
      const res = await fetchWithAuth(`/api/owners/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (handle401(res)) return;
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to update order");
      setOrders((prev) =>
        prev.map((o: any) => (o.id === orderId ? data.order : o)),
      );
      if (status === "paid") {
        setShownId(orderId);
        setTimeout(() => setShownId((c) => (c === orderId ? null : c)), 8000);
      }
      setError("");
    } catch (err: any) {
      setError(err.message);
    }
  }

  async function rejectOrder(orderId: string) {
    if (
      !confirm(
        "Reject this order? The customer will be notified and the order will be closed.",
      )
    )
      return;
    await updateOrderStatus(orderId, "rejected");
  }

  async function cancelOrder(orderId: string) {
    if (!confirm("Cancel this order?")) return;
    await updateOrderStatus(orderId, "cancelled");
  }

  async function removeOrderItem(orderId: string, itemId: string) {
    try {
      const res = await fetchWithAuth(
        `/api/owners/orders/${orderId}/items?item_id=${itemId}`,
        { method: "DELETE" },
      );
      if (handle401(res)) return;
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Failed to remove item");
      setOrders((prev) =>
        prev.map((o: any) => (o.id === orderId ? data.order : o)),
      );
    } catch (err: any) {
      setError(err.message);
    }
  }

  function printOrder(order: any) {
    let target = "Takeaway";
    const hotelName = hotels[0]?.name || "";
    const branch = branches.find((b: any) => b.id === branchId) || null;
    const branchName = branch?.name || "";
    const branchPhone = branch?.phone || "";
    const branchAddress = [branch?.address, branch?.city]
      .filter(Boolean)
      .join(", ");
    if (order.room_stay?.room?.room_number) {
      target = `Room ${order.room_stay.room.room_number}`;
      if (order.room_stay.guest_name)
        target += ` — ${order.room_stay.guest_name}`;
    } else if (order.table?.table_number) {
      target = `Table ${order.table.table_number}`;
    } else if (order.source === "customer") {
      target = "Online order";
    }

    const d = order.online_details;
    const buyer = order.buyer || {};
    const isDelivery = order.order_type === "delivery";

    const created = new Date(order.created_at).toLocaleString();
    const rowsHtml = order.items
      .map(
        (i: any) => `<tr>
      <td style="text-align:right; overflow-wrap:anywhere"><bdi>${escapeHtml(i.name)}</bdi> × ${i.quantity}</td>
      <td style="text-align:left; white-space:nowrap; vertical-align:top">${Number(i.line_total).toFixed(2)}</td>
    </tr>`,
      )
      .join("");

    const deliveryBlock = d
      ? `
        <hr/>
        <div><strong>${isDelivery ? "DELIVERY TO" : "PICKUP BY"}</strong></div>
        <div>${escapeHtml(d.contact_name || buyer.full_name || "")}</div>
        <div>TEL: ${escapeHtml(d.contact_phone || buyer.phone || "")}</div>
        ${
          isDelivery && d.delivery_address
            ? `<div>${escapeHtml(d.delivery_address)}${
                d.delivery_city ? `, ${escapeHtml(d.delivery_city)}` : ""
              }</div>`
            : ""
        }
        ${
          isDelivery && d.delivery_notes
            ? `<div class="muted">Note: ${escapeHtml(d.delivery_notes)}</div>`
            : ""
        }
      `
      : "";

    const html = `<!doctype html><html><head><meta charset="utf-8"/>
  <title>${escapeHtml(order.order_number)}</title>
  <style>
    /* 80mm roll, height follows the content, no margins → no header/footer, no extra paper */
    @page { size: 80mm auto; margin: 0; }
    html, body { margin: 0; padding: 0; height: auto; }
    body {
      width: 68mm; 
      box-sizing: border-box;              /* use 48mm for 58mm printers */
      padding: 2mm 2mm 0 2mm;   /* no bottom padding */
      font-family: ui-monospace, Menlo, monospace;
      font-size: 14px;
      line-height: 1.3;
    }
    .h-name { font-size: 17px; font-weight: 700; margin-bottom: 1mm; }
    .muted { color: #000; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    td { padding: 2px 0; }
    hr { border: none; border-top: 1px dashed #000; margin: 4px 0; }
   .total { display: flex; justify-content: space-between; font-weight: 700; font-size: 13px; }
    .center { text-align: center; }
    @media print {
      body { -webkit-print-color-adjust: exact; }
    }
  </style></head><body>
<div class="center" dir="rtl">
  ${hotelName ? `<div class="h-name">${escapeHtml(hotelName)}</div>` : ""}
  ${branchName ? `<div class="b-name">څانګه: ${escapeHtml(branchName)}</div>` : ""}
  ${branchPhone ? `<div>موبایل: ${escapeHtml(branchPhone)}</div>` : ""}
  ${branchAddress ? `<div class="muted">آدرس: ${escapeHtml(branchAddress)}</div>` : ""}
</div>
<div class="center">
  <div class="muted">${escapeHtml(target)} · ${created}</div>
</div>
  ${deliveryBlock}
  <hr/>
  <table dir="rtl">${rowsHtml}</table>
  <hr/>
  <div class="total" dir="rtl">
  <span>TOTAL</span>
  <span>${Number(order.total_amount).toFixed(2)}</span>
</div>
  ${order.notes ? `<hr/><div class="muted">Note: ${escapeHtml(order.notes)}</div>` : ""}
  <hr/>
  <div class="center muted">${escapeHtml(order.order_number)}</div>
  <script>
    window.onload = () => {
      window.print();
    };
    window.onafterprint = () => window.close();
  </script>
  </body></html>`;
    const w = window.open("", "_blank", "width=360,height=640");
    if (!w) return;
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  /* ───────────── Render ───────────── */

  if (!me) {
    return (
      <div
        className="min-h-screen bg-[#F4FAF9] dark:bg-[#0B2624] p-6 flex items-center justify-center"
        dir={dir}
      >
        <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
          {t.common?.loading || "Loading..."}
        </p>
      </div>
    );
  }

  const isOnlineView = sourceFilter === "online";

  const menuPanelProps = {
    draft,
    tables,
    roomStays,
    customers,
    customersHotelId,
    onCustomerCreated: handleCustomerCreated,
    menuItems,
    draftTotal,
    onPickTable: pickTable,
    onPickRoom: pickRoom,
    onSetScope: setScope,
    onSetCustomer: setCustomer,
    onAddItem: addItem,
    onDecItem: decItem,
    onRemoveItem: removeItem,
    onCancel: cancelDraft,
    onSubmit: submitDraft,
    saving,
    t,
  };

  return (
    <div className="min-h-screen p-4" dir={dir}>
      <div className="max-w-7xl mx-auto">
        {/* ═══ HEADER ═══ */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Utensils className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-lg font-semibold text-teal-950 dark:text-teal-50 leading-tight whitespace-nowrap">
                {t.orders?.title || "Orders"}
              </h1>

              {isOwner && (
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  disabled={!branchesReady || branches.length === 0}
                  className="bg-transparent border border-teal-200 dark:border-teal-800 rounded-full px-3 py-1 text-xs text-teal-800 dark:text-teal-200 focus:outline-none disabled:opacity-50"
                >
                  {!branchesReady && <option>Loading…</option>}
                  {branchesReady && branches.length === 0 && (
                    <option>No branches</option>
                  )}
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
              {isBranchStaff && (
                <span className="text-xs text-teal-700/70 dark:text-teal-300/70 whitespace-nowrap">
                  {me.branch?.name || t.branch?.branchLabel || "Branch"}
                </span>
              )}
            </div>
          </div>

          {/* Source tabs — POS / Online / QR */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              {
                key: "pos",
                label: "POS",
                count: sourceCounts.pos,
                icon: ShoppingBag,
                activeCls: "bg-teal-600 text-white",
              },
              {
                key: "online",
                label: "Online",
                count: sourceCounts.online,
                icon: Globe,
                activeCls: "bg-emerald-600 text-white",
              },
              {
                key: "qr",
                label: "QR",
                count: sourceCounts.qr,
                icon: Table2,
                activeCls: "bg-blue-600 text-white",
              },
            ]
              .filter(
                (f) => f.key === "pos" || f.count > 0 || sourceFilter === f.key,
              )
              .map((f) => {
                const Icon = f.icon;
                const active = sourceFilter === f.key;
                return (
                  <button
                    key={f.key}
                    onClick={() => setSourceFilter(f.key)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                      active
                        ? f.activeCls
                        : "bg-white dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                    }`}
                  >
                    <Icon className="h-3 w-3 opacity-80" />
                    {f.label}
                    <span
                      className={`text-[10px] font-semibold rounded-full px-1.5 ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200"
                      }`}
                    >
                      {f.count}
                    </span>
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-2">
            {/* Open customer screen */}
            <button
              onClick={() =>
                window.open(
                  "/customer-display",
                  "customer_display",
                  "width=1024,height=768",
                )
              }
              title="Open customer screen"
              className="h-9 w-9 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40"
            >
              <Monitor className="h-4 w-4" />
            </button>
            {/* Order history link: hidden for waiters */}
            {!isWaiter && (
              <Link
                href="/admin/owners/online-orders"
                title="Online order history"
                className="inline-flex items-center gap-1.5 h-9 rounded-full px-3 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 text-xs font-semibold"
              >
                <Globe className="h-3.5 w-3.5" />
                History
              </Link>
            )}

            {/* Full-screen POS */}
            <button
              onClick={() => setFullscreen(true)}
              disabled={!branchId}
              title="Full screen POS"
              className="h-9 w-9 rounded-full flex items-center justify-center bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors disabled:opacity-40"
            >
              <Maximize2 className="h-4 w-4" />
            </button>

            <button
              onClick={() => loadAll()}
              disabled={!branchId || loading}
              title="Refresh"
              className="h-9 w-9 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-40"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-2 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {/* ═══ TABLE FILTER — POS & QR only ═══ */}
        {!isOnlineView && tables.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            <button
              onClick={() => setTableFilter("")}
              className={`text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                tableFilter === ""
                  ? "bg-teal-600 text-white"
                  : "bg-white dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-900/40"
              }`}
            >
              All tables
            </button>
            {tables.map((tb: any) => {
              const count = openCountByTable[tb.id] || 0;
              const active = tableFilter === tb.id;
              return (
                <button
                  key={tb.id}
                  onClick={() => setTableFilter(active ? "" : tb.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full transition-colors ${
                    active
                      ? "bg-teal-600 text-white"
                      : "bg-white dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                  }`}
                >
                  <Table2 className="h-3 w-3 opacity-70" />
                  {tb.table_number}
                  {count > 0 && (
                    <span
                      className={`text-[10px] font-semibold rounded-full px-1.5 ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ═══ MAIN CONTENT ═══ */}
        {isOnlineView ? (
          /* ── ONLINE: full-width cards only, NO menu panel ── */
          <div className="space-y-2">
            {loading && orders.length === 0 ? (
              [...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="h-24 rounded-xl bg-teal-100/40 dark:bg-teal-900/20 animate-pulse"
                />
              ))
            ) : visibleOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-16 rounded-2xl border border-dashed border-emerald-300 dark:border-emerald-800">
                <Globe className="h-7 w-7 text-emerald-300 dark:text-emerald-700 mb-2" />
                <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
                  No online orders waiting.
                </p>
                <p className="text-xs text-teal-700/50 dark:text-teal-300/50 mt-1">
                  New online orders will appear here automatically.
                </p>
                {!isWaiter && (
                  <Link
                    href="/admin/owners/online-orders"
                    className="mt-3 text-[11px] font-semibold underline text-emerald-700 dark:text-emerald-300"
                  >
                    View order history →
                  </Link>
                )}
              </div>
            ) : (
              visibleOrders.map((o: any) => (
                <OrderRow
                  key={o.id}
                  order={o}
                  active={false}
                  onPrint={() => printOrder(o)}
                  onShow={() => setShownId(o.id)}
                  onStatus={(s: string) => updateOrderStatus(o.id, s)}
                  onCancel={() => cancelOrder(o.id)}
                  onReject={() => rejectOrder(o.id)}
                  onAddItem={() => {}}
                  onRemoveItem={() => {}}
                  t={t}
                />
              ))
            )}
          </div>
        ) : (
          /* ── POS / QR: grid with cards + menu panel ── */
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-4">
            <div className="space-y-2 min-w-0">
              {loading && orders.length === 0 ? (
                [...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-xl bg-teal-100/40 dark:bg-teal-900/20 animate-pulse"
                  />
                ))
              ) : visibleOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-12 rounded-2xl border border-dashed border-teal-200 dark:border-teal-800">
                  <Receipt className="h-6 w-6 text-teal-300 dark:text-teal-700 mb-2" />
                  <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
                    {sourceFilter === "qr"
                      ? "No QR orders waiting."
                      : "No open orders yet."}
                  </p>
                </div>
              ) : (
                visibleOrders.map((o: any) => (
                  <OrderRow
                    key={o.id}
                    order={o}
                    active={draft?.mode === "add" && draft.orderId === o.id}
                    onPrint={() => printOrder(o)}
                    onShow={() => setShownId(o.id)}
                    onStatus={(s: string) => updateOrderStatus(o.id, s)}
                    onCancel={() => cancelOrder(o.id)}
                    onReject={() => rejectOrder(o.id)}
                    onAddItem={() => startAddToOrder(o.id)}
                    onRemoveItem={(iid: string) => removeOrderItem(o.id, iid)}
                    t={t}
                  />
                ))
              )}
            </div>

            <aside className="lg:sticky lg:top-4 h-fit">
              <MenuPanel {...menuPanelProps} />
            </aside>
          </div>
        )}
      </div>

      {/* ═══ FULL-SCREEN POS ═══ */}
      {fullscreen && (
        <PosFullscreen
          dir={dir}
          design={design}
          onDesign={changeDesign}
          panelOpen={panelOpen}
          setPanelOpen={setPanelOpen}
          onExit={() => setFullscreen(false)}
          onRefresh={() => loadAll()}
          loading={loading}
          error={error}
          onDismissError={() => setError("")}
          branchName={
            isOwner
              ? branches.find((b: any) => b.id === branchId)?.name
              : me.branch?.name
          }
          menuItems={menuItems}
          draft={draft}
          draftTotal={draftTotal}
          onAddItem={addItem}
          sourceFilter={sourceFilter}
          setSourceFilter={setSourceFilter}
          sourceCounts={sourceCounts}
          visibleOrders={visibleOrders}
          openCount={openOrders.length}
          newCount={openOrders.filter((o: any) => o.status === "open").length}
          renderOrder={(o: any, onAddToOrder: () => void) => (
            <OrderRow
              key={o.id}
              compact
              order={o}
              active={draft?.mode === "add" && draft.orderId === o.id}
              onPrint={() => printOrder(o)}
              onShow={() => setShownId(o.id)}
              onStatus={(s: string) => updateOrderStatus(o.id, s)}
              onCancel={() => cancelOrder(o.id)}
              onReject={() => rejectOrder(o.id)}
              onAddItem={() => {
                startAddToOrder(o.id);
                onAddToOrder();
              }}
              onRemoveItem={(iid: string) => removeOrderItem(o.id, iid)}
              t={t}
            />
          )}
          menuPanelProps={menuPanelProps}
          t={t}
        />
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   PosFullscreen — whole-screen menu + hover-to-peek orders panel
   • Hover the edge handle  → panel peeks open (menu stays usable)
   • Click handle / click inside the panel / press "O" → panel is pinned
   • Design "drawer": pinned panel slides over the menu with a dim backdrop
   • Design "dock":   pinned panel pushes the menu so both stay visible
   ═══════════════════════════════════════════════ */
function PosFullscreen({
  dir,
  design,
  onDesign,
  panelOpen,
  setPanelOpen,
  onExit,
  onRefresh,
  loading,
  error,
  onDismissError,
  branchName,
  menuItems,
  draft,
  draftTotal,
  onAddItem,
  sourceFilter,
  setSourceFilter,
  sourceCounts,
  visibleOrders,
  openCount,
  newCount,
  renderOrder,
  menuPanelProps,
  t,
}: any) {
  const [tab, setTab] = useState<"cart" | "orders">("cart");
  const [peek, setPeek] = useState(false);
  const openTimer = useRef<any>(null);
  const closeTimer = useRef<any>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<any>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const [barPos, setBarPos] = useState<{ x: number; y: number } | null>(null);
  const isDrawer = design === "drawer";
  const visible = panelOpen || peek;

  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
    },
    [],
  );

  function peekOpen() {
    clearTimeout(closeTimer.current);
    clearTimeout(openTimer.current);
    // tiny intent delay so a mouse passing by does not trigger it
    openTimer.current = setTimeout(() => setPeek(true), 120);
  }
  function peekClose() {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
    if (panelOpen) return;
    closeTimer.current = setTimeout(() => setPeek(false), 350);
  }
  function pin(nextTab?: "cart" | "orders") {
    if (nextTab) setTab(nextTab);
    clearTimeout(closeTimer.current);
    setPeek(false);
    setPanelOpen(true);
  }
  function closePanel() {
    setPeek(false);
    setPanelOpen(false);
  }

  // ── draggable checkout bar ──
  useEffect(() => {
    try {
      const v = localStorage.getItem("pos_bar");
      if (v) setBarPos(JSON.parse(v));
    } catch {}
  }, []);

  function startDrag(e: any) {
    const bar = barRef.current;
    const box = contentRef.current;
    if (!bar || !box) return;
    const b = bar.getBoundingClientRect();
    const c = box.getBoundingClientRect();
    dragRef.current = {
      dx: e.clientX - b.left,
      dy: e.clientY - b.top,
      c,
      w: b.width,
      h: b.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    const start = { x: b.left - c.left, y: b.top - c.top };
    lastPos.current = start;
    setBarPos(start);
    e.preventDefault();
  }
  function moveDrag(e: any) {
    const d = dragRef.current;
    if (!d) return;
    const x = Math.min(
      Math.max(0, e.clientX - d.c.left - d.dx),
      d.c.width - d.w,
    );
    const y = Math.min(
      Math.max(0, e.clientY - d.c.top - d.dy),
      d.c.height - d.h,
    );
    lastPos.current = { x, y };
    setBarPos({ x, y });
  }
  function endDrag() {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      localStorage.setItem("pos_bar", JSON.stringify(lastPos.current));
    } catch {}
  }
  function resetBar() {
    setBarPos(null);
    try {
      localStorage.removeItem("pos_bar");
    } catch {}
  }

  // keyboard: "O" toggles the orders panel
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "o" || e.key === "O") {
        if (panelOpen) closePanel();
        else pin();
      }
    };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panelOpen]);

  const cartQty = useMemo(() => {
    const map: Record<string, number> = {};
    for (const i of draft?.items || []) map[i.menu_item_id] = i.quantity;
    return map;
  }, [draft]);
  const cartCount = (draft?.items || []).reduce(
    (s: number, i: any) => s + i.quantity,
    0,
  );

  // where will this order go? (shown in the checkout bar)
  const ctx = useMemo(() => {
    const { tables, roomStays } = menuPanelProps;
    if (draft?.mode === "add") return { label: "Adding to order", ready: true };
    const scope = draft?.scope || "takeaway";
    if (scope === "takeaway") return { label: "Takeaway", ready: true };
    if (scope === "room") {
      const s = roomStays.find((x: any) => x.id === draft?.roomStayId);
      return s
        ? { label: `Room ${s.room?.room_number || ""}`, ready: true }
        : { label: "Choose a room", ready: false };
    }
    const tb = tables.find((x: any) => x.id === draft?.tableId);
    return tb
      ? { label: `Table ${tb.table_number}`, ready: true }
      : { label: "Choose a table", ready: false };
  }, [draft, menuPanelProps]);

  /* ── menu tiles (plain function, NOT a component → no remount/flicker) ── */
  const renderTile = (m: any) => {
    const qty = cartQty[m.id] || 0;

    if (isDrawer) {
      // Design 1 — image on top, details below
      return (
        <button
          key={m.id}
          onClick={() => onAddItem(m.id)}
          className={`group relative text-start rounded-2xl overflow-hidden bg-white dark:bg-teal-950/60 border outline-none transition-all duration-200 motion-reduce:transition-none hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/10 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-teal-500 ${
            qty > 0
              ? "border-teal-500 ring-2 ring-teal-500/30"
              : "border-teal-100 dark:border-teal-800 hover:border-teal-400"
          }`}
        >
          <div className="relative aspect-[4/3] bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-900/40 dark:to-teal-950 overflow-hidden flex items-center justify-center">
            {m.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={m.image_url}
                alt={m.name}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
            ) : (
              <ImageOff className="h-7 w-7 text-teal-300 dark:text-teal-700" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="absolute bottom-2 end-2 h-10 w-10 rounded-full bg-white text-teal-700 shadow-lg flex items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
              <Plus className="h-5 w-5" />
            </span>
            {qty > 0 && (
              <span
                key={qty}
                className="pos-pop absolute top-2 start-2 min-w-[28px] h-7 px-1.5 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center shadow-md"
              >
                {qty}
              </span>
            )}
          </div>
          <div className="p-3">
            <div className="text-sm font-semibold text-teal-950 dark:text-teal-50 line-clamp-2 leading-snug min-h-[2.5rem]">
              {m.name}
            </div>
            <div className="mt-1.5 inline-flex rounded-full bg-teal-50 dark:bg-teal-900/50 px-2.5 py-0.5 text-sm font-bold text-teal-700 dark:text-teal-200 tabular-nums">
              {Number(m.price).toFixed(2)}
            </div>
          </div>
        </button>
      );
    }

    // Design 2 — full-bleed image tile with overlay text
    return (
      <button
        key={m.id}
        onClick={() => onAddItem(m.id)}
        className={`group relative aspect-square text-start rounded-2xl overflow-hidden bg-gradient-to-br from-teal-600 to-teal-800 outline-none transition-all duration-200 motion-reduce:transition-none hover:scale-[1.03] hover:shadow-2xl hover:shadow-teal-900/30 active:scale-95 focus-visible:ring-4 focus-visible:ring-teal-300 ${
          qty > 0 ? "ring-4 ring-amber-400" : ""
        }`}
      >
        {m.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={m.image_url}
            alt={m.name}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <ImageOff className="absolute top-1/3 left-1/2 -translate-x-1/2 h-8 w-8 text-white/30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
        <div className="absolute inset-0 bg-teal-400/0 group-hover:bg-teal-400/20 transition-colors" />
        <div className="absolute inset-x-0 bottom-0 p-3">
          <div className="text-sm font-semibold text-white line-clamp-2 leading-snug drop-shadow">
            {m.name}
          </div>
          <div className="mt-1 text-sm font-bold text-amber-300 tabular-nums">
            {Number(m.price).toFixed(2)}
          </div>
        </div>
        <span className="absolute top-2 end-2 h-9 w-9 rounded-full bg-white/95 text-teal-700 flex items-center justify-center opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-100 transition-all duration-200">
          <Plus className="h-4 w-4" />
        </span>
        {qty > 0 && (
          <span
            key={qty}
            className="pos-pop absolute top-2 start-2 min-w-[28px] h-7 px-1.5 rounded-full bg-amber-400 text-black text-xs font-bold flex items-center justify-center shadow-md"
          >
            {qty}
          </span>
        )}
      </button>
    );
  };

  const grid = (
    <div className="flex-1 min-h-0 overflow-y-auto p-4">
      {loading && menuItems.length === 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="aspect-[4/3] rounded-2xl bg-teal-100/50 dark:bg-teal-900/20 animate-pulse"
            />
          ))}
        </div>
      ) : menuItems.length === 0 ? (
        <p className="text-sm text-teal-700/70 dark:text-teal-300/70 py-16 text-center">
          {t.orders?.noMenu || "No menu items for this branch."}
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-3 pb-28 pe-6">
          {menuItems.map(renderTile)}
        </div>
      )}
    </div>
  );

  /* ── side panel content ── */
  const panel = (
    <div className="h-full flex flex-col bg-white dark:bg-[#0E2F2C] border-s border-teal-100 dark:border-teal-800/60">
      {!panelOpen && (
        <div className="flex items-center justify-center gap-1.5 bg-teal-600 text-white text-[11px] font-medium py-1">
          <Pin className="h-3 w-3" />
          Click anywhere to keep this open
        </div>
      )}

      <div className="flex items-center gap-1 p-2 border-b border-teal-100 dark:border-teal-800/60">
        <div className="flex-1 flex items-center gap-1 p-0.5 rounded-full bg-teal-50 dark:bg-teal-900/30">
          <button
            onClick={() => setTab("cart")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 h-9 rounded-full transition-all ${
              tab === "cart"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {draft?.mode === "add"
              ? t.orders?.addItem || "Add items"
              : t.orders?.newOrder || "New order"}
            {cartCount > 0 && (
              <span
                className={`text-[10px] rounded-full px-1.5 ${
                  tab === "cart"
                    ? "bg-white/25"
                    : "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200"
                }`}
              >
                {cartCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setTab("orders")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 h-9 rounded-full transition-all ${
              tab === "orders"
                ? "bg-teal-600 text-white shadow-sm"
                : "text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
            }`}
          >
            <Receipt className="h-3.5 w-3.5" />
            {t.orders?.title || "Orders"}
            <span
              className={`text-[10px] rounded-full px-1.5 ${
                tab === "orders"
                  ? "bg-white/25"
                  : newCount > 0
                    ? "bg-rose-500 text-white"
                    : "bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200"
              }`}
            >
              {openCount}
            </span>
          </button>
        </div>
        <button
          onClick={closePanel}
          title="Close"
          className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center text-teal-700 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0">
        {tab === "cart" ? (
          <MenuPanel {...menuPanelProps} composerOnly />
        ) : (
          <div className="h-full flex flex-col">
            <div className="flex items-center gap-1.5 flex-wrap px-3 py-2.5 border-b border-teal-100 dark:border-teal-800/60">
              {[
                {
                  key: "pos",
                  label: "POS",
                  count: sourceCounts.pos,
                  icon: ShoppingBag,
                },
                {
                  key: "online",
                  label: "Online",
                  count: sourceCounts.online,
                  icon: Globe,
                },
                {
                  key: "qr",
                  label: "QR",
                  count: sourceCounts.qr,
                  icon: Table2,
                },
              ]
                .filter(
                  (f) =>
                    f.key === "pos" || f.count > 0 || sourceFilter === f.key,
                )
                .map((f) => {
                  const Icon = f.icon;
                  const active = sourceFilter === f.key;
                  return (
                    <button
                      key={f.key}
                      onClick={() => setSourceFilter(f.key)}
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-3 h-8 rounded-full transition-colors ${
                        active
                          ? "bg-teal-600 text-white"
                          : "border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                      }`}
                    >
                      <Icon className="h-3 w-3 opacity-80" />
                      {f.label}
                      <span className="text-[10px] font-semibold opacity-80">
                        {f.count}
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
              {visibleOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center py-12 rounded-2xl border border-dashed border-teal-200 dark:border-teal-800">
                  <Receipt className="h-6 w-6 text-teal-300 dark:text-teal-700 mb-2" />
                  <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
                    All caught up — no open orders.
                  </p>
                </div>
              ) : (
                visibleOrders.map((o: any) =>
                  renderOrder(o, () => setTab("cart")),
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#F4FAF9] dark:bg-[#0B2624]"
    >
      <style>{`
        @keyframes pos-pop{0%{transform:scale(.4)}60%{transform:scale(1.3)}100%{transform:scale(1)}}
        .pos-pop{animation:pos-pop .3s ease-out}
        @media (prefers-reduced-motion:reduce){.pos-pop{animation:none}}
      `}</style>

      {/* top bar */}
      <div className="h-16 shrink-0 flex items-center justify-between gap-3 px-4 bg-white dark:bg-[#0E2F2C] border-b border-teal-100 dark:border-teal-800/60 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onExit}
            title="Exit full screen (Esc)"
            className="h-10 w-10 shrink-0 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 transition-colors"
          >
            <Minimize2 className="h-4 w-4" />
          </button>
          <div className="h-10 w-10 rounded-xl bg-teal-600 flex items-center justify-center text-white shrink-0">
            <Utensils className="h-5 w-5" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-sm font-semibold text-teal-950 dark:text-teal-50 truncate">
              {t.orders?.menu || "Menu"}
            </div>
            {branchName && (
              <div className="text-[11px] text-teal-700/70 dark:text-teal-300/70 truncate">
                {branchName}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-full bg-teal-50 dark:bg-teal-900/30">
            <button
              onClick={() => onDesign("drawer")}
              title="Design 1 — Drawer"
              className={`h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all ${
                isDrawer
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />1
            </button>
            <button
              onClick={() => onDesign("dock")}
              title="Design 2 — Dock"
              className={`h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium transition-all ${
                !isDrawer
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" />2
            </button>
          </div>

          <button
            onClick={onRefresh}
            disabled={loading}
            title="Refresh"
            className="h-10 w-10 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40 disabled:opacity-40"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          <button
            onClick={() => (panelOpen ? closePanel() : pin())}
            title={panelOpen ? "Close orders (O)" : "Open orders (O)"}
            className={`relative h-10 rounded-full px-4 inline-flex items-center gap-2 text-xs font-semibold transition-colors ${
              panelOpen
                ? "bg-teal-600 text-white"
                : "border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40"
            }`}
          >
            {panelOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {t.orders?.title || "Orders"}
            </span>
            <span
              className={`text-[11px] rounded-full px-1.5 py-0.5 ${
                panelOpen
                  ? "bg-white/25"
                  : newCount > 0
                    ? "bg-rose-500 text-white"
                    : "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200"
              }`}
            >
              {openCount}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="shrink-0 mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          <span>{error}</span>
          <button onClick={onDismissError} className="shrink-0">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* content */}
      <div ref={contentRef} className="relative flex-1 min-h-0 overflow-hidden">
        {/* menu (in dock design it makes room for the pinned panel) */}
        <div
          className={`h-full flex flex-col transition-[padding] duration-300 ease-out ${
            !isDrawer && panelOpen
              ? "ltr:pr-[min(440px,100vw)] rtl:pl-[min(440px,100vw)]"
              : ""
          }`}
        >
          {grid}
        </div>

        {/* checkout bar — drag the grip anywhere, double-click grip to reset */}
        {cartCount > 0 && !panelOpen && (
          <div
            ref={barRef}
            style={barPos ? { left: barPos.x, top: barPos.y } : undefined}
            className={`absolute z-10 w-[min(576px,calc(100%-2rem))] flex items-center gap-2 rounded-2xl bg-teal-900 text-white dark:bg-teal-100 dark:text-teal-950 shadow-2xl shadow-teal-950/40 pe-2 ps-1 py-2 ${
              barPos ? "" : "bottom-4 left-1/2 -translate-x-1/2"
            }`}
          >
            <div
              onPointerDown={startDrag}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDoubleClick={resetBar}
              title="Drag to move · double-click to reset"
              className="h-10 w-6 shrink-0 flex items-center justify-center cursor-grab active:cursor-grabbing touch-none opacity-60 hover:opacity-100"
            >
              <GripVertical className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative h-10 w-10 rounded-xl bg-white/15 dark:bg-teal-900/10 flex items-center justify-center shrink-0">
                <ShoppingCart className="h-5 w-5" />
                <span
                  key={cartCount}
                  className="pos-pop absolute -top-1.5 -end-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-400 text-black text-[11px] font-bold flex items-center justify-center"
                >
                  {cartCount}
                </span>
              </div>
              <div className="leading-tight min-w-0">
                <div className="text-base font-bold tabular-nums">
                  {draftTotal.toFixed(2)}
                </div>
                <div
                  className={`text-[11px] font-medium truncate ${
                    ctx.ready
                      ? "opacity-70"
                      : "text-amber-300 dark:text-amber-700"
                  }`}
                >
                  {ctx.label}
                </div>
              </div>
            </div>
            <div className="flex-1" />
            <button
              onClick={() => menuPanelProps.onCancel()}
              title="Clear"
              className="h-10 w-10 rounded-xl flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-white/10 dark:hover:bg-teal-900/10"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              onClick={() => pin("cart")}
              className="h-11 rounded-xl px-5 text-sm font-bold text-black bg-amber-400 hover:bg-amber-300 active:scale-95 transition-all"
            >
              Review &amp; send
            </button>
          </div>
        )}

        {/* backdrop — drawer design, pinned only */}
        {isDrawer && (
          <div
            onClick={closePanel}
            className={`absolute inset-0 z-20 bg-black/30 transition-opacity duration-300 ${
              panelOpen ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          />
        )}

        {/* edge handle: hover = peek, click = pin */}
        {!visible && (
          <button
            onMouseEnter={peekOpen}
            onMouseLeave={peekClose}
            onClick={() => pin()}
            title="Orders (O)"
            className="group absolute top-1/2 -translate-y-1/2 end-0 z-20 w-10 h-40 rounded-s-2xl bg-teal-600 hover:w-12 text-white shadow-lg flex flex-col items-center justify-center gap-2 transition-all duration-200"
          >
            {newCount > 0 && (
              <span className="absolute top-2 start-1/2 -translate-x-1/2 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75 animate-ping" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
              </span>
            )}
            <Receipt className="h-5 w-5" />
            <span className="text-sm font-bold tabular-nums">{openCount}</span>
            <PanelRightOpen className="h-4 w-4 opacity-70 group-hover:opacity-100" />
          </button>
        )}

        {/* the panel itself */}
        <aside
          aria-hidden={!visible}
          onMouseEnter={() => clearTimeout(closeTimer.current)}
          onMouseLeave={peekClose}
          onMouseDownCapture={() => {
            if (!panelOpen) pin();
          }}
          className={`absolute top-0 bottom-0 z-30 w-[min(440px,100vw)] transition-[right,left,visibility] duration-300 ease-out motion-reduce:transition-none ${
            visible
              ? "visible ltr:right-0 rtl:left-0"
              : "invisible ltr:-right-full rtl:-left-full"
          } ${
            !isDrawer && panelOpen
              ? "shadow-none"
              : "shadow-[0_0_40px_rgba(0,0,0,0.25)]"
          }`}
        >
          {panel}
        </aside>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   OrderRow — unified card
   ═══════════════════════════════════════════════ */
function OrderRow({
  order,
  active,
  compact = false,
  onPrint,
  onShow,
  onStatus,
  onCancel,
  onReject,
  onAddItem,
  onRemoveItem,
  t,
}: {
  order: any;
  active: boolean;
  compact?: boolean;
  onPrint: () => void;
  onShow: () => void;
  onStatus: (s: string) => void;
  onCancel: () => void;
  onReject: () => void;
  onAddItem: () => void;
  onRemoveItem: (itemId: string) => void;
  t: any;
}) {
  const isOnline = order.source === "customer";
  const isQr = order.source === "qr";
  const isPos = !isOnline && !isQr;

  const roomLabel = order.room_stay?.room?.room_number;
  const guestLabel =
    order.room_stay?.guest_name || order.room_stay?.customer?.full_name;
  const tableLabel = order.table?.table_number;

  const buyer = order.buyer || {};
  const onlineDetails = order.online_details;
  const isDelivery = order.order_type === "delivery";

  const isUnpaid = order.payment_status !== "paid";
  const blockedByPayment = (isQr || isOnline) && isUnpaid;

  const sourceBadge = isOnline
    ? { Icon: Globe, label: "Online", cls: "bg-emerald-600 text-white" }
    : isQr
      ? { Icon: Table2, label: "QR", cls: "bg-blue-600 text-white" }
      : { Icon: ShoppingBag, label: "POS", cls: "bg-teal-600 text-white" };
  const SourceIcon = sourceBadge.Icon;

  const contactName =
    onlineDetails?.contact_name || buyer.full_name || guestLabel || "";
  const contactPhone = onlineDetails?.contact_phone || buyer.phone || "";
  const deliveryAddress = onlineDetails?.delivery_address
    ? `${onlineDetails.delivery_address}${
        onlineDetails.delivery_city ? `, ${onlineDetails.delivery_city}` : ""
      }`
    : "";

  const hasGps =
    onlineDetails?.delivery_lat != null && onlineDetails?.delivery_lng != null;
  const mapHref = hasGps
    ? `https://www.google.com/maps?q=${onlineDetails.delivery_lat},${onlineDetails.delivery_lng}`
    : deliveryAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(deliveryAddress)}`
      : null;
  const directionsHref = hasGps
    ? `https://www.google.com/maps/dir/?api=1&destination=${onlineDetails.delivery_lat},${onlineDetails.delivery_lng}`
    : deliveryAddress
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(deliveryAddress)}`
      : null;

  return (
    <div
      className={`rounded-xl border overflow-hidden transition-colors ${
        active
          ? "border-teal-500 ring-2 ring-teal-500/30"
          : blockedByPayment
            ? "border-emerald-400 dark:border-emerald-700"
            : isOnline
              ? "border-emerald-200 dark:border-emerald-800"
              : isQr
                ? "border-blue-200 dark:border-blue-800"
                : "border-teal-200 dark:border-teal-800"
      } ${compact ? "bg-white dark:bg-teal-950/40" : STATUS_BG[order.status] || ""}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-teal-100 dark:border-teal-800/60 gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 rounded-md ${sourceBadge.cls} text-[11px] font-bold px-2 py-0.5 shrink-0`}
          >
            <SourceIcon className="h-3 w-3" />
            {sourceBadge.label}
          </span>

          {roomLabel ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 text-white text-[11px] font-bold px-2 py-0.5 shrink-0">
              <BedDouble className="h-3 w-3" />
              {roomLabel}
            </span>
          ) : tableLabel ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-teal-700 text-white text-[11px] font-bold px-2 py-0.5 shrink-0">
              <Table2 className="h-3 w-3" />
              {tableLabel}
            </span>
          ) : isPos ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-gray-500 text-white text-[11px] font-bold px-2 py-0.5 shrink-0">
              <ShoppingBag className="h-3 w-3" />
              TA
            </span>
          ) : null}

          {blockedByPayment && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 dark:text-amber-200">
              <Clock className="h-3 w-3" />
              Unpaid
            </span>
          )}

          {!compact && (
            <span
              className={`inline-flex items-center gap-1 rounded-full bg-white/70 dark:bg-teal-950/40 px-2 py-0.5 text-[11px] font-medium shrink-0 ${
                STATUS_TEXT[order.status] || "text-gray-500"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  STATUS_DOT[order.status] || "bg-gray-400"
                }`}
              />
              {order.status.replace("_", " ")}
            </span>
          )}

          <span className="text-[11px] text-teal-700/70 dark:text-teal-300/70 truncate">
            {order.order_number}
            {guestLabel ? ` · ${guestLabel}` : ""}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            onClick={onShow}
            title="Show to customer"
            className="h-7 w-7 rounded-full flex items-center justify-center text-teal-700 hover:bg-teal-100/70 dark:text-teal-200 dark:hover:bg-teal-900/60"
          >
            <Monitor className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onPrint}
            title="Print"
            className="h-7 w-7 rounded-full flex items-center justify-center text-teal-700 hover:bg-teal-100/70 dark:text-teal-200 dark:hover:bg-teal-900/60"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
          {order.status !== "rejected" && (
            <button
              onClick={onReject}
              title="Reject order"
              className="h-7 w-7 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <Ban className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            onClick={onCancel}
            title="Cancel"
            className="h-7 w-7 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Online-only delivery strip */}
      {isOnline && (contactName || contactPhone || deliveryAddress) && (
        <div className="px-3 py-2 bg-emerald-50/60 dark:bg-emerald-950/20 border-b border-emerald-100 dark:border-emerald-900/40 space-y-1.5">
          {(contactName || contactPhone) && (
            <div className="flex items-center gap-2 text-[11px] flex-wrap">
              <User className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
              {contactName && (
                <span className="font-medium text-emerald-900 dark:text-emerald-100 truncate">
                  {contactName}
                </span>
              )}
              {contactPhone && (
                <a
                  href={`tel:${contactPhone}`}
                  className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 hover:underline"
                >
                  <Phone className="h-3 w-3" />
                  <span dir="ltr">{contactPhone}</span>
                </a>
              )}
              {buyer.email && !contactPhone && (
                <span className="flex items-center gap-1 text-emerald-700/80 dark:text-emerald-300/80">
                  <Mail className="h-3 w-3" />
                  <span dir="ltr" className="truncate max-w-[140px]">
                    {buyer.email}
                  </span>
                </span>
              )}
            </div>
          )}

          {isDelivery && deliveryAddress && (
            <div className="flex items-start gap-2 text-[11px]">
              <MapPin className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span className="flex-1 text-emerald-900 dark:text-emerald-100 leading-snug line-clamp-2">
                {deliveryAddress}
              </span>
              <div className="shrink-0 flex gap-1">
                {mapHref && (
                  <a
                    href={mapHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-0.5 text-[10px] font-semibold"
                  >
                    <MapPin className="h-2.5 w-2.5" />
                    Map
                  </a>
                )}
                {directionsHref && (
                  <a
                    href={directionsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white px-2 py-0.5 text-[10px] font-semibold"
                  >
                    <Navigation className="h-2.5 w-2.5" />
                    Go
                  </a>
                )}
              </div>
            </div>
          )}

          {isDelivery && onlineDetails?.delivery_notes && (
            <div className="flex items-start gap-1 text-[10px] italic text-emerald-700/80 dark:text-emerald-300/80">
              <span>Note:</span>
              <span className="flex-1 truncate">
                {onlineDetails.delivery_notes}
              </span>
            </div>
          )}

          {hasGps && (
            <div
              className="text-[10px] tabular-nums text-emerald-700/70 dark:text-emerald-300/70"
              dir="ltr"
            >
              📍 {Number(onlineDetails.delivery_lat).toFixed(5)},{" "}
              {Number(onlineDetails.delivery_lng).toFixed(5)}
            </div>
          )}
        </div>
      )}

      {/* Items */}
      <div className="px-3 py-2">
        <ul className="space-y-0.5">
          {order.items.map((i: any) => (
            <li
              key={i.id}
              className="flex items-center justify-between text-[13px] gap-2 group"
            >
              <span className="text-teal-950 dark:text-teal-50 truncate">
                <span className="font-medium">{i.quantity}×</span> {i.name}
              </span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="text-teal-700/80 dark:text-teal-300/70 tabular-nums">
                  {Number(i.line_total).toFixed(2)}
                </span>
                {(isPos || isQr) && (
                  <button
                    onClick={() => onRemoveItem(i.id)}
                    title="Remove"
                    className="h-5 w-5 rounded-full flex items-center justify-center text-red-400/0 group-hover:text-red-500/70 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-teal-100 dark:border-teal-800/60">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(isPos || isQr) && (
            <button
              onClick={onAddItem}
              className={`inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors ${
                active
                  ? "border-teal-500 bg-teal-600 text-white"
                  : "border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
              }`}
            >
              <Plus className="h-3 w-3" />
              {t.orders?.addItem || "Item"}
            </button>
          )}

          {!compact && order.status === "open" && (
            <button
              onClick={() => onStatus("in_progress")}
              disabled={blockedByPayment}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.orders?.startPreparing || "Prepare"}
            </button>
          )}
          {!compact && order.status === "in_progress" && (
            <button
              onClick={() => onStatus("served")}
              disabled={blockedByPayment}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-teal-600 hover:bg-teal-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {t.orders?.markServed || "Served"}
            </button>
          )}
          {order.status !== "paid" && order.status !== "closed" && (
            <button
              onClick={() => onStatus("paid")}
              disabled={blockedByPayment}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Check className="h-3 w-3" />
              {isOnline ? "Complete" : t.orders?.markPaid || "Paid"}
            </button>
          )}
          {order.status === "paid" && (
            <button
              onClick={() => onStatus("closed")}
              className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-gray-700 hover:bg-gray-800 text-white"
            >
              {t.orders?.closeOrder || "Close"}
            </button>
          )}
        </div>
        <span className="text-sm font-semibold text-teal-950 dark:text-white tabular-nums">
          {Number(order.total_amount).toFixed(2)}
        </span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   CustomerPicker
   ═══════════════════════════════════════════════ */
function CustomerPicker({
  customers,
  value,
  onChange,
  onQuickAdd,
  t,
}: {
  customers: any[];
  value: string;
  onChange: (id: string) => void;
  onQuickAdd: () => void;
  t: any;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<any>(null);
  const inputRef = useRef<any>(null);

  const selected = customers.find((c: any) => c.id === value);

  useEffect(() => {
    function onDocClick(e: any) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? customers.filter((c: any) => {
          const name = (c.full_name || "").toLowerCase();
          const phone = (c.phone || "").toLowerCase();
          const email = (c.email || "").toLowerCase();
          return name.includes(q) || phone.includes(q) || email.includes(q);
        })
      : customers;
    return base.slice(0, 8);
  }, [customers, query]);

  useEffect(() => {
    setHighlight(0);
  }, [query, open]);

  function commit(customer: any) {
    if (!customer) onChange("");
    else onChange(customer.id);
    setQuery("");
    setOpen(false);
  }

  function onKeyDown(e: any) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      if (filtered[highlight]) {
        e.preventDefault();
        commit(filtered[highlight]);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="relative" ref={wrapRef}>
      <div className="flex items-center gap-1">
        {selected ? (
          <div className="flex-1 flex items-center gap-1.5 text-xs border border-teal-200 dark:border-teal-800 rounded-md px-2 py-1 bg-white dark:bg-teal-950/40 min-w-0">
            <span className="truncate text-teal-900 dark:text-teal-100 flex-1">
              {selected.full_name || selected.phone || "Unnamed"}
              {selected.phone ? ` · ${selected.phone}` : ""}
            </span>
            <button
              type="button"
              onClick={() => {
                onChange("");
                setQuery("");
                requestAnimationFrame(() => inputRef.current?.focus());
              }}
              className="h-5 w-5 shrink-0 rounded-full flex items-center justify-center text-teal-700/70 hover:bg-teal-100 dark:text-teal-200 dark:hover:bg-teal-900"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="flex-1 relative min-w-0">
            <Search className="absolute top-1/2 -translate-y-1/2 ltr:left-2 rtl:right-2 h-3 w-3 text-teal-400 pointer-events-none" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={onKeyDown}
              placeholder={t.orders?.searchCustomer || "Search customer…"}
              className="w-full text-xs border border-teal-200 dark:border-teal-800 rounded-md ltr:pl-7 ltr:pr-2 rtl:pr-7 rtl:pl-2 py-1.5 bg-white dark:bg-teal-950/40 text-teal-900 dark:text-teal-100"
            />
          </div>
        )}

        <button
          type="button"
          onClick={onQuickAdd}
          className="h-7 w-7 shrink-0 rounded-full flex items-center justify-center border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40"
        >
          <UserPlus className="h-3.5 w-3.5" />
        </button>
      </div>

      {open && !selected && (
        <div className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto rounded-md border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950 shadow-lg">
          <button
            type="button"
            onClick={() => commit(null)}
            className="w-full text-start px-2.5 py-1.5 text-xs text-teal-700/80 dark:text-teal-300/80 hover:bg-teal-50 dark:hover:bg-teal-900/40"
          >
            {t.orders?.noCustomer || "No customer (walk-in)"}
          </button>

          {filtered.length === 0 ? (
            <div className="px-2.5 py-2 text-xs text-teal-700/70 dark:text-teal-300/70">
              {t.orders?.noMatches || "No matches"}
            </div>
          ) : (
            filtered.map((c: any, idx: number) => {
              const isHi = idx === highlight;
              return (
                <button
                  key={c.id}
                  type="button"
                  onMouseEnter={() => setHighlight(idx)}
                  onClick={() => commit(c)}
                  className={`w-full text-start px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
                    isHi
                      ? "bg-teal-50 dark:bg-teal-900/50"
                      : "hover:bg-teal-50 dark:hover:bg-teal-900/40"
                  }`}
                >
                  <span className="truncate text-teal-900 dark:text-teal-100">
                    {c.full_name || c.phone || "Unnamed"}
                  </span>
                  {c.phone && (
                    <span
                      className="text-[10px] text-teal-700/70 dark:text-teal-300/70 shrink-0"
                      dir="ltr"
                    >
                      {c.phone}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MenuPanel
   composerOnly = no menu grid (used inside the full-screen side panel:
   scope / table / room / customer / cart / submit only)
   ═══════════════════════════════════════════════ */
function MenuPanel({
  draft,
  tables,
  roomStays,
  customers,
  customersHotelId,
  onCustomerCreated,
  menuItems,
  draftTotal,
  onPickTable,
  onPickRoom,
  onSetScope,
  onSetCustomer,
  onAddItem,
  onDecItem,
  onRemoveItem,
  onCancel,
  onSubmit,
  saving,
  composerOnly = false,
  t,
}: any) {
  const isNew = !draft || draft.mode === "new";
  const items = draft?.items || [];
  const scope = draft?.scope || "takeaway";

  const hasTables = tables.length > 0;
  const hasRooms = roomStays.length > 0;

  const scopeReady =
    !isNew ||
    (scope === "table" && !!draft?.tableId) ||
    (scope === "room" && !!draft?.roomStayId) ||
    scope === "takeaway";

  const canSubmit =
    !saving && items.length > 0 && (draft?.mode === "add" || scopeReady);

  const [quickOpen, setQuickOpen] = useState(false);
  const [quickForm, setQuickForm] = useState({
    full_name: "",
    phone: "",
    email: "",
  });
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState("");

  function openQuickAdd() {
    setQuickError("");
    setQuickForm({ full_name: "", phone: "", email: "" });
    setQuickOpen(true);
  }

  async function submitQuickAdd(e: any) {
    e.preventDefault();
    if (!customersHotelId) {
      setQuickError("No hotel scope for this branch");
      return;
    }
    const name = quickForm.full_name.trim();
    const phone = quickForm.phone.trim();
    const email = quickForm.email.trim();
    if (!name && !phone && !email) {
      setQuickError("Enter at least a name, phone or email");
      return;
    }
    setQuickSaving(true);
    setQuickError("");
    try {
      const res = await fetchWithAuth("/api/owners/customers", {
        method: "POST",
        body: JSON.stringify({
          hotel_id: customersHotelId,
          full_name: name || null,
          phone: phone || null,
          email: email || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setQuickError(data.error || "Failed to create customer");
        return;
      }
      onCustomerCreated?.(data.customer);
      setQuickOpen(false);
      setQuickForm({ full_name: "", phone: "", email: "" });
    } catch (err: any) {
      setQuickError(err.message);
    } finally {
      setQuickSaving(false);
    }
  }

  const pickWarning =
    isNew && !scopeReady ? (
      <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg px-2.5 py-1.5 mb-2">
        {scope === "room"
          ? t.orders?.pickRoomFirst ||
            "Pick an active room above to start adding items."
          : t.orders?.pickTableFirst ||
            "Pick a table above to start adding items."}
      </p>
    ) : null;

  return (
    <div
      className={
        composerOnly
          ? "h-full flex flex-col bg-white dark:bg-[#0E2F2C]"
          : "rounded-2xl border border-teal-200 dark:border-teal-800 bg-white dark:bg-teal-950/60 overflow-hidden shadow-sm flex flex-col max-h-[calc(100vh-140px)]"
      }
    >
      <div className="px-3 py-2.5 border-b border-teal-100 dark:border-teal-800/60">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-sm font-semibold text-teal-950 dark:text-white truncate">
            {!draft
              ? t.orders?.menu || "Menu"
              : draft.mode === "new"
                ? t.orders?.newOrder || "New order"
                : t.orders?.addItem || "Add items"}
          </span>
          {draft && (
            <button
              onClick={onCancel}
              className="h-7 w-7 rounded-full flex items-center justify-center text-teal-700/70 hover:bg-teal-100 dark:text-teal-200 dark:hover:bg-teal-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {isNew && (
          <div className="flex items-center gap-1 mb-2 p-0.5 rounded-full bg-teal-50 dark:bg-teal-900/30 w-fit">
            <button
              onClick={() => onSetScope("takeaway")}
              className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                scope === "takeaway"
                  ? "bg-gray-600 text-white"
                  : "text-gray-700 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-800/40"
              }`}
            >
              <ShoppingBag className="h-3 w-3" />
              {t.orders?.scopeTakeaway || "Takeaway"}
            </button>
            {hasTables && (
              <button
                onClick={() => onSetScope("table")}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                  scope === "table"
                    ? "bg-teal-600 text-white"
                    : "text-teal-800 dark:text-teal-200 hover:bg-white/70 dark:hover:bg-teal-900/40"
                }`}
              >
                <Table2 className="h-3 w-3" />
                {t.orders?.scopeTable || "Table"}
              </button>
            )}
            {hasRooms && (
              <button
                onClick={() => onSetScope("room")}
                className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                  scope === "room"
                    ? "bg-indigo-600 text-white"
                    : "text-indigo-800 dark:text-indigo-200 hover:bg-white/70 dark:hover:bg-indigo-900/40"
                }`}
              >
                <BedDouble className="h-3 w-3" />
                {t.orders?.scopeRoom || "Room"}
              </button>
            )}
          </div>
        )}

        {isNew && scope === "table" && (
          <>
            {!hasTables ? (
              <p className="text-[11px] text-teal-700/70 dark:text-teal-300/70">
                {t.orders?.noTables || "No tables in this branch."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {tables.map((tb: any) => {
                  const active = draft?.tableId === tb.id;
                  return (
                    <button
                      key={tb.id}
                      onClick={() => onPickTable(tb.id)}
                      className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full border transition-colors ${
                        active
                          ? "bg-teal-600 border-teal-600 text-white"
                          : "bg-white dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/40"
                      }`}
                    >
                      <Table2 className="h-3 w-3 opacity-70" />
                      {tb.table_number}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {isNew && scope === "room" && (
          <>
            {!hasRooms ? (
              <p className="text-[11px] text-indigo-700/70 dark:text-indigo-300/70">
                {t.orders?.noRooms || "No active room stays in this branch."}
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                {roomStays.map((s: any) => {
                  const active = draft?.roomStayId === s.id;
                  const label = s.room?.room_number || "—";
                  const guest = s.guest_name || s.customer?.full_name || "";
                  return (
                    <button
                      key={s.id}
                      onClick={() => onPickRoom(s.id)}
                      className={`inline-flex flex-col items-start gap-0.5 text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                        active
                          ? "bg-indigo-600 border-indigo-600 text-white"
                          : "bg-white dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-900/40"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3 w-3 opacity-70" />
                        {label}
                      </span>
                      {guest && (
                        <span
                          className={`text-[10px] ${
                            active
                              ? "text-white/80"
                              : "text-indigo-700/70 dark:text-indigo-300/70"
                          }`}
                        >
                          {guest}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {isNew && (scope === "table" || scope === "takeaway") && (
          <div className="mt-2">
            <CustomerPicker
              customers={customers}
              value={draft?.customerId || ""}
              onChange={onSetCustomer}
              onQuickAdd={openQuickAdd}
              t={t}
            />
          </div>
        )}

        {draft?.mode === "add" && (
          <p className="text-[11px] text-teal-700/70 dark:text-teal-300/70 mt-2">
            {t.orders?.addingToOrder || "Adding items to selected order"}
          </p>
        )}
      </div>

      {/* Menu grid (normal mode only) */}
      {!composerOnly && (
        <div
          className={`px-3 py-2.5 overflow-y-auto flex-1 min-h-0 ${
            isNew && !scopeReady ? "opacity-50 pointer-events-none" : ""
          }`}
        >
          {pickWarning}

          {menuItems.length === 0 ? (
            <p className="text-xs text-teal-700/70 dark:text-teal-300/70 py-3 text-center">
              {t.orders?.noMenu || "No menu items for this branch."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {menuItems.map((m: any) => (
                <button
                  key={m.id}
                  onClick={() => onAddItem(m.id)}
                  className="text-start rounded-lg border border-teal-100 dark:border-teal-800 p-1.5 hover:bg-teal-50 dark:hover:bg-teal-900/40 hover:border-teal-300 dark:hover:border-teal-700 transition-colors flex gap-2 items-center min-w-0"
                >
                  <div className="h-11 w-11 rounded-md bg-teal-50 dark:bg-teal-900/40 overflow-hidden shrink-0 flex items-center justify-center">
                    {m.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.image_url}
                        alt={m.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageOff className="h-4 w-4 text-teal-400/70 dark:text-teal-600/70" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12px] font-medium text-teal-950 dark:text-teal-50 truncate leading-tight">
                      {m.name}
                    </div>
                    <div className="text-[11px] text-teal-700/70 dark:text-teal-300/70 tabular-nums">
                      {Number(m.price).toFixed(2)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Composer-only: hint when nothing is in the cart */}
      {composerOnly && (
        <div
          className={
            items.length === 0 ? "flex-1 min-h-0 px-3 py-3" : "px-3 pt-3"
          }
        >
          {pickWarning}
          {items.length === 0 && (
            <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-teal-200 dark:border-teal-800 px-4">
              <ShoppingBag className="h-6 w-6 text-teal-300 dark:text-teal-700 mb-2" />
              <p className="text-sm text-teal-700/70 dark:text-teal-300/70">
                Tap a menu item to add it here.
              </p>
            </div>
          )}
        </div>
      )}

      {draft && items.length > 0 && (
        <div
          className={`border-t border-teal-100 dark:border-teal-800/60 bg-teal-50/40 dark:bg-teal-900/20 ${
            composerOnly ? "flex-1 min-h-0 flex flex-col" : ""
          }`}
        >
          <div className="px-3 py-1.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-teal-700/70 dark:text-teal-300/70">
              {t.orders?.cart || "Cart"} ({items.length})
            </span>
            <span className="text-sm font-bold text-teal-950 dark:text-white tabular-nums">
              {draftTotal.toFixed(2)}
            </span>
          </div>
          <div
            className={`px-3 pb-2 overflow-y-auto ${
              composerOnly ? "flex-1 min-h-0" : "max-h-40"
            }`}
          >
            <ul className="space-y-1">
              {items.map((ci: any) => {
                const item = menuItems.find(
                  (m: any) => m.id === ci.menu_item_id,
                );

                return (
                  <li
                    key={ci.menu_item_id}
                    className="flex items-center justify-between gap-2 text-[13px]"
                  >
                    <span className="truncate text-teal-900 dark:text-teal-100">
                      {item?.name || "Item"}
                    </span>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        onClick={() => onDecItem(ci.menu_item_id)}
                        className="h-6 w-6 rounded-full border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-teal-200"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center tabular-nums text-sm">
                        {ci.quantity}
                      </span>
                      <button
                        onClick={() => onAddItem(ci.menu_item_id)}
                        className="h-6 w-6 rounded-full border border-teal-200 dark:border-teal-800 flex items-center justify-center text-teal-700 dark:text-teal-200"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => onRemoveItem(ci.menu_item_id)}
                        className="h-6 w-6 rounded-full flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="px-3 pb-2.5 flex gap-2">
            <button
              onClick={onCancel}
              className="flex-1 px-3 py-1.5 text-sm rounded-full border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/50"
            >
              {t.common?.cancel || "Cancel"}
            </button>
            <button
              onClick={onSubmit}
              disabled={!canSubmit}
              className="flex-1 px-3 py-1.5 text-sm rounded-full bg-teal-600 hover:bg-teal-700 text-white font-medium disabled:opacity-50"
            >
              {saving
                ? t.common?.saving || "Saving…"
                : draft?.mode === "new"
                  ? t.orders?.createOrder || "Create order"
                  : t.orders?.addItems || "Add items"}
            </button>
          </div>
        </div>
      )}

      {quickOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4"
          onMouseDown={(e: any) => {
            if (e.target === e.currentTarget) setQuickOpen(false);
          }}
        >
          <form
            onSubmit={submitQuickAdd}
            className="bg-white dark:bg-teal-950 rounded-xl p-4 w-full max-w-xs space-y-2.5 shadow-xl border border-teal-200 dark:border-teal-800"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-teal-950 dark:text-teal-50">
                {t.orders?.quickAddCustomerTitle || "Quick add customer"}
              </h3>
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                className="h-6 w-6 rounded-full flex items-center justify-center text-teal-700/70 hover:bg-teal-100 dark:text-teal-200 dark:hover:bg-teal-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {quickError && (
              <p className="text-[11px] text-red-600 dark:text-red-400">
                {quickError}
              </p>
            )}

            <input
              autoFocus
              placeholder={t.customers?.namePlaceholder || "Full name"}
              value={quickForm.full_name}
              onChange={(e) =>
                setQuickForm({ ...quickForm, full_name: e.target.value })
              }
              className="w-full border border-teal-200 dark:border-teal-800 rounded-md px-2.5 py-1.5 text-xs bg-white dark:bg-teal-900/40 text-teal-900 dark:text-teal-100"
            />
            <input
              placeholder={t.customers?.phonePlaceholder || "Phone"}
              value={quickForm.phone}
              onChange={(e) =>
                setQuickForm({ ...quickForm, phone: e.target.value })
              }
              dir="ltr"
              className="w-full border border-teal-200 dark:border-teal-800 rounded-md px-2.5 py-1.5 text-xs bg-white dark:bg-teal-900/40 text-teal-900 dark:text-teal-100"
            />
            <input
              type="email"
              placeholder={t.customers?.emailPlaceholder || "Email"}
              value={quickForm.email}
              onChange={(e) =>
                setQuickForm({ ...quickForm, email: e.target.value })
              }
              dir="ltr"
              className="w-full border border-teal-200 dark:border-teal-800 rounded-md px-2.5 py-1.5 text-xs bg-white dark:bg-teal-900/40 text-teal-900 dark:text-teal-100"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setQuickOpen(false)}
                className="px-3 py-1.5 text-xs rounded-full border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 hover:bg-teal-50 dark:hover:bg-teal-900/50"
              >
                {t.common?.cancel || "Cancel"}
              </button>
              <button
                type="submit"
                disabled={quickSaving}
                className="px-3 py-1.5 text-xs rounded-full bg-teal-600 hover:bg-teal-700 text-white font-medium disabled:opacity-50"
              >
                {quickSaving
                  ? t.common?.saving || "Saving…"
                  : t.common?.save || "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
