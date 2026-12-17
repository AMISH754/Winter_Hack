import type {
  AuditLog,
  InventoryItem,
  MatchResult,
  PickupTask,
  PlatformUser,
  RoleId,
  SupplyRequest,
} from '../types';
import { AdminPortal } from './workspaces/AdminPortal';
import { CentrePortal, type NewStockFormState } from './workspaces/CentrePortal';
import { ShelterPortal, type NewRequestFormState } from './workspaces/ShelterPortal';
import { VolunteerPortal } from './workspaces/VolunteerPortal';

interface WorkspacesViewProps {
  activeRole: RoleId;
  switchRoleWithTear: (role: RoleId) => void;
  requests: SupplyRequest[];
  inventory: InventoryItem[];
  computeMatchForRequest: (req: SupplyRequest) => MatchResult | null;
  handleApproveAllocation: (req: SupplyRequest) => void;
  handleRejectRequest: (req: SupplyRequest) => void;
  newStock: NewStockFormState;
  setNewStock: React.Dispatch<React.SetStateAction<NewStockFormState>>;
  handleAddStock: (e: React.FormEvent) => void;
  newReq: NewRequestFormState;
  setNewReq: React.Dispatch<React.SetStateAction<NewRequestFormState>>;
  handleCreateRequest: (e: React.FormEvent) => void;
  handleConfirmReceipt: (req: SupplyRequest) => void;
  handleReportDiscrepancy: (req: SupplyRequest) => void;
  tasks: PickupTask[];
  maxDistance: number;
  setMaxDistance: (dist: number) => void;
  taskSearch: string;
  setTaskSearch: (search: string) => void;
  handleClaimTask: (task: PickupTask) => void;
  handleProgressTask: (task: PickupTask, nextStatus: string) => void;
  handleCancelTask: (task: PickupTask) => void;
  users: PlatformUser[];
  setConfirmSuspendUser: (user: PlatformUser) => void;
  auditLogs: AuditLog[];
  auditSearch: string;
  setAuditSearch: (search: string) => void;
}

const ROLE_TABS: { id: RoleId; label: string; color: string }[] = [
  { id: 'centre', label: 'Donation Centre', color: '#68D89B' },
  { id: 'shelter', label: 'Shelter / NGO', color: '#FFAD49' },
  { id: 'volunteer', label: 'Volunteer', color: '#FFB5E8' },
  { id: 'admin', label: 'Administrator', color: '#A8E4FF' },
];

export const WorkspacesView = ({
  activeRole,
  switchRoleWithTear,
  requests,
  inventory,
  computeMatchForRequest,
  handleApproveAllocation,
  handleRejectRequest,
  newStock,
  setNewStock,
  handleAddStock,
  newReq,
  setNewReq,
  handleCreateRequest,
  handleConfirmReceipt,
  handleReportDiscrepancy,
  tasks,
  maxDistance,
  setMaxDistance,
  taskSearch,
  setTaskSearch,
  handleClaimTask,
  handleProgressTask,
  handleCancelTask,
  users,
  setConfirmSuspendUser,
  auditLogs,
  auditSearch,
  setAuditSearch,
}: WorkspacesViewProps) => (
  <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
    {/* Role Switcher Bar */}
    <div className="card-pop-in flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
      <div>
        <div className="font-mono-kicker text-[11px] text-[#68D89B] uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#68D89B] animate-pulse" />
          LIVE DYNAMODB-MIRRORED STATE
        </div>
        <h1 className="font-display font-bold text-3xl sm:text-4xl uppercase mt-1">
          OPERATIONS <span className="text-[#EFD9FF]">WORKSPACES</span>
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLE_TABS.map((r) => (
          <button
            key={r.id}
            onClick={() => switchRoleWithTear(r.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 ${
              activeRole === r.id
                ? 'text-[#141716] shadow-[0_3px_0_#141716] -translate-y-0.5 scale-[1.03]'
                : 'bg-white/5 text-[#9BA6A1] hover:bg-white/10 hover:-translate-y-0.5'
            }`}
            style={activeRole === r.id ? { backgroundColor: r.color } : {}}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>

    <div key={activeRole} className="card-pop-in">
      {activeRole === 'centre' && (
      <CentrePortal
        requests={requests}
        inventory={inventory}
        computeMatchForRequest={computeMatchForRequest}
        handleApproveAllocation={handleApproveAllocation}
        handleRejectRequest={handleRejectRequest}
        newStock={newStock}
        setNewStock={setNewStock}
        handleAddStock={handleAddStock}
      />
    )}

    {activeRole === 'shelter' && (
      <ShelterPortal
        requests={requests}
        newReq={newReq}
        setNewReq={setNewReq}
        handleCreateRequest={handleCreateRequest}
        handleConfirmReceipt={handleConfirmReceipt}
        handleReportDiscrepancy={handleReportDiscrepancy}
      />
    )}

    {activeRole === 'volunteer' && (
      <VolunteerPortal
        tasks={tasks}
        maxDistance={maxDistance}
        setMaxDistance={setMaxDistance}
        taskSearch={taskSearch}
        setTaskSearch={setTaskSearch}
        handleClaimTask={handleClaimTask}
        handleProgressTask={handleProgressTask}
        handleCancelTask={handleCancelTask}
      />
    )}

    {activeRole === 'admin' && (
      <AdminPortal
        users={users}
        setConfirmSuspendUser={setConfirmSuspendUser}
        auditLogs={auditLogs}
        auditSearch={auditSearch}
        setAuditSearch={setAuditSearch}
      />
    )}
    </div>
  </main>
);
