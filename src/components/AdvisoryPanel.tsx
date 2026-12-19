import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/apiClient';
import type { RoleId } from '../types';

interface AdvisoryItem {
  title: string;
  detail: string;
  priority: 'Critical' | 'High' | 'Normal';
  category?: string;
}

interface AdvisoryPayload {
  summary: string;
  recommendations: AdvisoryItem[];
  mode: string;
  disclaimer: string;
}

interface AdvisoryPanelProps {
  role: RoleId;
  maxDistanceKm?: number;
}

const ROLE_PLACEHOLDER: Record<RoleId, string> = {
  centre: 'e.g., Which winter items have the biggest shortfall right now?',
  shelter: 'e.g., What should I follow up on for pending deliveries?',
  volunteer: 'e.g., Which open pickup route should I prioritize first?',
  admin: 'e.g., Summarize platform gaps and flagged delivery issues.',
};

export const AdvisoryPanel = ({ role, maxDistanceKm }: AdvisoryPanelProps) => {
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AdvisoryPayload | null>(null);

  const handleAsk = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<AdvisoryPayload>('POST', '/assistant/advise', {
        question: question.trim() || undefined,
        ...(role === 'volunteer' && maxDistanceKm ? { maxDistanceKm } : {}),
      });
      if (!res.payload.ok || !res.payload.data) {
        setErrorMsg(res.payload.error || 'Recommendations are temporarily unavailable.');
        return;
      }
      setResult(res.payload.data);
    } catch {
      setErrorMsg('Advisory service is unavailable. Core dashboard actions continue working normally.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-[#161B19] border border-white/15 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#EFD9FF] text-[#141716] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="font-mono-kicker text-[10px] text-[#68D89B] uppercase">SMART INSIGHTS · ADVISORY ONLY</div>
            <h2 className="font-display font-bold text-lg uppercase text-[#F5F6F2]">
              Planning Recommendations
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleAsk()}
          disabled={busy}
          className="px-3.5 py-1.5 rounded-lg bg-[#68D89B] text-[#141716] font-bold text-xs hover:bg-[#7CE3AB] disabled:opacity-50"
        >
          {busy ? 'Analyzing...' : 'Get Recommendations'}
        </button>
      </div>

      <form onSubmit={(e) => void handleAsk(e)} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={ROLE_PLACEHOLDER[role]}
          maxLength={300}
          className="flex-1 px-3 py-2 rounded-lg bg-[#0E1110] border border-white/15 text-xs text-[#F5F6F2] focus:outline-none focus:border-[#68D89B]"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-[#F5F6F2] flex items-center gap-1.5 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" /> Ask
        </button>
      </form>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
          {errorMsg}
        </div>
      )}

      {result && (
        <div className="space-y-3 pt-1">
          <div className="text-xs text-[#F5F6F2]/90">{result.summary}</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {result.recommendations.map((rec, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-lg bg-[#0E1110] border border-white/15 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                      rec.priority === 'Critical'
                        ? 'bg-[#FFB5E8] text-[#141716]'
                        : rec.priority === 'High'
                          ? 'bg-[#FFAD49] text-[#141716]'
                          : 'bg-[#68D89B] text-[#141716]'
                    }`}
                  >
                    {rec.priority}
                  </span>
                  {rec.category && (
                    <span className="font-mono text-[10px] text-[#9BA6A1]">{rec.category}</span>
                  )}
                </div>
                <div className="text-xs font-bold text-[#F5F6F2]">{rec.title}</div>
                <div className="text-[11px] text-[#9BA6A1] leading-relaxed">{rec.detail}</div>
              </div>
            ))}
          </div>
          <div className="text-[10px] text-[#9BA6A1]">{result.disclaimer}</div>
        </div>
      )}
    </section>
  );
};
