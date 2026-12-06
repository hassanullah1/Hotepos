// lib/order-archive.js
//
// Weekly archive of OLD, FINISHED, NON-ONLINE orders.
//
//  - Never touches the current week or the last 7 days (dashboard reads those live).
//  - Never touches online orders (buyer / online_details / source = 'customer').
//  - Runs ONCE per branch per week (tracked in order_archive_runs).
//  - Numbers are saved into the *_weekly_summaries tables BEFORE the orders are deleted.

import prisma from "@/lib/prisma";
// Adjust this path to where your generated client lives
// (generator output = "../generated/prisma", so usually "@/generated/prisma").
import { Prisma } from "@/generated/prisma";

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------
const KABUL_OFFSET_MS = 4.5 * 60 * 60 * 1000; // +04:30, no DST
const DAY_MS = 24 * 60 * 60 * 1000;

/** Orders newer than this many days are NEVER archived. Dashboard trend = same value. */
export const KEEP_LIVE_DAYS = 7;

/** A claim that never finished (crash) can be retaken after this many ms. */
const STALE_CLAIM_MS = 30 * 60 * 1000;

// Change these to the statuses you really use (SELECT DISTINCT status FROM orders;)
const CLOSED = ["completed", "paid", "closed"];
const CANCELLED = ["cancelled"];
const REJECTED = ["rejected"];
const FINISHED = [...CLOSED, ...CANCELLED, ...REJECTED];

// Week starts on Saturday, calculated in the branch timezone
const WEEK_START = Prisma.sql`
  (date_trunc('week', (o.created_at AT TIME ZONE COALESCE(b.timezone,'UTC')) + interval '2 days')
   - interval '2 days')::date`;

// ---------------------------------------------------------------------------
// Date helpers (Kabul)
// ---------------------------------------------------------------------------

/** UTC instant of Saturday 00:00 Kabul for the week containing `instant`. */
export function kabulWeekStartSaturday(instant) {
  const k = new Date(instant.getTime() + KABUL_OFFSET_MS);
  const midnight = Date.UTC(
    k.getUTCFullYear(),
    k.getUTCMonth(),
    k.getUTCDate(),
  );
  const daysSinceSat = (k.getUTCDay() + 1) % 7; // Sat=0 ... Fri=6
  return new Date(midnight - daysSinceSat * DAY_MS - KABUL_OFFSET_MS);
}

