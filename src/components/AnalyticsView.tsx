import { MailOpen } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { EnvelopeCardData } from '../types';

interface InventoryChartRow {
  category: string;
  Available: number;
  Reserved: number;
  Distributed: number;
}

interface PriorityChartRow {
  name: string;
  value: number;
  color: string;
}

interface EfficiencyTrendRow {
  day: string;
  matched: number;
  delivered: number;
}

interface AnalyticsViewProps {
  inventoryChartData: InventoryChartRow[];
  priorityChartData: PriorityChartRow[];
  efficiencyTrendData: EfficiencyTrendRow[];
  activePieIdx: number | null;
  setActivePieIdx: (idx: number | null) => void;
  setEnvelopeCard: (card: EnvelopeCardData | null) => void;
  telemetryCard: EnvelopeCardData;
}

export const AnalyticsView = ({
  inventoryChartData,
  priorityChartData,
  efficiencyTrendData,
  activePieIdx,
  setActivePieIdx,
  setEnvelopeCard,
  telemetryCard,
}: AnalyticsViewProps) => (
  <main className="relative max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8 overflow-hidden">
    {/* Drifting Luminous Background Orbs (Visible Through Translucent Charts!) */}
    <div className="pointer-events-none absolute inset-0 overflow-hidden -z-0" aria-hidden="true">
      <div
        className="ambient-orb absolute -top-10 left-10 w-80 h-80 rounded-full blur-[90px] opacity-40"
        style={{ backgroundColor: '#68D89B' }}
      />
      <div
        className="ambient-orb absolute top-40 right-8 w-96 h-96 rounded-full blur-[100px] opacity-35"
        style={{ backgroundColor: '#EFD9FF', animationDelay: '-3.5s' }}
      />
      <div
        className="ambient-orb absolute bottom-6 left-1/3 w-80 h-80 rounded-full blur-[95px] opacity-30"
        style={{ backgroundColor: '#FFAD49', animationDelay: '-6s' }}
      />
    </div>

    <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="font-mono-kicker text-xs text-[#68D89B] uppercase mb-2">
          TRANSLUCENT VELLUM TELEMETRY · LIVE STATE
        </div>
        <h1 className="font-display font-bold text-4xl sm:text-5xl uppercase">
          IMPACT & <span className="text-[#EFD9FF]">TRANSLUCENT CHARTS</span>
        </h1>
      </div>
      <button
        onClick={() => setEnvelopeCard(telemetryCard)}
        className="px-4 py-2 rounded-xl glass-chart-panel text-xs font-mono-kicker text-[#68D89B] hover:bg-white/15 transition-colors flex items-center gap-2"
      >
        <MailOpen className="w-3.5 h-3.5" /> Open Telemetry Brief
      </button>
    </div>

    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Translucent Bar Chart: Inventory by Category */}
      <div className="lg:col-span-7 glass-chart-panel rounded-2xl p-6 kinetic-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-mono-kicker text-[10px] font-bold text-[#68D89B] mb-1">INVENTORY BREAKDOWN</div>
            <h2 className="font-display font-bold text-xl uppercase text-[#F5F6F2]">
              Available vs Reserved vs Distributed
            </h2>
          </div>
          <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[#EFD9FF]">
            GLASS MODE
          </span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={inventoryChartData}>
              <defs>
                <linearGradient id="glassAvail" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#68D89B" stopOpacity={0.68} />
                  <stop offset="100%" stopColor="#68D89B" stopOpacity={0.18} />
                </linearGradient>
                <linearGradient id="glassResv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFAD49" stopOpacity={0.68} />
                  <stop offset="100%" stopColor="#FFAD49" stopOpacity={0.18} />
                </linearGradient>
                <linearGradient id="glassDist" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EFD9FF" stopOpacity={0.72} />
                  <stop offset="100%" stopColor="#EFD9FF" stopOpacity={0.2} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.10)" />
              <XAxis dataKey="category" tick={{ fill: '#E2E8E5', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.18)' }} />
              <YAxis tick={{ fill: '#E2E8E5', fontSize: 11 }} axisLine={{ stroke: 'rgba(255,255,255,0.18)' }} />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                contentStyle={{
                  backgroundColor: 'rgba(14, 17, 16, 0.72)',
                  backdropFilter: 'blur(14px)',
                  color: '#F5F6F2',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              />
              <Legend wrapperStyle={{ color: '#F5F6F2', fontSize: '12px' }} />
              <Bar dataKey="Available" fill="url(#glassAvail)" stroke="#68D89B" strokeWidth={1.5} radius={[6, 6, 0, 0]} />
              <Bar dataKey="Reserved" fill="url(#glassResv)" stroke="#FFAD49" strokeWidth={1.5} radius={[6, 6, 0, 0]} />
              <Bar dataKey="Distributed" fill="url(#glassDist)" stroke="#EFD9FF" strokeWidth={1.5} radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Translucent Pie Chart: Requests by Priority */}
      <div className="lg:col-span-5 glass-chart-panel rounded-2xl p-6 kinetic-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-1">URGENCY DISTRIBUTION</div>
            <h2 className="font-display font-bold text-xl uppercase text-[#F5F6F2]">Translucent Priority Ring</h2>
          </div>
          <span className="font-hand text-xl text-[#EFD9FF]">hover slices ↻</span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={priorityChartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={92}
                paddingAngle={5}
                onMouseEnter={(_, idx) => setActivePieIdx(idx)}
                onMouseLeave={() => setActivePieIdx(null)}
              >
                {priorityChartData.map((entry, idx) => (
                  <Cell
                    key={idx}
                    fill={entry.color}
                    fillOpacity={activePieIdx === idx ? 0.78 : 0.45}
                    stroke={entry.color}
                    strokeWidth={activePieIdx === idx ? 3 : 1.75}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(14, 17, 16, 0.72)',
                  backdropFilter: 'blur(14px)',
                  color: '#F5F6F2',
                  borderRadius: '12px',
                  border: '1px solid rgba(255,255,255,0.22)',
                }}
              />
              <Legend wrapperStyle={{ color: '#F5F6F2', fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Translucent Area Chart: Distribution Velocity */}
      <div className="lg:col-span-12 glass-chart-panel rounded-2xl p-6 kinetic-card">
        <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-1">FULFILLMENT VELOCITY</div>
        <h2 className="font-display font-bold text-xl uppercase mb-4 text-[#F5F6F2]">
          Weekly Matched vs Delivered Units
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={efficiencyTrendData}>
              <defs>
                <linearGradient id="glassMatchedArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EFD9FF" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#EFD9FF" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="glassDeliveredArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#68D89B" stopOpacity={0.48} />
                  <stop offset="100%" stopColor="#68D89B" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.10)" />
              <XAxis dataKey="day" tick={{ fill: '#E2E8E5', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.18)' }} />
              <YAxis tick={{ fill: '#E2E8E5', fontSize: 12 }} axisLine={{ stroke: 'rgba(255,255,255,0.18)' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(14, 17, 16, 0.75)',
                  backdropFilter: 'blur(14px)',
                  color: '#F5F6F2',
                  borderRadius: '12px',
                  border: '1px solid rgba(104, 216, 155, 0.4)',
                }}
              />
              <Area type="monotone" dataKey="matched" stroke="#EFD9FF" fill="url(#glassMatchedArea)" strokeWidth={2.5} />
              <Area type="monotone" dataKey="delivered" stroke="#68D89B" fill="url(#glassDeliveredArea)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  </main>
);
