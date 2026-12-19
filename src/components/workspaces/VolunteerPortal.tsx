import { CheckCircle2, Handshake, Search, Truck } from 'lucide-react';
import type { PickupTask } from '../../types';
import { WashiTape } from '../TactileZine';

interface VolunteerPortalProps {
  currentUserId?: string;
  tasks: PickupTask[];
  maxDistance: number;
  setMaxDistance: (dist: number) => void;
  taskSearch: string;
  setTaskSearch: (search: string) => void;
  handleClaimTask: (task: PickupTask) => void;
  handleProgressTask: (task: PickupTask, nextStatus: string) => void;
  handleCancelTask: (task: PickupTask) => void;
}

export const VolunteerPortal = ({
  currentUserId,
  tasks,
  maxDistance,
  setMaxDistance,
  taskSearch,
  setTaskSearch,
  handleClaimTask,
  handleProgressTask,
  handleCancelTask,
}: VolunteerPortalProps) => {
  const availableTasks = tasks
    .filter((t) => t.status === 'Available' && t.distanceKm <= maxDistance)
    .filter((t) =>
      `${t.id} ${t.centreName} ${t.shelterName} ${t.category} ${t.pickupAddress} ${t.deliveryAddress}`
        .toLowerCase()
        .includes(taskSearch.toLowerCase())
    );

  const myActiveTasks = tasks.filter(
    (t) =>
      t.status !== 'Available' &&
      t.status !== 'Delivered' &&
      (!currentUserId || t.assignedVolunteerId === currentUserId)
  );

  const myHistoryTasks = tasks.filter(
    (t) => t.status === 'Delivered' && (!currentUserId || t.assignedVolunteerId === currentUserId)
  );

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="bg-[#161B19] border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#9BA6A1]" />
          <input
            type="text"
            placeholder="Search shelter, hub, item, or task ID..."
            value={taskSearch}
            onChange={(e) => setTaskSearch(e.target.value)}
            className="bg-transparent text-sm text-[#F5F6F2] focus:outline-none w-full"
          />
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono-kicker text-[#68D89B]">MAX DISTANCE: {maxDistance} KM</span>
          <input
            type="range"
            min="3"
            max="20"
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="accent-[#68D89B]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Available Pickup Tasks */}
        <div className="bg-[#FBFBE9] text-[#141716] rounded-xl p-6 ink-card paper-grain">
          <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">OPEN ASSIGNMENTS</div>
          <h2 className="font-display font-bold text-2xl uppercase mb-4">Available Pickup Tasks</h2>

          <div className="space-y-4">
            {availableTasks.length === 0 ? (
              <div className="p-6 text-center border-2 border-dashed border-[#141716]/25 rounded-lg text-sm text-[#141716]/70">
                No available pickup tasks match your current distance or search filter.
              </div>
            ) : (
              availableTasks.map((task, idx) => (
                <div
                  key={task.id}
                  className="slide-in-row kinetic-card bg-white border-2 border-[#141716] rounded-lg p-4 space-y-2.5"
                  style={{ animationDelay: `${idx * 65}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#0A584A]">
                      {task.id} · {task.distanceKm} km
                    </span>
                    <span className="px-2 py-0.5 bg-[#FFB5E8] text-[#141716] text-[10px] font-bold rounded">
                      {task.priority}
                    </span>
                  </div>
                  <div className="font-bold text-base">
                    {task.quantity} {task.category}
                  </div>
                  <div className="text-xs text-[#141716]/75 space-y-1">
                    <div><strong>Pickup:</strong> {task.centreName} ({task.pickupAddress})</div>
                    <div><strong>Deliver:</strong> {task.shelterName} ({task.deliveryAddress})</div>
                  </div>
                  <button
                    onClick={() => handleClaimTask(task)}
                    className="w-full mt-2 py-2.5 rounded-lg bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] flex items-center justify-center gap-1.5"
                  >
                    <Handshake className="w-3.5 h-3.5 text-[#68D89B]" /> Accept Pickup Task
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* My Active Tasks */}
        <div className="bg-[#FFB5E8] text-[#141716] rounded-xl p-6 ink-card">
          <WashiTape color="rgba(251, 251, 233, 0.85)" className="-mt-9 mb-3" />
          <div className="font-mono-kicker text-[10px] font-bold">MY ACTIVE ROUTES</div>
          <h2 className="font-display font-bold text-2xl uppercase mb-4">Assigned Deliveries</h2>

          <div className="space-y-4">
            {myActiveTasks.length === 0 ? (
              <div className="p-6 text-center border-2 border-dashed border-[#141716]/30 rounded-lg text-sm text-[#141716]/75 bg-[#FBFBE9]/60">
                No active deliveries assigned to you right now. Accept an open pickup task on the left.
              </div>
            ) : (
              myActiveTasks.map((task, idx) => (
                <div
                  key={task.id}
                  className="slide-in-row kinetic-card bg-[#FBFBE9] border-2 border-[#141716] rounded-lg p-4 space-y-3"
                  style={{ animationDelay: `${idx * 65}ms` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold">{task.id}</span>
                    <span className="px-2 py-0.5 rounded bg-[#141716] text-[#FBFBE9] text-[10px] font-bold">
                      {task.status}
                    </span>
                  </div>
                  <div className="font-bold text-sm">
                    {task.quantity} {task.category} → {task.shelterName}
                  </div>
                  <div className="text-xs text-[#141716]/75">
                    {task.pickupAddress} → {task.deliveryAddress} ({task.distanceKm} km)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {task.status === 'Claimed' && (
                      <button
                        onClick={() => handleProgressTask(task, 'Picked Up')}
                        className="px-3 py-1.5 rounded bg-[#68D89B] border border-[#141716] text-xs font-bold flex items-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" /> Confirm Pickup
                      </button>
                    )}
                    {task.status === 'Picked Up' && (
                      <button
                        onClick={() => handleProgressTask(task, 'In Transit')}
                        className="px-3 py-1.5 rounded bg-[#FFAD49] border border-[#141716] text-xs font-bold"
                      >
                        Start Transit
                      </button>
                    )}
                    {task.status === 'In Transit' && (
                      <button
                        onClick={() => handleProgressTask(task, 'Delivered')}
                        className="px-3 py-1.5 rounded bg-[#68D89B] border border-[#141716] text-xs font-bold flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Delivered
                      </button>
                    )}
                    <button
                      onClick={() => handleCancelTask(task)}
                      className="px-3 py-1.5 rounded bg-white border border-[#141716]/40 text-xs font-semibold"
                    >
                      Cancel & Release
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Delivery History */}
      <div className="bg-[#161B19] border border-white/10 rounded-xl p-6">
        <h2 className="font-display font-bold text-xl uppercase mb-4">My Completed Deliveries</h2>
        {myHistoryTasks.length === 0 ? (
          <div className="text-xs text-[#9BA6A1]">Completed deliveries will appear here once marked delivered.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {myHistoryTasks.map((t) => (
              <div key={t.id} className="p-3.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono text-[#68D89B]">{t.id}</div>
                  <div className="font-bold text-[#F5F6F2] mt-0.5">{t.quantity} {t.category} → {t.shelterName}</div>
                  <div className="text-[#9BA6A1] text-[11px]">{t.distanceKm} km · {t.updatedAt || t.createdAt}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#68D89B] text-[#141716] font-bold text-[10px]">
                  Delivered
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
