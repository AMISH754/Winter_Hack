import { Camera, Lock, Search } from 'lucide-react';
import type { PickupTask } from '../../types';
import { WashiTape } from '../TactileZine';

interface VolunteerPortalProps {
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
  tasks,
  maxDistance,
  setMaxDistance,
  taskSearch,
  setTaskSearch,
  handleClaimTask,
  handleProgressTask,
  handleCancelTask,
}: VolunteerPortalProps) => (
  <div className="space-y-6">
    {/* Filter Bar */}
    <div className="bg-[#161B19] border border-white/10 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-1 min-w-[220px]">
        <Search className="w-4 h-4 text-[#9BA6A1]" />
        <input
          type="text"
          placeholder="Search shelter, hub, or item..."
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
        <div className="font-mono-kicker text-[10px] font-bold text-[#0A584A]">ATOMIC CLAIM QUEUE</div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">Available Pickup Tasks</h2>

        <div className="space-y-4">
          {tasks
            .filter((t) => t.status === 'Available' && t.distanceKm <= maxDistance)
            .filter((t) =>
              `${t.centreName} ${t.shelterName} ${t.category}`.toLowerCase().includes(taskSearch.toLowerCase())
            )
            .map((task, idx) => (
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
                  <div>
                    <strong>Pickup:</strong> {task.centreName} ({task.pickupAddress})
                  </div>
                  <div>
                    <strong>Deliver:</strong> {task.shelterName} ({task.deliveryAddress})
                  </div>
                </div>
                <button
                  onClick={() => handleClaimTask(task)}
                  className="w-full mt-2 py-2.5 rounded-lg bg-[#141716] text-[#FBFBE9] font-bold text-xs uppercase tracking-wider hover:bg-[#0A4D41] flex items-center justify-center gap-1.5"
                >
                  <Lock className="w-3.5 h-3.5 text-[#68D89B]" /> Claim Task Atomically
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* My Active Tasks */}
      <div className="bg-[#FFB5E8] text-[#141716] rounded-xl p-6 ink-card">
        <WashiTape color="rgba(251, 251, 233, 0.85)" className="-mt-9 mb-3" />
        <div className="font-mono-kicker text-[10px] font-bold">MY ACTIVE ROUTES</div>
        <h2 className="font-display font-bold text-2xl uppercase mb-4">Assigned Deliveries</h2>

        <div className="space-y-4">
          {tasks
            .filter((t) => t.status !== 'Available')
            .map((task, idx) => (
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
                <div className="flex flex-wrap gap-2">
                  {task.status === 'Claimed' && (
                    <button
                      onClick={() => handleProgressTask(task, 'Picked Up')}
                      className="px-3 py-1.5 rounded bg-[#68D89B] border border-[#141716] text-xs font-bold flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Confirm Pickup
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
                      className="px-3 py-1.5 rounded bg-[#68D89B] border border-[#141716] text-xs font-bold"
                    >
                      Mark Delivered
                    </button>
                  )}
                  {task.status !== 'Delivered' && (
                    <button
                      onClick={() => handleCancelTask(task)}
                      className="px-3 py-1.5 rounded bg-white border border-[#141716]/40 text-xs font-semibold"
                    >
                      Cancel & Release
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  </div>
);
