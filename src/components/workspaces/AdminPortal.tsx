import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { AuditLog, InventoryItem, LiveMetrics, PickupTask, PlatformUser, SupplyRequest } from '../../types';

interface AdminPortalProps {
  liveMetrics: LiveMetrics;
  users: PlatformUser[];
  requests: SupplyRequest[];
  tasks: PickupTask[];
  inventory: InventoryItem[];
  setConfirmSuspendUser: (user: PlatformUser) => void;
  auditLogs: AuditLog[];
  auditSearch: string;
  setAuditSearch: (search: string) => void;
}

export const AdminPortal = ({
  liveMetrics,
  users,
  requests,
  tasks,
  inventory,
  setConfirmSuspendUser,
  auditLogs,
  auditSearch,
  setAuditSearch,
}: AdminPortalProps) => {
  const [roleFilter, setRoleFilter] = useState('all');

  const filteredUsers =
    roleFilter === 'all' ? users : users.filter((u) => u.role.toLowerCase().includes(roleFilter));
  const flaggedRequests = requests.filter((r) => Boolean(r.discrepancyNote));

  return (
    <div className="space-y-6">
      {/* Platform Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'AVAILABLE UNITS', value: liveMetrics.totalStock, color: '#68D89B' },
          { label: 'RESERVED UNITS', value: liveMetrics.totalReserved, color: '#FFAD49' },
          { label: 'DISTRIBUTED', value: liveMetrics.totalDistributed, color: '#EFD9FF' },
          { label: 'ACTIVE REQUESTS', value: liveMetrics.activeRequests, color: '#A8E4FF' },
          { label: 'REGISTERED USERS', value: liveMetrics.totalUsers || users.length, color: '#FFB5E8' },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#161B19] border border-white/10 rounded-xl p-4">
            <div className="font-mono-kicker text-[10px] text-[#9BA6A1]">{stat.label}</div>
            <div className="font-display font-bold text-3xl mt-1" style={{ color: stat.color }}>
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Flagged Issues Alert */}
      {flaggedRequests.length > 0 && (
        <div className="bg-[#FFAD49] text-[#141716] rounded-xl p-4 border-2 border-[#141716] flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-xs">
            <div className="font-bold uppercase">{flaggedRequests.length} Delivery Discrepancy Report(s)</div>
            {flaggedRequests.map((r) => (
              <div key={r.id} className="mt-1">
                <strong>{r.id}</strong> ({r.shelterName}): {r.discrepancyNote}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User & Organization Management */}
      <div className="bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">
              ACCOUNT MANAGEMENT
            </div>
            <h2 className="font-display font-bold text-2xl uppercase">
              Organizations & Volunteers
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs font-bold">
            {[
              { id: 'all', label: 'All' },
              { id: 'centre', label: 'Centres' },
              { id: 'shelter', label: 'Shelters' },
              { id: 'volunteer', label: 'Volunteers' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setRoleFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg border border-[#141716] ${
                  roleFilter === f.id ? 'bg-[#141716] text-[#FBFBE9]' : 'bg-white text-[#141716]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-[#141716] font-mono-kicker text-[10px]">
                <th className="py-2 pr-4">NAME</th>
                <th className="py-2 pr-4">EMAIL</th>
                <th className="py-2 pr-4">ROLE</th>
                <th className="py-2 pr-4">LOCATION</th>
                <th className="py-2 pr-4">STATUS</th>
                <th className="py-2">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#141716]/15">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-bold">{u.name}</td>
                  <td className="py-3 pr-4 text-xs font-mono text-[#141716]/75">{u.email}</td>
                  <td className="py-3 pr-4 text-xs uppercase font-semibold">{u.role}</td>
                  <td className="py-3 pr-4 text-xs text-[#141716]/75">{u.location}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.status === 'Active' ? 'bg-[#68D89B]' : 'bg-red-200 text-red-900'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.role.toLowerCase() !== 'admin' ? (
                      <button
                        onClick={() => setConfirmSuspendUser(u)}
                        className="px-2.5 py-1 rounded border border-[#141716] text-xs font-bold hover:bg-[#141716] hover:text-[#FBFBE9] transition-colors"
                      >
                        {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-[#141716]/50 font-semibold">Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Donations, Requests & Delivery Operations Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#161B19] border border-white/10 rounded-xl p-6">
          <h3 className="font-display font-bold text-xl uppercase mb-3">Requests Monitor ({requests.length})</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
            {requests.map((r) => (
              <div key={r.id} className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[#68D89B] mr-2">{r.id}</span>
                  <strong>{r.quantity} {r.category}</strong> · {r.shelterName}
                </div>
                <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold">{r.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#161B19] border border-white/10 rounded-xl p-6">
          <h3 className="font-display font-bold text-xl uppercase mb-3">
            Deliveries ({tasks.length}) & Batches ({inventory.length})
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
            {tasks.map((t) => (
              <div key={t.id} className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[#EFD9FF] mr-2">{t.id}</span>
                  {t.quantity} {t.category} → {t.shelterName}
                  <div className="text-[11px] text-[#9BA6A1]">{t.assignedVolunteer || 'Unassigned'}</div>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#0A4D41] text-[#68D89B] text-[10px] font-bold">{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Activity Log */}
      <div className="bg-[#161B19] border border-white/10 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <div className="font-mono-kicker text-[10px] text-[#68D89B]">PLATFORM ACTIVITY</div>
            <h2 className="font-display font-bold text-2xl uppercase">Activity Log</h2>
          </div>
          <input
            type="text"
            placeholder="Filter activity..."
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/15 text-xs text-[#F5F6F2] focus:outline-none"
          />
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {auditLogs
            .filter((l) =>
              `${l.actor} ${l.operation} ${l.detail}`.toLowerCase().includes(auditSearch.toLowerCase())
            )
            .map((log, idx) => (
              <div
                key={log.id}
                className="slide-in-row p-3 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 hover:translate-x-1 transition-all flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{ animationDelay: `${idx * 45}ms` }}
              >
                <div>
                  <span className="font-mono text-[#68D89B] mr-2">{log.timestamp}</span>
                  <span className="font-bold text-[#F5F6F2] mr-2">{log.actor}</span>
                  <span className="font-mono text-[#EFD9FF]">{log.status}</span>
                  <div className="text-[#9BA6A1] mt-0.5">{log.detail}</div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0A4D41] text-[#68D89B]">
                  {log.id}
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