/** "YYYY-MM-DD" for the Kabul calendar day containing `instant`. */
export function kabulDateKey(instant) {
  return new Date(instant.getTime() + KABUL_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * Cutoff = start of the week that began at least KEEP_LIVE_DAYS ago.
 * Everything created BEFORE this instant may be archived. Always leaves
 * between 7 and 13 days of live data.
 */
export function archiveCutoff(now = new Date()) {
  return kabulWeekStartSaturday(
    new Date(now.getTime() - KEEP_LIVE_DAYS * DAY_MS),
  );
}

// ---------------------------------------------------------------------------
// Summarize + delete
// ---------------------------------------------------------------------------

export async function summarizeAndDeleteOrders(orderIds) {
  if (!orderIds.length) return 0;

  return prisma.$transaction(
    async (tx) => {
      // 1) Order totals per week / type / source
      await tx.$executeRaw(Prisma.sql`
        INSERT INTO order_weekly_summaries
          (branch_id, week_start, order_type, source,
           order_count, closed_count, cancelled_count, rejected_count,
           subtotal, discount_amount, tax_amount, service_charge, total_amount, paid_amount)
        SELECT o.branch_id, ${WEEK_START}, o.order_type, COALESCE(o.source,'pos'),
               COUNT(*),
               COUNT(*) FILTER (WHERE o.status = ANY(${CLOSED}::text[])),
               COUNT(*) FILTER (WHERE o.status = ANY(${CANCELLED}::text[])),
               COUNT(*) FILTER (WHERE o.status = ANY(${REJECTED}::text[])),
               COALESCE(SUM(o.subtotal)        FILTER (WHERE o.status = ANY(${CLOSED}::text[])), 0),
               COALESCE(SUM(o.discount_amount) FILTER (WHERE o.status = ANY(${CLOSED}::text[])), 0),
               COALESCE(SUM(o.tax_amount)      FILTER (WHERE o.status = ANY(${CLOSED}::text[])), 0),
               COALESCE(SUM(o.service_charge)  FILTER (WHERE o.status = ANY(${CLOSED}::text[])), 0),
               COALESCE(SUM(o.total_amount)    FILTER (WHERE o.status = ANY(${CLOSED}::text[])), 0),
               COALESCE(SUM(o.total_amount)    FILTER (WHERE o.status = ANY(${CLOSED}::text[])
                                                        AND o.payment_status = 'paid'), 0)
        FROM orders o JOIN branches b ON b.id = o.branch_id
        WHERE o.id = ANY(${orderIds}::uuid[])
        GROUP BY 1,2,3,4
        ON CONFLICT (branch_id, week_start, order_type, source) DO UPDATE SET
          order_count     = order_weekly_summaries.order_count     + EXCLUDED.order_count,
          closed_count    = order_weekly_summaries.closed_count    + EXCLUDED.closed_count,
          cancelled_count = order_weekly_summaries.cancelled_count + EXCLUDED.cancelled_count,
          rejected_count  = order_weekly_summaries.rejected_count  + EXCLUDED.rejected_count,
          subtotal        = order_weekly_summaries.subtotal        + EXCLUDED.subtotal,
          discount_amount = order_weekly_summaries.discount_amount + EXCLUDED.discount_amount,
          tax_amount      = order_weekly_summaries.tax_amount      + EXCLUDED.tax_amount,
          service_charge  = order_weekly_summaries.service_charge  + EXCLUDED.service_charge,
          total_amount    = order_weekly_summaries.total_amount    + EXCLUDED.total_amount,
          paid_amount     = order_weekly_summaries.paid_amount     + EXCLUDED.paid_amount
      `);

      // 2) Items per week
      await tx.$executeRaw(Prisma.sql`
        INSERT INTO order_item_weekly_summaries
          (branch_id, menu_item_id, week_start, item_name, quantity_sold, revenue, order_count)
        SELECT o.branch_id, oi.menu_item_id, ${WEEK_START}, MAX(mi.name),
               SUM(oi.quantity), SUM(oi.line_total), COUNT(DISTINCT o.id)
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        JOIN branches b ON b.id = o.branch_id
        JOIN menu_items mi ON mi.id = oi.menu_item_id
        WHERE o.id = ANY(${orderIds}::uuid[]) AND o.status = ANY(${CLOSED}::text[])
        GROUP BY 1,2,3
        ON CONFLICT (branch_id, menu_item_id, week_start) DO UPDATE SET
          quantity_sold = order_item_weekly_summaries.quantity_sold + EXCLUDED.quantity_sold,
          revenue       = order_item_weekly_summaries.revenue       + EXCLUDED.revenue,
          order_count   = order_item_weekly_summaries.order_count   + EXCLUDED.order_count
      `);

      // 3) Payments by method per week
      await tx.$executeRaw(Prisma.sql`
        INSERT INTO payment_weekly_summaries
          (branch_id, week_start, method_name, payments_count, amount)
        SELECT o.branch_id, ${WEEK_START}, pm.name, COUNT(*), SUM(p.amount)
        FROM payments p
        JOIN orders o ON o.id = p.order_id
        JOIN branches b ON b.id = o.branch_id
        JOIN payment_methods pm ON pm.id = p.payment_method_id
        WHERE o.id = ANY(${orderIds}::uuid[]) AND p.status = 'completed'
        GROUP BY 1,2,3
        ON CONFLICT (branch_id, week_start, method_name) DO UPDATE SET
          payments_count = payment_weekly_summaries.payments_count + EXCLUDED.payments_count,
          amount         = payment_weekly_summaries.amount         + EXCLUDED.amount
      `);

      // 4) inventory_transactions uses NoAction and would block the delete
      await tx.inventory_transactions.updateMany({
        where: { reference_order_id: { in: orderIds } },
        data: { reference_order_id: null },
      });

      // 5) Delete (items, tickets, invoices, payments, discounts cascade)
      const { count } = await tx.orders.deleteMany({
        where: { id: { in: orderIds } },
      });
      return count;
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}

// ---------------------------------------------------------------------------
// Which orders are safe to archive
// ---------------------------------------------------------------------------

function archivableWhere(branchId, cutoff) {
  return {
    branch_id: branchId,
    created_at: { lt: cutoff },
    updated_at: { lt: cutoff }, // not touched recently
    status: { in: FINISHED },
    AND: [
      // 1) NEVER online orders
      { buyer_id: null },
      { online_details: { is: null } },
      { OR: [{ source: null }, { source: { not: "customer" } }] },
      // 2) not on an open table session
      {
        OR: [
          { table_session_id: null },
          { table_sessions: { is: { status: "closed" } } },
        ],
      },
      // 3) not on an active room stay
      {
        OR: [
          { room_stay_id: null },
          { room_stays: { is: { status: { not: "active" } } } },
        ],
      },
    ],
  };
}

async function archiveBranch(branchId, cutoff) {
  let total = 0;
  while (true) {
    const batch = await prisma.orders.findMany({
      where: archivableWhere(branchId, cutoff),
      select: { id: true },
      take: 500,
    });
    if (!batch.length) break;
    total += await summarizeAndDeleteOrders(batch.map((o) => o.id));
  }
  return total;
}

// ---------------------------------------------------------------------------
// Claim: makes sure each branch runs only ONCE per week
// ---------------------------------------------------------------------------

/** Returns the run id if this process may archive the branch now, else null. */
async function claimRun(branchId, cutoffWeek) {
  try {
    const run = await prisma.order_archive_runs.create({
      data: { branch_id: branchId, cutoff_week: cutoffWeek },
      select: { id: true },
    });
    return run.id;
  } catch (e) {
    if (e?.code !== "P2002") throw e;
  }

  // Row exists. Done already? Then skip. Crashed claim? Retake it.
  const existing = await prisma.order_archive_runs.findUnique({
    where: {
      branch_id_cutoff_week: { branch_id: branchId, cutoff_week: cutoffWeek },
    },
    select: { id: true, completed_at: true, ran_at: true },
  });
  if (!existing || existing.completed_at) return null;

  const staleBefore = new Date(Date.now() - STALE_CLAIM_MS);
  const taken = await prisma.order_archive_runs.updateMany({
    where: { id: existing.id, completed_at: null, ran_at: { lt: staleBefore } },
    data: { ran_at: new Date() },
  });
  return taken.count === 1 ? existing.id : null;
}

// Prevents two overlapping dashboard requests in the SAME process from racing
const running = new Set();

/**
 * Safe to call on every dashboard request. Exits fast when this week's
 * archive was already done for every branch.
 */
export async function ensureWeeklyArchive(branchIds) {
  if (!branchIds?.length) return;

  const cutoff = archiveCutoff();
  const cutoffWeek = new Date(`${kabulDateKey(cutoff)}T00:00:00.000Z`);

  for (const branchId of branchIds) {
    const key = `${branchId}:${cutoffWeek.toISOString()}`;
    if (running.has(key)) continue;
    running.add(key);

    try {
      const runId = await claimRun(branchId, cutoffWeek);
      if (!runId) continue; // already done this week

      try {
        const archived = await archiveBranch(branchId, cutoff);
        await prisma.order_archive_runs.update({
          where: { id: runId },
          data: { orders_archived: archived, completed_at: new Date() },
        });
      } catch (e) {
        // Release the claim so the next visit retries
        await prisma.order_archive_runs
          .delete({ where: { id: runId } })
          .catch(() => {});
        console.error("[archive] failed for branch", branchId, e?.message);
      }
    } catch (e) {
      console.error("[archive] claim error for branch", branchId, e?.message);
    } finally {
      running.delete(key);
    }
  }
}
