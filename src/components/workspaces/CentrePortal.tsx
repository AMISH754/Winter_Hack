import { Check, Plus } from 'lucide-react';
import { INITIAL_CENTRES, ITEM_CATEGORIES } from '../../data/seedData';
import type { InventoryItem, MatchResult, SupplyRequest } from '../../types';
import { WashiTape } from '../TactileZine';

export interface NewStockFormState {
  centreId: string;
  category: string;
  quantity: number | string;
  condition: string;
  description: string;
}

interface CentrePortalProps {
  requests: SupplyRequest[];
  inventory: InventoryItem[];
  computeMatchForRequest: (req: SupplyRequest) => MatchResult | null;
  handleApproveAllocation: (req: SupplyRequest) => void;
  handleRejectRequest: (req: SupplyRequest) => void;
  newStock: NewStockFormState;
  setNewStock: React.Dispatch<React.SetStateAction<NewStockFormState>>;
  handleAddStock: (e: React.FormEvent) => void;
}

export const CentrePortal = ({
  requests,
  inventory,
  computeMatchForRequest,
  handleApproveAllocation,
  handleRejectRequest,
  newStock,
  setNewStock,
  handleAddStock,
}: CentrePortalProps) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
    {/* Left 7 cols: Inventory & Incoming Requests */}
    <div className="lg:col-span-7 space-y-6">
      {/* Incoming Shelter Requests + Explainable Matching */}
      <div className="bg-[#FBFBE9] text-[#141716] rounded-xl p-5 sm:p-6 ink-card paper-grain">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-mono-kicker text-[10px] text-[#0A584A] font-bold">
              EXPLAINABLE MATCHING ENGINE
            </div>
            <h2 className="font-display font-bold text-2xl uppercase">Incoming Shelter Requests</h2>
          </div>
          <span className="font-hand text-xl text-[#0A584A]">atomic reserve ↓</span>
        </div>

        <div className="space-y-4">
          {requests.filter((r) => r.status === 'Pending').length === 0 ? (
            <div className="p-6 text-center border-2 border-dashed border-[#141716]/25 rounded-lg text-sm text-[#141716]/70">
              All pending shelter requests have been processed!
            </div>
          ) : (
            requests
              .filter((r) => r.status === 'Pending')
              .map((req, idx) => {
                const match = computeMatchForRequest(req);
                return (
                  <div
                    key={req.id}
                    className="slide-in-row kinetic-card bg-white border-2 border-[#141716] rounded-lg p-4 space-y-3"
                    style={{ animationDelay: `${idx * 65}ms` }}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#0A584A]">{req.id}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              req.priority === 'Critical'
                                ? 'bg-[#FFB5E8] text-[#141716]'
                                : 'bg-[#FFAD49] text-[#141716]'
                            }`}
                          >
                            {req.priority}
                          </span>
                        </div>
                        <div className="font-bold text-base mt-0.5">{req.shelterName}</div>
                        <div className="text-xs text-[#141716]/70">
                          Needs <strong>{req.quantity} {req.category}</strong> · {req.distanceKm} km away · Due{' '}
                          {req.requiredBy}
                        </div>
                      </div>

                      {match && (
                        <div className="text-right bg-[#EFD9FF] px-3 py-1.5 rounded-lg border border-[#141716]">
                          <div className="font-mono-kicker text-[9px] font-bold text-[#0A584A]">MATCH SCORE</div>
                          <div className="font-display font-bold text-xl leading-none">{match.totalScore}/100</div>
                        </div>
                      )}
                    </div>

                    {/* Explainable Score Factors */}
                    {match ? (
                      <div className="grid grid-cols-4 gap-2 text-[10px] font-mono bg-[#FBFBE9] p-2 rounded border border-[#141716]/15">
                        <div>
                          Stock: <strong>{match.factors.stockScore}/40</strong>
                        </div>
                        <div>
                          Dist: <strong>{match.factors.distScore}/25</strong>
                        </div>
                        <div>
                          Urgency: <strong>{match.factors.priorityScore}/20</strong>
                        </div>
                        <div>
                          Cond: <strong>{match.factors.condScore}/15</strong>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-red-700 font-semibold">
                        No available stock for {req.category}.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={() => handleApproveAllocation(req)}
                        className="px-3.5 py-2 rounded-lg bg-[#68D89B] text-[#141716] font-bold text-xs border border-[#141716] hover:bg-[#58c98b] flex items-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve & Reserve Stock
                      </button>
                      <button
                        onClick={() => handleRejectRequest(req)}
                        className="px-3.5 py-2 rounded-lg bg-white text-[#141716] font-semibold text-xs border border-[#141716]/40 hover:bg-red-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>

      {/* Live Inventory Table */}
      <div className="bg-[#161B19] border border-white/10 rounded-xl p-5 sm:p-6">
        <h2 className="font-display font-bold text-xl uppercase mb-4">Centre Inventory Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/15 font-mono-kicker text-[10px] text-[#68D89B]">
                <th className="py-2 pr-3">ITEM</th>
                <th className="py-2 pr-3">HUB</th>
                <th className="py-2 pr-3">AVAIL</th>
                <th className="py-2 pr-3">RESV</th>
                <th className="py-2 pr-3">DIST</th>
                <th className="py-2">COND</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {inventory.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-2.5 pr-3 font-semibold">{inv.category}</td>
                  <td className="py-2.5 pr-3 text-[#9BA6A1] text-xs">{inv.centreName}</td>
                  <td className="py-2.5 pr-3 font-mono font-bold text-[#68D89B]">{inv.available}</td>
                  <td className="py-2.5 pr-3 font-mono text-[#FFAD49]">{inv.reserved}</td>
                  <td className="py-2.5 pr-3 font-mono text-[#EFD9FF]">{inv.distributed}</td>
                  <td className="py-2.5 text-xs">{inv.condition}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Right 5 cols: Add Donated Stock Form */}
    <div className="lg:col-span-5">
      <form onSubmit={handleAddStock} className="kinetic-card bg-[#EFD9FF] text-[#141716] rounded-xl p-6 ink-card sticky top-24">
        <WashiTape color="rgba(104, 216, 155, 0.85)" className="-mt-9 mb-3" />
        <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">INVENTORY INTAKE</div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">Add Donated Stock</h2>

        <div className="space-y-3.5 text-sm">
          <div>
            <label className="block text-xs font-bold mb-1">Donation Centre</label>
            <select
              value={newStock.centreId}
              onChange={(e) => setNewStock({ ...newStock, centreId: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-medium"
            >
              {INITIAL_CENTRES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={newStock.category}
                onChange={(e) => setNewStock({ ...newStock, category: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-medium"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Quantity</label>
              <input
                type="number"
                min="1"
                value={newStock.quantity}
                onChange={(e) => setNewStock({ ...newStock, quantity: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-mono font-bold"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Condition</label>
            <div className="grid grid-cols-3 gap-2">
              {['New', 'Like New', 'Good'].map((cond) => (
                <button
                  type="button"
                  key={cond}
                  onClick={() => setNewStock({ ...newStock, condition: cond })}
                  className={`py-2 rounded-lg text-xs font-bold border-2 border-[#141716] ${
                    newStock.condition === cond ? 'bg-[#141716] text-[#FBFBE9]' : 'bg-[#FBFBE9] text-[#141716]'
                  }`}
                >
                  {cond}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Item Description</label>
            <input
              type="text"
              placeholder="e.g., Heavy thermal wool blankets"
              value={newStock.description}
              onChange={(e) => setNewStock({ ...newStock, description: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-sm uppercase tracking-wider hover:bg-[#0A4D41] transition-colors flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" /> Register Inventory
          </button>
        </div>
      </form>
    </div>
  </div>
);
