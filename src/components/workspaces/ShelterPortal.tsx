import { CheckCircle2 } from 'lucide-react';
import { ITEM_CATEGORIES } from '../../data/seedData';
import type { SupplyRequest } from '../../types';
import { WashiTape } from '../TactileZine';

export interface NewRequestFormState {
  shelterName: string;
  category: string;
  quantity: number | string;
  priority: string;
  requiredBy: string;
  peopleServed: number | string;
  notes: string;
}

interface ShelterPortalProps {
  requests: SupplyRequest[];
  newReq: NewRequestFormState;
  setNewReq: React.Dispatch<React.SetStateAction<NewRequestFormState>>;
  handleCreateRequest: (e: React.FormEvent) => void;
  handleConfirmReceipt: (req: SupplyRequest) => void;
  handleReportDiscrepancy: (req: SupplyRequest) => void;
}

export const ShelterPortal = ({
  requests,
  newReq,
  setNewReq,
  handleCreateRequest,
  handleConfirmReceipt,
  handleReportDiscrepancy,
}: ShelterPortalProps) => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div className="lg:col-span-5">
      <form onSubmit={handleCreateRequest} className="kinetic-card bg-[#FFAD49] text-[#141716] rounded-xl p-6 ink-card">
        <WashiTape color="rgba(251, 251, 233, 0.85)" className="-mt-9 mb-3" />
        <div className="font-mono-kicker text-[10px] font-bold">SHELTER DISPATCH</div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">Submit Supply Request</h2>

        <div className="space-y-3.5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Item Category</label>
              <select
                value={newReq.category}
                onChange={(e) => setNewReq({ ...newReq, category: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716]"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Quantity Needed</label>
              <input
                type="number"
                min="1"
                value={newReq.quantity}
                onChange={(e) => setNewReq({ ...newReq, quantity: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-mono font-bold"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Urgency Priority</label>
              <select
                value={newReq.priority}
                onChange={(e) => setNewReq({ ...newReq, priority: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-bold"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Normal">Normal</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Required By</label>
              <input
                type="date"
                value={newReq.requiredBy}
                onChange={(e) => setNewReq({ ...newReq, requiredBy: e.target.value })}
                className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Additional Notes</label>
            <textarea
              rows={2}
              placeholder="Specify night shelter wing or sizing..."
              value={newReq.notes}
              onChange={(e) => setNewReq({ ...newReq, notes: e.target.value })}
              className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#141716] text-[#FBFBE9] font-bold text-sm uppercase tracking-wider hover:bg-[#0A4D41] transition-colors"
          >
            Dispatch Request to Engine
          </button>
        </div>
      </form>
    </div>

    <div className="lg:col-span-7 bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain">
      <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">LIVE DELIVERY TRACKER</div>
      <h2 className="font-display font-bold text-2xl uppercase mb-4">My Shelter Requests</h2>

      <div className="space-y-4">
        {requests.map((req, idx) => (
          <div
            key={req.id}
            className="slide-in-row kinetic-card bg-white border-2 border-[#141716] rounded-lg p-4"
            style={{ animationDelay: `${idx * 65}ms` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-[#0A584A]">{req.id}</span>
                <span className="font-bold text-sm">
                  {req.quantity} {req.category}
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#141716] ${
                  req.status === 'Fulfilled'
                    ? 'bg-[#68D89B]'
                    : req.status === 'Delivered'
                    ? 'bg-[#EFD9FF]'
                    : req.status === 'Reserved'
                    ? 'bg-[#A8E4FF]'
                    : 'bg-[#FBFBE9]'
                }`}
              >
                {req.status}
              </span>
            </div>

            <div className="text-xs text-[#141716]/75 mb-3">
              {req.matchedCentreName ? `Matched Hub: ${req.matchedCentreName}` : 'Awaiting centre allocation'} · Priority:{' '}
              <strong>{req.priority}</strong>
            </div>

            {req.status === 'Delivered' && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-dashed border-[#141716]/25">
                <button
                  onClick={() => handleConfirmReceipt(req)}
                  className="px-3.5 py-2 rounded-lg bg-[#68D89B] text-[#141716] font-bold text-xs border border-[#141716] flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Receipt (Reconcile Stock)
                </button>
                <button
                  onClick={() => handleReportDiscrepancy(req)}
                  className="px-3.5 py-2 rounded-lg bg-white text-red-700 font-semibold text-xs border border-red-300"
                >
                  Report Discrepancy
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  </div>
);
