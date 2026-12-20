import { prisma } from "@/lib/prisma";

export async function hesab(path: string, body?: unknown) {
  const res = await fetch(process.env.HESABPAY_API_URL + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `API-KEY ${process.env.HESABPAY_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    console.error("HesabPay", path, res.status, data);
    throw new Error("HESABPAY_ERROR");
  }
  return data;
}

/** Use in the webhook BEFORE marking an order paid. */
export async function isRealPayment(payload: any, orderId: string, total: number) {
  try {
    await hesab("/api/v1/hesab/webhooks/verify-signature", {
      signature: payload.signature,
      timestamp: payload.timestamp,
    });
    const id = String(payload.transaction_id);
    const { data } = await hesab(
      `/api/v1/hesab/get/transaction-detail/${encodeURIComponent(id)}`,
    );
    const used = await prisma.orders.findFirst({
      where: { payment_reference: id, id: { not: orderId } },
      select: { id: true },
    });
    const ok =
      !used &&
      String(data?.hesab_transaction_id) === id &&
      String(data?.to_account_number) === process.env.HESABPAY_ACCOUNT &&
      Number(data?.status) === 1 &&
      Number(data?.amount) === total;
    if (!ok) console.error("Payment mismatch", orderId, data);
    return ok;
  } catch (err) {
    console.error("Payment check failed", orderId, err);
    return false;
  }
}
