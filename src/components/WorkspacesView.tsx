import { RefreshCw } from 'lucide-react';
import type {
  AuditLog,
  CurrentUser,
  InventoryItem,
  LiveMetrics,
  MatchResult,
  PickupTask,
  PlatformUser,
  SupplyRequest,
} from '../types';
import { AdvisoryPanel } from './AdvisoryPanel';
import { AdminPortal } from './workspaces/AdminPortal';
import { CentrePortal, type NewStockFormState } from './workspaces/CentrePortal';
import { ShelterPortal, type NewRequestFormState } from './workspaces/ShelterPortal';
import { VolunteerPortal } from './workspaces/VolunteerPortal';

interface WorkspacesViewProps {
  currentUser: CurrentUser;
  loading: boolean;
  onRefresh: () => void;
  liveMetrics: LiveMetrics;
  requests: SupplyRequest[];
  inventory: InventoryItem[];
  computeMatchForRequest: (req: SupplyRequest) => MatchResult | null;
  handleApproveAllocation: (req: SupplyRequest) => void;
  handleRejectRequest: (req: SupplyRequest) => void;
  newStock: NewStockFormState;
  setNewStock: React.Dispatch<React.SetStateAction<NewStockFormState>>;
  handleAddStock: (e: React.FormEvent) => void;
  handleUpdateInventoryQty: (itemId: string, nextAvailable: number) => void;
  newReq: NewRequestFormState;
  setNewReq: React.Dispatch<React.SetStateAction<NewRequestFormState>>;
  handleCreateRequest: (e: React.FormEvent) => void;
  handleConfirmReceipt: (req: SupplyRequest) => void;
  handleReportDiscrepancy: (req: SupplyRequest, note: string) => void;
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

const ROLE_ACCENT: Record<CurrentUser['role'], { color: string; heading: string; kicker: string }> = {
  centre: { color: '#68D89B', heading: 'DONATION CENTRE', kicker: 'INVENTORY & REQUESTS' },
  shelter: { color: '#FFAD49', heading: 'SHELTER / NGO', kicker: 'SUPPLY REQUESTS & DELIVERIES' },
  volunteer: { color: '#FFB5E8', heading: 'VOLUNTEER', kicker: 'PICKUPS & DELIVERIES' },
  admin: { color: '#A8E4FF', heading: 'ADMINISTRATOR', kicker: 'PLATFORM MANAGEMENT' },
};

export const WorkspacesView = ({
  currentUser,
  loading,
  onRefresh,
  liveMetrics,
  requests,
  inventory,
  computeMatchForRequest,
  handleApproveAllocation,
  handleRejectRequest,
  newStock,
  setNewStock,
  handleAddStock,
  handleUpdateInventoryQty,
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
}: WorkspacesViewProps) => {
  const meta = ROLE_ACCENT[currentUser.role];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Role-Specific Dashboard Header (NO role-switching buttons) */}
      <div className="card-pop-in flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="font-mono-kicker text-[11px] uppercase flex items-center gap-2" style={{ color: meta.color }}>
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.color }} />
            {meta.kicker}
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl uppercase mt-1">
            {meta.heading} <span className="text-[#EFD9FF]">DASHBOARD</span>
          </h1>
          <p className="text-xs text-[#9BA6A1] mt-1">
            Signed in as <strong className="text-[#F5F6F2]">{currentUser.name}</strong> ({currentUser.roleLabel})
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-[#F5F6F2] hover:bg-white/10 disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh Data'}
        </button>
      </div>

      {loading && inventory.length === 0 && requests.length === 0 && tasks.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white/5 border border-white/10 text-sm text-[#9BA6A1]">
          Loading your dashboard data...
        </div>
      ) : (
        <div key={currentUser.role} className="card-pop-in">
          {currentUser.role === 'centre' && (
            <CentrePortal
              requests={requests}
              inventory={inventory}
              tasks={tasks}
              computeMatchForRequest={computeMatchForRequest}
              handleApproveAllocation={handleApproveAllocation}
              handleRejectRequest={handleRejectRequest}
              newStock={newStock}
              setNewStock={setNewStock}
              handleAddStock={handleAddStock}
              handleUpdateInventoryQty={handleUpdateInventoryQty}
            />
          )}

          {currentUser.role === 'shelter' && (
            <ShelterPortal
              requests={requests}
              newReq={newReq}
              setNewReq={setNewReq}
              handleCreateRequest={handleCreateRequest}
              handleConfirmReceipt={handleConfirmReceipt}
              handleReportDiscrepancy={handleReportDiscrepancy}
            />
          )}

          {currentUser.role === 'volunteer' && (
            <VolunteerPortal
              currentUserId={currentUser.id}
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

          {currentUser.role === 'admin' && (
            <AdminPortal
              liveMetrics={liveMetrics}
              users={users}
              requests={requests}
              tasks={tasks}
              inventory={inventory}
              setConfirmSuspendUser={setConfirmSuspendUser}
              auditLogs={auditLogs}
              auditSearch={auditSearch}
              setAuditSearch={setAuditSearch}
            />
          )}

          <div className="mt-6">
            <AdvisoryPanel role={currentUser.role} maxDistanceKm={maxDistance} />
          </div>
        </div>
      )}
    </main>
  );
};
