import type { AuditLog, PlatformUser } from '../../types';

interface AdminPortalProps {
  users: PlatformUser[];
  setConfirmSuspendUser: (user: PlatformUser) => void;
  auditLogs: AuditLog[];
  auditSearch: string;
  setAuditSearch: (search: string) => void;
}

export const AdminPortal = ({
  users,
  setConfirmSuspendUser,
  auditLogs,
  auditSearch,
  setAuditSearch,
}: AdminPortalProps) => (
  <div className="space-y-6">
    {/* User & Organization Management */}
    <div className="bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain">
      <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">
        COGNITO IDENTITY GOVERNANCE
      </div>
      <h2 className="font-display font-bold text-2xl uppercase mb-4">
        Registered Organizations & Volunteers
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b-2 border-[#141716] font-mono-kicker text-[10px]">
              <th className="py-2 pr-4">NAME</th>
              <th className="py-2 pr-4">ROLE</th>
              <th className="py-2 pr-4">LOCATION</th>
              <th className="py-2 pr-4">STATUS</th>
              <th className="py-2">ACTION</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141716]/15">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 pr-4 font-bold">{u.name}</td>
                <td className="py-3 pr-4 text-xs">{u.role}</td>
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
                  <button
                    onClick={() => setConfirmSuspendUser(u)}
                    className="px-2.5 py-1 rounded border border-[#141716] text-xs font-bold hover:bg-[#141716] hover:text-[#FBFBE9] transition-colors"
                  >
                    {u.status === 'Active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* Immutable Audit Log */}
    <div className="bg-[#161B19] border border-white/10 rounded-xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <div className="font-mono-kicker text-[10px] text-[#68D89B]">DYNAMODB IMMUTABLE TRAIL</div>
          <h2 className="font-display font-bold text-2xl uppercase">Platform Audit Logs</h2>
        </div>
        <input
          type="text"
          placeholder="Filter logs..."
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
                <span className="font-mono text-[#EFD9FF]">{log.operation}</span>
                <div className="text-[#9BA6A1] mt-0.5">{log.detail}</div>
              </div>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#0A4D41] text-[#68D89B]">
                {log.txId}
              </span>
            </div>
          ))}
      </div>
    </div>
  </div>
);
