import { ArrowRight, CheckCircle2, Database, Layers, ShieldCheck, Zap } from 'lucide-react';
import { WashiTape } from './TactileZine';

const ACCESS_PATTERNS = [
  {
    entity: 'Inventory',
    pk: 'CENTRE#<centreId>',
    sk: 'INV#<invId>',
    gsi: 'GSI1: CAT#Blankets → Available stock',
  },
  {
    entity: 'ShelterRequest',
    pk: 'SHELTER#<shelterId>',
    sk: 'REQ#<reqId>',
    gsi: 'GSI1: STATUS#Pending → Priority queue',
  },
  {
    entity: 'PickupTask',
    pk: 'TASK#<taskId>',
    sk: 'META',
    gsi: 'GSI1: TASK_STATUS#Available → Volunteer feed',
  },
  {
    entity: 'AuditLog',
    pk: 'AUDIT#<YYYY-MM-DD>',
    sk: 'TS#<iso>#<id>',
    gsi: 'Immutable chronological compliance trail',
  },
];

const API_ENDPOINTS = [
  { method: 'POST', color: 'text-[#68D89B]', path: '/inventory', desc: 'Add winter stock (Centre RBAC)' },
  { method: 'POST', color: 'text-[#68D89B]', path: '/requests', desc: 'Submit shelter need (Shelter RBAC)' },
  { method: 'POST', color: 'text-[#EFD9FF]', path: '/allocations/{id}/approve', desc: 'Atomic TransactWrite' },
  { method: 'POST', color: 'text-[#FFAD49]', path: '/tasks/{id}/claim', desc: 'Conditional lock' },
  { method: 'GET', color: 'text-[#A8E4FF]', path: '/admin/audit-logs', desc: 'Admin JWT required' },
];

