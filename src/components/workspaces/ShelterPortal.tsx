import { useState } from 'react';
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
  handleReportDiscrepancy: (req: SupplyRequest, note: string) => void;
}

export const ShelterPortal = ({
  requests,
  newReq,
  setNewReq,
  handleCreateRequest,
  handleConfirmReceipt,
  handleReportDiscrepancy,
}: ShelterPortalProps) => {
  const [discrepancyReqId, setDiscrepancyReqId] = useState<string | null>(null);
  const [discrepancyNote, setDiscrepancyNote] = useState('');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5">
        <form onSubmit={handleCreateRequest} className="kinetic-card bg-[#FFAD49] text-[#141716] rounded-xl p-6 ink-card sticky top-28">
          <WashiTape color="rgba(251, 251, 233, 0.85)" className="-mt-9 mb-3" />
          <div className="font-mono-kicker text-[10px] font-bold">WINTER AID REQUEST</div>
          <h2 className="font-display font-bold text-2xl uppercase mb-4">Submit Supply Request</h2>

          <div className="space-y-3.5 text-sm">
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-bold mb-1">Shelter / NGO Name</label>
                <input
                  type="text"
                  required
                  value={newReq.shelterName}
                  onChange={(e) => setNewReq({ ...newReq, shelterName: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-medium"
                  placeholder="Your shelter name"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">People Served</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={newReq.peopleServed}
                  onChange={(e) => setNewReq({ ...newReq, peopleServed: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716] font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Item Category</label>
                <select
                  value={newReq.category}
                  onChange={(e) => setNewReq({ ...newReq, category: e.target.value })}
                  className="w-full p-2.5 rounded-lg bg-[#FBFBE9] border-2 border-[#141716]"
                >
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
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
              Submit Request
            </button>
          </div>
        </form>
      </div>

      <div className="lg:col-span-7 bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain">
        <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">LIVE DELIVERY TRACKER</div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">My Shelter Requests</h2>

        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="p-6 text-center border-2 border-dashed border-[#141716]/25 rounded-lg text-sm text-[#141716]/70">
              No supply requests submitted yet. Use the form to request winter essentials.
            </div>
          ) : (
            requests.map((req, idx) => (
              <div
                key={req.id}
                className="slide-in-row kinetic-card bg-white border-2 border-[#141716] rounded-lg p-4"
                style={{ animationDelay: `${idx * 65}ms` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0A584A]">{req.id}</span>
                    <span className="font-bold text-sm">{req.quantity} {req.category}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-[#141716] ${
                      req.status === 'Fulfilled'
                        ? 'bg-[#68D89B]'
                        : req.status === 'Delivered'
                          ? 'bg-[#EFD9FF]'
                          : req.status === 'Reserved'
                            ? 'bg-[#A8E4FF]'
                            : req.status === 'Rejected'
                              ? 'bg-red-200'
                              : 'bg-[#FBFBE9]'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>

                <div className="text-xs text-[#141716]/75 mb-2">
                  {req.matchedCentreName ? `Matched Centre: ${req.matchedCentreName}` : 'Awaiting donation centre match'} · Priority:{' '}
                  <strong>{req.priority}</strong> · Due {req.requiredBy}
                </div>

                {req.discrepancyNote && (
                  <div className="text-xs font-semibold text-amber-800 bg-amber-100 border border-amber-300 rounded p-2 mb-2">
                    Flagged Discrepancy: {req.discrepancyNote}
                  </div>
                )}

                {req.status === 'Delivered' && (
                  <div className="space-y-2 pt-2 border-t border-dashed border-[#141716]/25">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleConfirmReceipt(req)}
                        className="px-3.5 py-2 rounded-lg bg-[#68D89B] text-[#141716] font-bold text-xs border border-[#141716] flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Receipt
                      </button>
                      <button
                        onClick={() => {
                          setDiscrepancyReqId(discrepancyReqId === req.id ? null : req.id);
                          setDiscrepancyNote('');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-white text-red-700 font-semibold text-xs border border-red-300"
                      >
                        Report Discrepancy
                      </button>
                    </div>

                    {discrepancyReqId === req.id && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (discrepancyNote.trim().length < 4) return;
                          handleReportDiscrepancy(req, discrepancyNote.trim());
                          setDiscrepancyReqId(null);
                          setDiscrepancyNote('');
                        }}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          required
                          minLength={4}
                          placeholder="Describe missing or damaged items..."
                          value={discrepancyNote}
                          onChange={(e) => setDiscrepancyNote(e.target.value)}
                          className="flex-1 p-2 rounded border border-[#141716] text-xs"
                        />
                        <button
                          type="submit"
                          className="px-3 py-2 rounded bg-[#141716] text-[#FBFBE9] text-xs font-bold"
                        >
                          Submit
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
