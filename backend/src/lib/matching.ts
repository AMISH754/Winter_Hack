import type { InventoryRecord, SupplyRequestRecord } from './types.js';

export interface MatchCandidate {
  item: InventoryRecord;
  totalScore: number;
  factors: {
    stockScore: number;
    distScore: number;
    priorityScore: number;
    condScore: number;
  };
  canFullyCover: boolean;
}

export function selectBestInventoryMatch(
  req: SupplyRequestRecord,
  inventoryItems: InventoryRecord[]
): MatchCandidate | null {
  const candidates = inventoryItems.filter(
    (item) => item.category === req.category && item.available > 0
  );
  if (candidates.length === 0) return null;

  const scored = candidates.map((item) => {
    const coverageRatio = Math.min(1, item.available / req.quantity);
    const stockScore = Math.round(coverageRatio * 40);
    const distScore = Math.max(5, Math.min(25, Math.round(25 - req.distanceKm * 1.1)));
    const priorityScore = req.priority === 'Critical' ? 20 : req.priority === 'High' ? 16 : 12;
    const condScore = item.condition === 'New' ? 15 : item.condition === 'Like New' ? 12 : 9;
    return {
      item,
      totalScore: stockScore + distScore + priorityScore + condScore,
      factors: { stockScore, distScore, priorityScore, condScore },
      canFullyCover: item.available >= req.quantity,
    };
  });

  scored.sort((a, b) => b.totalScore - a.totalScore);
  return scored[0];
}
