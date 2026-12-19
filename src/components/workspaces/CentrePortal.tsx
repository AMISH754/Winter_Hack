import { useState } from 'react';
import { Check, Pencil, Plus, Save, X } from 'lucide-react';
import { ITEM_CATEGORIES } from '../../data/seedData';
import type { InventoryItem, MatchResult, PickupTask, SupplyRequest } from '../../types';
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
  tasks: PickupTask[];
  computeMatchForRequest: (req: SupplyRequest) => MatchResult | null;
  handleApproveAllocation: (req: SupplyRequest) => void;
  handleRejectRequest: (req: SupplyRequest) => void;
  newStock: NewStockFormState;
  setNewStock: React.Dispatch<React.SetStateAction<NewStockFormState>>;
  handleAddStock: (e: React.FormEvent) => void;
  handleUpdateInventoryQty: (itemId: string, nextAvailable: number) => void;
}

export const CentrePortal = ({
  requests,
  inventory,
  tasks,
  computeMatchForRequest,
  handleApproveAllocation,
  handleRejectRequest,
  newStock,
  setNewStock,
  handleAddStock,
  handleUpdateInventoryQty,
}: CentrePortalProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftQty, setDraftQty] = useState<string>('');

  const pendingRequests = requests.filter((r) => r.status === 'Pending');
  const historyRequests = requests.filter((r) => r.status !== 'Pending');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left 7 cols: Requests, Inventory & History */}
      <div className="lg:col-span-7 space-y-6">
        {/* Incoming Shelter Requests */}
        <div className="bg-[#FBFBE9] text-[#141716] rounded-xl p-5 sm:p-6 ink-card paper-grain">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-mono-kicker text-[10px] text-[#0A584A] font-bold">
                SMART MATCHING
              </div>
              <h2 className="font-display font-bold text-2xl uppercase">Incoming Shelter Requests</h2>
            </div>
            <span className="font-mono text-xs font-bold bg-[#141716] text-[#68D89B] px-2.5 py-1 rounded">
              {pendingRequests.length} pending
            </span>
          </div>

          <div className="space-y-4">
            {pendingRequests.length === 0 ? (
              <div className="p-6 text-center border-2 border-dashed border-[#141716]/25 rounded-lg text-sm text-[#141716]/70">
                All pending shelter requests have been processed!
              </div>
            ) : (
              pendingRequests.map((req, idx) => {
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
                          Needs <strong>{req.quantity} {req.category}</strong> · {req.distanceKm} km away · Due {req.requiredBy}
                        </div>
                      </div>

                      {match && (
                        <div className="text-right bg-[#EFD9FF] px-3 py-1.5 rounded-lg border border-[#141716]">
                          <div className="font-mono-kicker text-[9px] font-bold text-[#0A584A]">MATCH SCORE</div>
                          <div className="font-display font-bold text-xl leading-none">{match.totalScore}/100</div>
                        </div>
                      )}
                    </div>

                    {match ? (
                      <div className="grid grid-cols-4 gap-2 text-[10px] font-mono bg-[#FBFBE9] p-2 rounded border border-[#141716]/15">
                        <div>Stock: <strong>{match.factors.stockScore}/40</strong></div>
                        <div>Dist: <strong>{match.factors.distScore}/25</strong></div>
                        <div>Urgency: <strong>{match.factors.priorityScore}/20</strong></div>
                        <div>Cond: <strong>{match.factors.condScore}/15</strong></div>
                      </div>
                    ) : (
                      <div className="text-xs text-red-700 font-semibold">
                        No available stock for {req.category} at your centre.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={() => handleApproveAllocation(req)}
                        disabled={!match || !match.canFullyCover}
                        className="px-3.5 py-2 rounded-lg bg-[#68D89B] text-[#141716] font-bold text-xs border border-[#141716] hover:bg-[#58c98b] disabled:opacity-45 disabled:cursor-not-allowed flex items-center gap-1.5"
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
                      {match && !match.canFullyCover && (
                        <span className="text-[11px] font-semibold text-amber-800">
                          Best batch has {match.item.available}/{req.quantity} units available.
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Inventory Table (with inline Edit Available Quantity) */}
        <div className="bg-[#161B19] border border-white/10 rounded-xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-xl uppercase">Centre Inventory</h2>
            <span className="text-xs text-[#9BA6A1]">{inventory.length} batches</span>
          </div>
          {inventory.length === 0 ? (
            <div className="p-6 text-center border border-dashed border-white/15 rounded-lg text-sm text-[#9BA6A1]">
              No inventory registered yet. Add your first donation batch using the form.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-white/15 font-mono-kicker text-[10px] text-[#68D89B]">
                    <th className="py-2 pr-3">ITEM</th>
                    <th className="py-2 pr-3">AVAIL</th>
                    <th className="py-2 pr-3">RESV</th>
                    <th className="py-2 pr-3">DIST</th>
                    <th className="py-2 pr-3">COND</th>
                    <th className="py-2">UPDATE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {inventory.map((inv) => {
                    const isEditing = editingId === inv.id;
                    return (
                      <tr key={inv.id}>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold">{inv.category}</div>
                          <div className="text-[11px] text-[#9BA6A1] truncate max-w-[180px]">{inv.description}</div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-[#68D89B]">
                          {isEditing ? (
                            <input
                              type="number"
                              min="0"
                              value={draftQty}
                              onChange={(e) => setDraftQty(e.target.value)}
                              className="w-16 px-2 py-1 rounded bg-[#0E1110] border border-[#68D89B] text-white text-xs"
                            />
                          ) : (
                            inv.available
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[#FFAD49]">{inv.reserved}</td>
                        <td className="py-2.5 pr-3 font-mono text-[#EFD9FF]">{inv.distributed}</td>
                        <td className="py-2.5 pr-3 text-xs">{inv.condition}</td>
                        <td className="py-2.5">
                          {isEditing ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  const num = parseInt(draftQty, 10);
                                  if (!isNaN(num) && num >= 0) {
                                    handleUpdateInventoryQty(inv.id, num);
                                  }
                                  setEditingId(null);
                                }}
                                className="p-1.5 rounded bg-[#68D89B] text-[#141716]"
                                title="Save quantity"
                              >
                                <Save className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded bg-white/10 text-white"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingId(inv.id);
                                setDraftQty(String(inv.available));
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-[11px]"
                            >
                              <Pencil className="w-3 h-3" /> Edit
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Reservation & Fulfillment History */}
        <div className="bg-[#161B19] border border-white/10 rounded-xl p-5 sm:p-6">
          <h2 className="font-display font-bold text-xl uppercase mb-4">Reservation & Fulfillment History</h2>
          {historyRequests.length === 0 && tasks.length === 0 ? (
            <div className="text-xs text-[#9BA6A1]">No completed or active reservations yet.</div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {tasks.map((t) => (
                <div key={t.id} className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono text-[#68D89B] mr-2">{t.id}</span>
                    <strong>{t.quantity} {t.category}</strong> → {t.shelterName}
                    <div className="text-[#9BA6A1] text-[11px] mt-0.5">
                      Volunteer: {t.assignedVolunteer || 'Awaiting pickup'} · Request {t.requestId}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0A4D41] text-[#68D89B] font-bold text-[10px]">
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right 5 cols: Add Donated Stock Form */}
      <div className="lg:col-span-5">
        <form onSubmit={handleAddStock} className="kinetic-card bg-[#EFD9FF] text-[#141716] rounded-xl p-6 ink-card sticky top-28">
          <WashiTape color="rgba(104, 216, 155, 0.85)" className="-mt-9 mb-3" />
          <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">DONATION INTAKE</div>
          <h2 className="font-display font-bold text-2xl uppercase mb-4">Register Donated Stock</h2>

          <div className="space-y-3.5 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Category</label>
                <select
                  value={newStock.category}
                  onChange={(e) => setNewStock({ ...newStock, category: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-medium"
                >
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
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
};