export const WorkflowView = () => (
  <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
    <div className="card-pop-in">
      <div className="font-mono-kicker text-xs text-[#68D89B] uppercase mb-2 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-[#68D89B] animate-ping" />
        CLOUD-NATIVE ARCHITECTURE · AWS CDK
      </div>
      <h1 className="font-display font-bold text-4xl sm:text-5xl uppercase">
        SINGLE-TABLE <span className="text-[#EFD9FF]">DYNAMODB & API</span>
      </h1>
    </div>

    {/* Animated AWS Request Flow Strip */}
    <div
      className="card-pop-in bg-[#161B19] border border-white/15 rounded-xl p-4 sm:p-5 relative overflow-hidden"
      style={{ animationDelay: '70ms' }}
    >
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        {[
          { label: 'API Gateway', sub: 'Cognito JWT', icon: Zap, accent: '#68D89B' },
          { label: 'AWS Lambda', sub: 'Zod + RBAC', icon: Layers, accent: '#EFD9FF' },
          { label: 'DynamoDB', sub: 'TransactWrite', icon: Database, accent: '#FFAD49' },
          { label: 'Audit Trail', sub: 'Immutable Log', icon: ShieldCheck, accent: '#A8E4FF' },
        ].map((node, idx) => {
          const Icon = node.icon;
          return (
            <div key={node.label} className="flex items-center gap-3 flex-1 min-w-[150px]">
              <div
                className="p-2.5 rounded-lg bg-[#0E1110] border border-white/15 flex items-center gap-2.5 flex-1 hover:-translate-y-0.5 transition-transform"
              >
                <div
                  className="w-8 h-8 rounded-md flex items-center justify-center text-[#141716] shrink-0"
                  style={{ backgroundColor: node.accent }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#F5F6F2]">{node.label}</div>
                  <div className="font-mono text-[10px] text-[#9BA6A1]">{node.sub}</div>
                </div>
              </div>
              {idx < 3 && <ArrowRight className="w-4 h-4 text-[#68D89B] hidden sm:block shrink-0 animate-pulse" />}
            </div>
          );
        })}
      </div>
      {/* Zipping data packet indicator */}
      <div className="mt-3 h-1 w-full bg-white/5 rounded-full overflow-hidden relative">
        <div className="packet-zip absolute top-0 left-0 h-full w-28 rounded-full bg-gradient-to-r from-transparent via-[#68D89B] to-[#EFD9FF]" />
      </div>
    </div>

    {/* DynamoDB Single-Table Access Patterns */}
    <div
      className="card-pop-in kinetic-card bg-[#FBFBE9] text-[#141716] rounded-xl p-6 sm:p-8 ink-card paper-grain"
      style={{ animationDelay: '140ms' }}
    >
      <WashiTape color="rgba(104, 216, 155, 0.85)" className="-mt-9 mb-4" />
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <h2 className="font-display font-bold text-2xl uppercase">DynamoDB Single-Table Access Patterns</h2>
        <span className="font-mono-kicker text-[10px] bg-[#0A4D41] text-[#FBFBE9] px-2.5 py-1 rounded pulse-ring-mint">
          ZERO TABLE SCANS
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="border-b-2 border-[#141716] font-mono-kicker text-[10px] text-[#0A584A]">
              <th className="py-2.5 pr-4">ENTITY</th>
              <th className="py-2.5 pr-4">PARTITION KEY (PK)</th>
              <th className="py-2.5 pr-4">SORT KEY (SK)</th>
              <th className="py-2.5">GSI1 / ACCESS PATTERN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#141716]/15 font-mono text-xs">
            {ACCESS_PATTERNS.map((row, idx) => (
              <tr
                key={row.entity}
                className="slide-in-row hover:bg-[#68D89B]/20 transition-colors"
                style={{ animationDelay: `${200 + idx * 70}ms` }}
              >
                <td className="py-3 pr-4 font-bold font-body">{row.entity}</td>
                <td className="py-3 pr-4">{row.pk}</td>
                <td className="py-3 pr-4">{row.sk}</td>
                <td className="py-3">{row.gsi}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* REST API Contracts & IAM Least Privilege */}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div
        className="card-pop-in kinetic-card bg-[#0A4D41] rounded-xl p-6 border border-white/15"
        style={{ animationDelay: '220ms' }}
      >
        <div className="font-mono-kicker text-[10px] text-[#68D89B] mb-2">API GATEWAY HTTP API</div>
        <h3 className="font-display font-bold text-2xl uppercase mb-4">Core Domain Endpoints</h3>
        <ul className="space-y-2.5 font-mono text-xs text-[#F5F6F2]/90">
          {API_ENDPOINTS.map((ep, idx) => (
            <li
              key={ep.path}
              className="slide-in-row p-2 rounded-lg bg-[#0E1110]/35 border border-white/10 hover:translate-x-1 transition-transform"
              style={{ animationDelay: `${280 + idx * 60}ms` }}
            >
              <span className={`${ep.color} font-bold`}>{ep.method}</span> {ep.path} — {ep.desc}
            </li>
          ))}
        </ul>
      </div>

      <div
        className="card-pop-in kinetic-card bg-[#EFD9FF] text-[#141716] rounded-xl p-6 ink-card"
        style={{ animationDelay: '300ms' }}
      >
        <WashiTape color="rgba(251, 251, 233, 0.85)" className="-mt-9 mb-3" />
        <div className="font-mono-kicker text-[10px] text-[#0A584A] font-bold mb-2">SECURITY & IAM</div>
        <h3 className="font-display font-bold text-2xl uppercase mb-4">Least-Privilege Boundaries</h3>
        <ul className="space-y-2.5 text-sm">
          {[
            'Server-side Cognito JWT verification on every Lambda handler.',
            "Volunteers cannot read other volunteers' private task manifests.",
            'Ordinary users can never self-escalate to Administrator role.',
            'S3 presigned URLs enforce image MIME type and 5MB size limit.',
          ].map((rule, idx) => (
            <li
              key={idx}
              className="slide-in-row flex items-start gap-2 bg-white/55 p-2 rounded-lg border border-[#141716]/15 hover:translate-x-1 transition-transform"
              style={{ animationDelay: `${340 + idx * 60}ms` }}
            >
              <CheckCircle2 className="w-4 h-4 text-[#0A584A] shrink-0 mt-0.5" /> {rule}
            </li>
          ))}
        </ul>
      </div>
    </div>
  </main>
);
