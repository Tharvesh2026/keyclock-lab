import { useMemo, useState } from 'react';
import { Check, Copy, Play, Sparkles, Terminal, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PROMQL_FUNCTIONS, PROMQL_PRESETS, pickText } from '../data/troubleshootingScenarios';
import { LanguageMode, SimulationState } from '../types/lab';
import { highlightPromQL } from './PromQLBlock';

interface PromQLPlaygroundProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageMode;
  sim: SimulationState;
  onMarkCompleted: () => void;
}

export function PromQLPlayground({
  isOpen,
  onClose,
  language,
  sim,
  onMarkCompleted,
}: PromQLPlaygroundProps) {
  const [selectedPresetId, setSelectedPresetId] = useState(PROMQL_PRESETS[1].id);
  const [queryText, setQueryText] = useState(PROMQL_PRESETS[1].query);
  const [selectedFnName, setSelectedFnName] = useState<string>(PROMQL_FUNCTIONS[0].name);
  const [copied, setCopied] = useState(false);

  // Low-latency gemini-3.1-flash-lite explanation state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const activePreset = useMemo(() => {
    const matched = PROMQL_PRESETS.find((p) => queryText.includes(p.query.split('\n')[0].trim()));
    return matched ?? PROMQL_PRESETS.find((p) => p.id === selectedPresetId) ?? PROMQL_PRESETS[0];
  }, [queryText, selectedPresetId]);

  const activeFn = useMemo(
    () => PROMQL_FUNCTIONS.find((f) => f.name === selectedFnName) ?? PROMQL_FUNCTIONS[0],
    [selectedFnName]
  );

  const simEval = useMemo(() => {
    const nodesUpCount = Object.values(sim.nodesUp).filter(Boolean).length;
    const avgGcPauseMs = sim.gcCount > 0 ? Math.round((sim.gcPauseSumSec / sim.gcCount) * 1000) : 40;
    return activePreset.evaluateSimulated({
      nodesUpCount,
      reqPerSec: sim.reqPerSec,
      error5xxPct: sim.error5xxPct,
      p95Ms: sim.p95Ms,
      heapUtilizationPct: sim.heapUtilizationPct,
      gcPauseAvgMs: avgGcPauseMs,
      dbUtilizationPct: sim.dbActiveCount,
      cacheHitRatePct: sim.cacheHitRatePct,
    });
  }, [activePreset, sim]);

  if (!isOpen) return null;

  const handleSelectPreset = (presetId: string) => {
    const found = PROMQL_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setQueryText(found.query);
    setAiResponse(null);
    setAiError(null);
    onMarkCompleted();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(queryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleExplainWithAI = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: queryText,
          language,
          context: `Req/s=${sim.reqPerSec}, P95=${sim.p95Ms}ms, 5xx=${sim.error5xxPct}%, Heap=${sim.heapUtilizationPct}%, DB Active=${sim.dbActiveCount}/100, Awaiting=${sim.dbAwaitingCount}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Unable to fetch AI explanation.');
      } else {
        setAiResponse(data.explanation);
        onMarkCompleted();
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Network error calling AI endpoint.');
    } finally {
      setAiLoading(false);
    }
  };

  const highlighted = highlightPromQL(queryText);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040812]/80 p-4">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#090F1D] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0D1526]">
          <div className="flex items-center gap-3">
            <Terminal className="h-5 w-5 text-cyan-400 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">PromQL Playground</h2>
              <p className="text-xs text-slate-400">
                Simulated Query Lab · All time-series values are locally simulated from your 3D lab state
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="Close PromQL Playground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 Cols: Editor, Presets & Simulated Chart */}
          <div className="lg:col-span-7 space-y-4">
            {/* Presets */}
            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">Load Keycloak Preset Query</div>
              <div className="flex flex-wrap gap-1.5">
                {PROMQL_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPreset(p.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      selectedPresetId === p.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                        : 'border-slate-800 bg-[#0B1222] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {p.category}: {p.id}
                  </button>
                ))}
              </div>
            </div>

            {/* Code Editor + Highlighted Preview */}
            <div className="rounded-xl border border-slate-800 bg-[#070C18] overflow-hidden">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-[#0D1526]">
                <span className="text-xs font-mono text-slate-300">PromQL Query Editor</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleExplainWithAI}
                    disabled={aiLoading}
                    className="inline-flex items-center gap-1.5 rounded-md bg-violet-500 hover:bg-violet-400 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    {aiLoading ? 'Analyzing...' : 'Explain Query (Flash-Lite)'}
                  </button>
                </div>
              </div>

              <textarea
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                rows={5}
                spellCheck={false}
                className="w-full bg-[#070C18] p-3.5 font-mono text-xs text-slate-100 focus:outline-none resize-y border-b border-slate-800/70"
                aria-label="PromQL Query Input"
              />

              <div className="px-3.5 py-2.5 bg-[#090F1E]">
                <div className="text-[10px] font-medium text-slate-400 mb-1">Syntax Highlighted View</div>
                <pre className="font-mono text-xs leading-relaxed overflow-x-auto">
                  <code>
                    {highlighted.map((t, idx) => (
                      <span key={idx} className={t.cls}>
                        {t.text}
                      </span>
                    ))}
                  </code>
                </pre>
              </div>
            </div>

            {/* AI Response Box if invoked */}
            {(aiResponse || aiError) && (
              <div
                className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                  aiError
                    ? 'border-amber-500/40 bg-amber-950/25 text-amber-200'
                    : 'border-violet-500/35 bg-violet-950/20 text-slate-100'
                }`}
              >
                <div className="font-semibold text-violet-300 mb-1 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Fast AI Analysis (gemini-3.1-flash-lite)
                </div>
                <p className="whitespace-pre-wrap">{aiError ?? aiResponse}</p>
              </div>
            )}

            {/* Simulated Graph Result */}
            <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <Play className="h-3.5 w-3.5 text-emerald-400 fill-current" />
                    Simulated Result: {activePreset.label}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Reflects current 3D simulation state (not connected to a live Prometheus server)
                  </div>
                </div>
                <div className="font-mono text-sm font-bold text-cyan-300 tabular-nums">
                  {simEval.currentValue}
                </div>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={simEval.series}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} width={40} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#334155',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#38BDF8"
                      fill="#38BDF8"
                      fillOpacity={0.22}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Function Guide & Query Breakdown */}
          <div className="lg:col-span-5 space-y-4">
            {/* Function Explorer */}
            <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-200">
                Click a PromQL Function to Learn
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROMQL_FUNCTIONS.map((fn) => (
                  <button
                    key={fn.name}
                    type="button"
                    onClick={() => setSelectedFnName(fn.name)}
                    className={`rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                      selectedFnName === fn.name
                        ? 'border-purple-400 bg-purple-500/20 text-purple-200 font-semibold'
                        : 'border-slate-800 bg-[#070C18] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {fn.name}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-slate-800/80 bg-[#070C18] p-3.5 space-y-2">
                <div className="font-mono text-xs font-semibold text-purple-300">{activeFn.signature}</div>
                <p className="text-xs leading-relaxed text-slate-200">
                  {pickText(activeFn.summary, language)}
                </p>
                <div className="rounded bg-[#0B1222] p-2 font-mono text-[11px] text-cyan-300 overflow-x-auto">
                  {activeFn.exampleQuery}
                </div>
                <div className="text-[11px] font-mono text-emerald-300">
                  Example Result: {activeFn.exampleResult}
                </div>
              </div>
            </div>

            {/* Query Breakdown */}
            <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-4 space-y-2.5">
              <div className="text-xs font-semibold text-slate-200">Step-by-Step Query Breakdown</div>
              <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {(language === 'tanglish' ? activePreset.breakdown.tanglish : activePreset.breakdown.english).map(
                  (line, i) => (
                    <li key={i}>{line}</li>
                  )
                )}
              </ol>
              {activePreset.caveat && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5 text-[11px] text-amber-200">
                  {activePreset.caveat}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
