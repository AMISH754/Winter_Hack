import type { AuthUser, InventoryRecord, PickupTaskRecord, SupplyRequestRecord } from '../lib/types.js';
import { advisoryResponseSchema } from '../lib/validation.js';
import type { z } from 'zod';

export type AdvisoryResponse = z.infer<typeof advisoryResponseSchema>;

// Strictly READ-ONLY tool definitions. No tool may modify inventory, requests, tasks, or users.
export const READ_ONLY_ADVISOR_TOOLS = [
  {
    name: 'get_supply_gap_summary',
    access: 'read-only',
    allowedRoles: ['centre', 'admin', 'shelter'],
    description: 'Returns anonymized aggregate category totals (available, reserved, pending demand).',
  },
  {
    name: 'get_open_pickup_ranking',
    access: 'read-only',
    allowedRoles: ['volunteer', 'admin'],
    description: 'Ranks unassigned available pickup tasks by urgency, distance, and item count without PII.',
  },
  {
    name: 'get_shelter_request_status_summary',
    access: 'read-only',
    allowedRoles: ['shelter', 'admin'],
    description: 'Summarizes counts of open, approved, in-transit, and fulfilled requests for the caller.',
  },
] as const;

interface SupplyGapRow {
  category: string;
  available: number;
  reserved: number;
  pendingDemand: number;
  shortfall: number;
}

function computeSupplyGaps(
  inventory: InventoryRecord[],
  requests: SupplyRequestRecord[]
): SupplyGapRow[] {
  const map = new Map<string, SupplyGapRow>();
  const ensure = (cat: string) => {
    if (!map.has(cat)) {
      map.set(cat, { category: cat, available: 0, reserved: 0, pendingDemand: 0, shortfall: 0 });
    }
    return map.get(cat)!;
  };
  for (const inv of inventory) {
    const row = ensure(inv.category);
    row.available += inv.available;
    row.reserved += inv.reserved;
  }
  for (const req of requests) {
    if (req.status === 'Pending') {
      ensure(req.category).pendingDemand += req.quantity;
    }
  }
  for (const row of map.values()) {
    row.shortfall = Math.max(0, row.pendingDemand - row.available);
  }
  return Array.from(map.values()).sort((a, b) => b.shortfall - a.shortfall || b.pendingDemand - a.pendingDemand);
}

// PII-free context builder: NEVER includes emails, user IDs, phone numbers, or personal names.
function buildAnonymizedContext(
  user: AuthUser,
  inventory: InventoryRecord[],
  requests: SupplyRequestRecord[],
  tasks: PickupTaskRecord[],
  maxDistanceKm?: number
) {
  const toolsUsed: string[] = [];
  const supplyGaps = computeSupplyGaps(inventory, requests);
  const context: Record<string, unknown> = { role: user.role };

  if (user.role === 'centre' || user.role === 'admin' || user.role === 'shelter') {
    toolsUsed.push('get_supply_gap_summary');
    context.supplyGaps = supplyGaps;
  }

  if (user.role === 'volunteer' || user.role === 'admin') {
    toolsUsed.push('get_open_pickup_ranking');
    const priorityWeight: Record<string, number> = { Critical: 3, High: 2, Normal: 1, Low: 0 };
    const openTasks = tasks
      .filter((t) => t.status === 'Available')
      .filter((t) => (maxDistanceKm ? t.distanceKm <= maxDistanceKm : true))
      .map((t) => ({
        taskId: t.id,
        category: t.category,
        quantity: t.quantity,
        distanceKm: t.distanceKm,
        priority: t.priority,
        score: (priorityWeight[t.priority] || 0) * 30 + Math.max(0, 20 - t.distanceKm) + Math.min(20, t.quantity),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    context.rankedOpenTasks = openTasks;
  }

  if (user.role === 'shelter' || user.role === 'admin') {
    toolsUsed.push('get_shelter_request_status_summary');
    const counts: Record<string, number> = {};
    for (const r of requests) {
      counts[r.status] = (counts[r.status] || 0) + 1;
    }
    context.requestStatusCounts = counts;
    context.flaggedDiscrepancies = requests.filter((r) => Boolean(r.discrepancyNote)).length;
  }

  return { context, toolsUsed, supplyGaps };
}

function buildDeterministicAdvisory(
  user: AuthUser,
  question: string | undefined,
  supplyGaps: SupplyGapRow[],
  requests: SupplyRequestRecord[],
  tasks: PickupTaskRecord[],
  toolsUsed: string[],
  maxDistanceKm?: number
): AdvisoryResponse {
  const recs: AdvisoryResponse['recommendations'] = [];
  const qNote = question?.trim() ? ` Focus: "${question.trim().slice(0, 80)}".` : '';

  if (user.role === 'centre') {
    for (const gap of supplyGaps.slice(0, 3)) {
      if (gap.shortfall > 0) {
        recs.push({
          title: `Restock ${gap.category} (+${gap.shortfall} needed)`,
          detail: `Open requests need ${gap.pendingDemand} ${gap.category} vs ${gap.available} currently available.`,
          priority: 'Critical',
          category: gap.category,
        });
      } else if (gap.pendingDemand > 0) {
        recs.push({
          title: `Ready to fulfill ${gap.category}`,
          detail: `${gap.available} available covers ${gap.pendingDemand} pending units. Review and approve open requests.`,
          priority: 'High',
          category: gap.category,
        });
      }
    }
    if (recs.length === 0) {
      recs.push({
        title: 'Inventory balanced',
        detail: 'No pending shortfalls right now. Consider logging incoming winter donations to stay ahead of cold waves.',
        priority: 'Normal',
      });
    }
    return advisoryResponseSchema.parse({
      summary: `Supply check complete across ${supplyGaps.length} item categories.${qNote}`,
      recommendations: recs,
      mode: 'deterministic-advisor',
      toolsUsed,
      advisoryOnly: true,
      disclaimer: 'Advisory insight only. Stock changes require manual approval through validated inventory actions.',
      generatedAt: new Date().toISOString(),
    });
  }

  if (user.role === 'shelter') {
    const pending = requests.filter((r) => r.status === 'Pending').length;
    const delivered = requests.filter((r) => r.status === 'Delivered').length;
    if (delivered > 0) {
      recs.push({
        title: `Confirm ${delivered} delivered request(s)`,
        detail: 'Verify received quantities and confirm receipt so distribution totals stay accurate.',
        priority: 'High',
      });
    }
    if (pending > 0) {
      recs.push({
        title: `${pending} request(s) awaiting match`,
        detail: 'Donation centres review Critical requests first. Ensure required-by dates and quantities are up to date.',
        priority: 'Normal',
      });
    }
    const topGap = supplyGaps.find((g) => g.available > 0);
    if (topGap) {
      recs.push({
        title: `${topGap.category} stock available`,
        detail: `${topGap.available} ${topGap.category} are currently ready across donation centres.`,
        priority: 'Normal',
        category: topGap.category,
      });
    }
    if (recs.length === 0) {
      recs.push({
        title: 'No urgent actions',
        detail: 'All requests are up to date. Submit a new request if additional winter supplies are needed.',
        priority: 'Normal',
      });
    }
    return advisoryResponseSchema.parse({
      summary: `Reviewed ${requests.length} request(s) scoped to your shelter.${qNote}`,
      recommendations: recs,
      mode: 'deterministic-advisor',
      toolsUsed,
      advisoryOnly: true,
      disclaimer: 'Advisory insight only. Submit or confirm requests using the dashboard forms.',
      generatedAt: new Date().toISOString(),
    });
  }

  if (user.role === 'volunteer') {
    const priorityWeight: Record<string, number> = { Critical: 3, High: 2, Normal: 1, Low: 0 };
    const open = tasks
      .filter((t) => t.status === 'Available')
      .filter((t) => (maxDistanceKm ? t.distanceKm <= maxDistanceKm : true))
      .sort(
        (a, b) =>
          (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0) ||
          a.distanceKm - b.distanceKm
      )
      .slice(0, 3);
    for (const t of open) {
      recs.push({
        title: `Recommended: ${t.id} (${t.distanceKm} km)`,
        detail: `${t.quantity} ${t.category} · ${t.priority} priority route.`,
        priority: t.priority === 'Critical' ? 'Critical' : t.priority === 'High' ? 'High' : 'Normal',
        category: t.category,
      });
    }
    if (recs.length === 0) {
      recs.push({
        title: 'No matching open pickups',
        detail: 'Increase your max distance filter or check back shortly for newly approved deliveries.',
        priority: 'Normal',
      });
    }
    return advisoryResponseSchema.parse({
      summary: `Found ${open.length} top recommended pickup route(s) based on urgency and distance.${qNote}`,
      recommendations: recs,
      mode: 'deterministic-advisor',
      toolsUsed,
      advisoryOnly: true,
      disclaimer: 'Recommendations never auto-claim tasks. Click Accept Pickup Task to confirm an assignment.',
      generatedAt: new Date().toISOString(),
    });
  }

  // Admin summary
  const flagged = requests.filter((r) => Boolean(r.discrepancyNote)).length;
  if (flagged > 0) {
    recs.push({
      title: `Review ${flagged} flagged discrepancy report(s)`,
      detail: 'One or more shelters reported delivery discrepancies that need administrator follow-up.',
      priority: 'Critical',
    });
  }
  const biggestGap = supplyGaps.find((g) => g.shortfall > 0);
  if (biggestGap) {
    recs.push({
      title: `Top platform gap: ${biggestGap.category}`,
      detail: `Shortfall of ${biggestGap.shortfall} units (${biggestGap.pendingDemand} requested vs ${biggestGap.available} available).`,
      priority: 'High',
      category: biggestGap.category,
    });
  }
  const unassigned = tasks.filter((t) => t.status === 'Available').length;
  if (unassigned > 0) {
    recs.push({
      title: `${unassigned} pickup task(s) awaiting volunteers`,
      detail: 'Approved allocations are queued and ready for volunteer acceptance.',
      priority: 'Normal',
    });
  }
  if (recs.length === 0) {
    recs.push({
      title: 'Platform operating smoothly',
      detail: 'No unfulfilled gaps or discrepancy alerts detected across current records.',
      priority: 'Normal',
    });
  }
  return advisoryResponseSchema.parse({
    summary: `Platform brief across ${supplyGaps.length} categories, ${requests.length} requests, and ${tasks.length} deliveries.${qNote}`,
    recommendations: recs,
    mode: 'deterministic-advisor',
    toolsUsed,
    advisoryOnly: true,
    disclaimer: 'Read-only advisory summary. All administrative changes require explicit validated actions.',
    generatedAt: new Date().toISOString(),
  });
}

export async function runAdvisoryAgent(params: {
  user: AuthUser;
  question?: string;
  maxDistanceKm?: number;
  inventory: InventoryRecord[];
  requests: SupplyRequestRecord[];
  tasks: PickupTaskRecord[];
}): Promise<AdvisoryResponse> {
  const { user, question, maxDistanceKm, inventory, requests, tasks } = params;
  const { context, toolsUsed, supplyGaps } = buildAnonymizedContext(
    user,
    inventory,
    requests,
    tasks,
    maxDistanceKm
  );

  // Optional external Strands Agents (Python + Amazon Bedrock) endpoint.
  // Never blocks or crashes core workflows if unset or failing.
  const strandsUrl = process.env.STRANDS_AGENT_URL;
  if (process.env.AI_PROVIDER === 'strands' && strandsUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(strandsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: user.role, question: question || '', context, toolsUsed }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const raw = (await res.json()) as unknown;
        const validated = advisoryResponseSchema.safeParse({
          ...(typeof raw === 'object' && raw !== null ? raw : {}),
          mode: 'strands-remote',
          toolsUsed,
          advisoryOnly: true,
          generatedAt: new Date().toISOString(),
        });
        if (validated.success) {
          return validated.data;
        }
        console.warn(JSON.stringify({ level: 'WARN', msg: 'Strands output failed Zod validation; falling back.' }));
      }
    } catch (err) {
      console.warn(
        JSON.stringify({ level: 'WARN', msg: 'Strands agent unreachable; using deterministic fallback.', err: (err as Error)?.message })
      );
    }
  }

  return buildDeterministicAdvisory(user, question, supplyGaps, requests, tasks, toolsUsed, maxDistanceKm);
}
