import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Play,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { INFRA_COMPONENTS } from '../data/infraComponents';
import { LESSONS } from '../data/lessons';
import { pickText } from '../data/troubleshootingScenarios';
import { InfraNodeId, LanguageMode, ModuleId, SimulationState } from '../types/lab';
import { MetricCard } from './MetricCard';
import { PromQLBlock } from './PromQLBlock';

type ContextTab = 'overview' | 'how' | 'metrics' | 'promql' | 'troubleshooting';

interface RightContextPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  selectedNodeId: InfraNodeId | null;
  activeModuleId: ModuleId;
  language: LanguageMode;
  onLanguageChange: (lang: LanguageMode) => void;
  sim: SimulationState;
  completedModules: ModuleId[];
  onCompleteModule: (id: ModuleId) => void;
  onLaunchModule: (id: ModuleId) => void;
  onClearNodeSelection: () => void;
}

export function RightContextPanel({
  isOpen,
  onClose,
  onOpen,
  selectedNodeId,
  activeModuleId,
  language,
  onLanguageChange,
  sim,
  completedModules,
  onCompleteModule,
  onLaunchModule,
  onClearNodeSelection,
}: RightContextPanelProps) {
  const [tab, setTab] = useState<ContextTab>('overview');
  const [selectedQuizIdx, setSelectedQuizIdx] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const activeLesson = LESSONS.find((l) => l.id === activeModuleId) ?? null;
  const selectedNode = selectedNodeId ? INFRA_COMPONENTS[selectedNodeId] : null;

  useEffect(() => {
    setSelectedQuizIdx(null);
    setQuizSubmitted(false);
    setTab('overview');
  }, [activeModuleId, selectedNodeId]);

  if (!isOpen) {
    return (
      <div className="fixed right-3 top-16 z-20">
        <button
          type="button"
          onClick={onOpen}
          className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B1120]/95 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors shadow-lg cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 text-cyan-400" />
          <span className="whitespace-nowrap">
            {selectedNode ? `Inspect: ${selectedNode.shortLabel}` : activeLesson ? `Lesson ${activeLesson.number} Guide` : 'Lab Inspector'}
          </span>
        </button>
      </div>
    );
  }

  const tabs: { id: ContextTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'how', label: 'How It Works' },
    { id: 'metrics', label: 'Metrics' },
    { id: 'promql', label: 'PromQL' },
    { id: 'troubleshooting', label: 'Troubleshoot' },
  ];

  // Live latency distribution buckets for Lesson 04
  const latencyBuckets = [
    { bucket: '<100ms', count: sim.p95Ms < 350 ? 68 : 18 },
    { bucket: '250ms', count: sim.p95Ms < 500 ? 22 : 24 },
    { bucket: '500ms', count: sim.p95Ms < 1000 ? 7 : 31 },
    { bucket: '1s+', count: sim.p95Ms >= 1000 ? 21 : 3 },
    { bucket: '2.5s+', count: sim.p95Ms >= 2200 ? 12 : 0 },
  ];

  // Live node health summary if a node is inspected
  const getNodeLiveStatus = (nodeId: InfraNodeId): { label: string; tone: 'healthy' | 'warning' | 'critical' } => {
    if (nodeId === 'keycloak-1' || nodeId === 'keycloak-2' || nodeId === 'keycloak-3') {
      return sim.nodesUp[nodeId]
        ? { label: 'up = 1 · Healthy', tone: 'healthy' }
        : { label: 'up = 0 · Unreachable', tone: 'critical' };
    }
    if (nodeId === 'jvm-memory') {
      if (sim.heapUtilizationPct >= 88) return { label: `Heap ${sim.heapUtilizationPct}% · Critical`, tone: 'critical' };
      if (sim.heapUtilizationPct >= 75) return { label: `Heap ${sim.heapUtilizationPct}% · Warning`, tone: 'warning' };
      return { label: `Heap ${sim.heapUtilizationPct}% · Healthy`, tone: 'healthy' };
    }
    if (nodeId === 'gc-engine') {
      if (sim.gcOverheadPct > 10) return { label: `GC Overhead ${sim.gcOverheadPct}% · Warning`, tone: 'warning' };
      return { label: `GC Overhead ${sim.gcOverheadPct}% · Healthy`, tone: 'healthy' };
    }
    if (nodeId === 'db-pool' || nodeId === 'postgres-db') {
      if (sim.dbAvailableCount === 0) return { label: `Pool Exhausted (${sim.dbAwaitingCount} waiting)`, tone: 'critical' };
      if (sim.dbActiveCount >= 80) return { label: `Active ${sim.dbActiveCount}/100 · High`, tone: 'warning' };
      return { label: `Active ${sim.dbActiveCount}/100 · Healthy`, tone: 'healthy' };
    }
    if (nodeId === 'http-gateway') {
      if (sim.error5xxPct > 2) return { label: `5xx ${sim.error5xxPct}% · Critical`, tone: 'critical' };
      if (sim.p95Ms > 1000) return { label: `P95 ${sim.p95Ms}ms · Slow`, tone: 'warning' };
      return { label: `${sim.reqPerSec} req/s · Healthy`, tone: 'healthy' };
    }
    if (nodeId === 'cluster-network') {
      const upCount = Object.values(sim.nodesUp).filter(Boolean).length;
      return upCount === 3
        ? { label: 'Cluster Size 3/3 · Healthy', tone: 'healthy' }
        : { label: `Cluster Size ${upCount}/3 · Degraded`, tone: 'critical' };
    }
    if (nodeId === 'distributed-cache') {
      return sim.cacheHitRatePct < 70
        ? { label: `Hit ${sim.cacheHitRatePct}% · Degraded`, tone: 'warning' }
        : { label: `Hit ${sim.cacheHitRatePct}% · Healthy`, tone: 'healthy' };
    }
    return { label: 'Active · Scraping', tone: 'healthy' };
  };

  return (
    <aside className="fixed right-3 top-16 bottom-24 z-20 w-[370px] xl:w-[410px] max-w-[calc(100vw-24px)] flex flex-col rounded-xl border border-slate-800/90 bg-[#090F1D]/95 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/90 bg-[#0D1526] space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-cyan-400">
              {selectedNode ? '3D Component Inspector' : activeLesson ? `Lesson ${activeLesson.number} · ${activeLesson.difficulty}` : 'Observability Overview'}
            </div>
            <h2 className="font-display text-base font-bold text-slate-100 truncate mt-0.5">
              {selectedNode ? selectedNode.name : activeLesson ? activeLesson.title : 'Keycloak Infrastructure Lab'}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {selectedNode && activeLesson && (
              <button
                type="button"
                onClick={onClearNodeSelection}
                className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
              >
                Back to Lesson
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
              aria-label="Close context panel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Language Toggle & Live Status */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-[#070C18] p-0.5">
            <button
              type="button"
              onClick={() => onLanguageChange('english')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                language === 'english' ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Simple English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('tanglish')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                language === 'tanglish' ? 'bg-violet-500/20 text-violet-200' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tanglish (KT)
            </button>
          </div>

          {selectedNode && (() => {
            const st = getNodeLiveStatus(selectedNode.id);
            const cls =
              st.tone === 'critical'
                ? 'text-rose-300'
                : st.tone === 'warning'
                  ? 'text-amber-300'
                  : 'text-emerald-300';
            return <span className={`text-[11px] font-mono tabular-nums font-medium ${cls}`}>{st.label}</span>;
          })()}
        </div>

        {/* 5 Context Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pt-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-slate-800 text-cyan-300 border border-cyan-500/35'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* NODE INSPECTOR MODE */}
        {selectedNode ? (
          <>
            {tab === 'overview' && (
              <div className="space-y-4">
                <div className="text-xs text-slate-400 font-medium">{selectedNode.role}</div>
                <p className="text-sm leading-relaxed text-slate-200">
                  {pickText(selectedNode.overview, language)}
                </p>

                <div className="grid grid-cols-1 gap-2.5 text-xs">
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-950/20 p-3">
                    <div className="font-semibold text-emerald-300 mb-1">Healthy State</div>
                    <div className="text-slate-200 font-mono text-[11px]">{selectedNode.healthyState}</div>
                  </div>
                  <div className="rounded-lg border border-rose-500/25 bg-rose-950/20 p-3">
                    <div className="font-semibold text-rose-300 mb-1">Unhealthy State</div>
                    <div className="text-slate-200 font-mono text-[11px]">{selectedNode.unhealthyState}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLaunchModule(selectedNode.relatedModuleId)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs py-2.5 px-4 transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Launch Interactive Simulation
                </button>
              </div>
            )}

            {tab === 'how' && (
              <div className="space-y-4 text-sm leading-relaxed text-slate-200">
                <p>{pickText(selectedNode.howItWorks, language)}</p>
                <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3.5 text-xs text-slate-300 space-y-1.5">
                  <div className="font-semibold text-slate-100">Connected Lesson</div>
                  <p>Explore live parameter controls and failure simulations for this node in its dedicated interactive module.</p>
                  <button
                    type="button"
                    onClick={() => onLaunchModule(selectedNode.relatedModuleId)}
                    className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-medium pt-1 cursor-pointer"
                  >
                    Open Interactive Module <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {tab === 'metrics' && (
              <div className="space-y-3">
                {selectedNode.metrics.map((m, i) => (
                  <MetricCard key={i} metric={m} language={language} />
                ))}
              </div>
            )}

            {tab === 'promql' && <PromQLBlock example={selectedNode.promql} language={language} />}

            {tab === 'troubleshooting' && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">Field Investigation Checklist</h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  {(language === 'tanglish' ? selectedNode.troubleshooting.tanglish : selectedNode.troubleshooting.english).map(
                    (tip, idx) => (
                      <li key={idx} className="rounded-lg border border-slate-800 bg-[#0B1222] p-3 leading-relaxed">
                        {tip}
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}
          </>
        ) : activeLesson ? (
          /* ACTIVE LESSON MODE */
          <>
            {activeLesson.accuracyWarning && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/25 p-3 text-xs text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
                <span>{pickText(activeLesson.accuracyWarning, language)}</span>
              </div>
            )}

            {tab === 'overview' && (
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] font-semibold text-cyan-400 mb-1">Learning Objective</div>
                  <p className="text-sm leading-relaxed text-slate-200">
                    {pickText(activeLesson.objective, language)}
                  </p>
                </div>

                {/* Live Contextual Mini Chart depending on lesson */}
                {(activeModuleId === 'lesson-03-http-volume' || activeModuleId === 'lesson-05-http-5xx') && (
                  <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                      <span>{activeModuleId === 'lesson-05-http-5xx' ? 'Simulated 5xx Error %' : 'Simulated Request Rate (req/s)'}</span>
                      <span className="font-mono text-cyan-300 tabular-nums">
                        {activeModuleId === 'lesson-05-http-5xx' ? `${sim.error5xxPct.toFixed(1)}%` : `${sim.reqPerSec} req/s`}
                      </span>
                    </div>
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={sim.history}>
                          <XAxis dataKey="time" hide />
                          <YAxis hide />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0F172A',
                              borderColor: '#334155',
                              fontSize: '11px',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey={activeModuleId === 'lesson-05-http-5xx' ? 'errRate' : 'reqRate'}
                            stroke={activeModuleId === 'lesson-05-http-5xx' ? '#EF4444' : '#38BDF8'}
                            fill={activeModuleId === 'lesson-05-http-5xx' ? '#EF4444' : '#38BDF8'}
                            fillOpacity={0.2}
                            isAnimationActive={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activeModuleId === 'lesson-04-http-latency' && (
                  <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3 space-y-2.5">
                    <div className="grid grid-cols-4 gap-1.5 text-center font-mono tabular-nums">
                      {[
                        { k: 'P50', v: `${sim.p50Ms}ms`, c: 'text-emerald-300' },
                        { k: 'P90', v: `${sim.p90Ms}ms`, c: 'text-cyan-300' },
                        { k: 'P95', v: `${sim.p95Ms}ms`, c: sim.p95Ms > 1000 ? 'text-rose-400' : 'text-amber-300' },
                        { k: 'P99', v: `${sim.p99Ms}ms`, c: 'text-violet-300' },
                      ].map((item) => (
                        <div key={item.k} className="rounded-lg border border-slate-800 bg-[#070C18] py-1.5">
                          <div className="text-[10px] text-slate-400">{item.k}</div>
                          <div className={`text-xs font-semibold ${item.c}`}>{item.v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="h-28 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={latencyBuckets}>
                          <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                          <YAxis hide />
                          <Bar dataKey="count" fill="#8B5CF6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activeModuleId === 'lesson-06-jvm-memory' && (
                  <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="text-slate-300">Heap Utilization</span>
                      <span className={sim.heapUtilizationPct >= 85 ? 'text-rose-400 font-bold' : 'text-cyan-300 font-bold'}>
                        {sim.usedHeapGb.toFixed(2)} GB / {sim.maxHeapGb.toFixed(1)} GB ({sim.heapUtilizationPct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          sim.heapUtilizationPct >= 88
                            ? 'bg-rose-500'
                            : sim.heapUtilizationPct >= 75
                              ? 'bg-amber-400'
                              : 'bg-blue-500'
                        }`}
                        style={{ width: `${sim.heapUtilizationPct}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-400 pt-1">
                      Per-pod watch example: Pod 1 (40%) · Pod 2 (45%) · Pod 3 ({Math.min(98, Math.round(sim.heapUtilizationPct + 25))}%)
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3.5 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-100">Practical Scenario</div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {pickText(activeLesson.practicalScenario, language)}
                  </p>
                </div>

                {/* Knowledge Check Quiz */}
                <div className="rounded-xl border border-violet-500/30 bg-[#0E1529] p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-violet-300">Knowledge Check</span>
                    {completedModules.includes(activeLesson.id) && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <Award className="h-3.5 w-3.5" /> Completed
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-medium text-slate-100 leading-relaxed">
                    {pickText(activeLesson.quiz.question, language)}
                  </p>
                  <div className="space-y-1.5">
                    {activeLesson.quiz.options.map((opt, idx) => {
                      const isChosen = selectedQuizIdx === idx;
                      const isCorrect = idx === activeLesson.quiz.correctIndex;
                      let btnStyle = 'border-slate-800 bg-[#080E1B] text-slate-300 hover:border-slate-600';
                      if (quizSubmitted) {
                        if (isCorrect) btnStyle = 'border-emerald-500/60 bg-emerald-950/35 text-emerald-200';
                        else if (isChosen) btnStyle = 'border-rose-500/60 bg-rose-950/35 text-rose-200';
                      } else if (isChosen) {
                        btnStyle = 'border-cyan-500/70 bg-cyan-950/30 text-cyan-100';
                      }
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedQuizIdx(idx);
                            setQuizSubmitted(true);
                            if (idx === activeLesson.quiz.correctIndex) {
                              onCompleteModule(activeLesson.id);
                            }
                          }}
                          className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="text-xs leading-relaxed text-slate-200 pt-1 border-t border-slate-800">
                      <span
                        className={`font-semibold ${
                          selectedQuizIdx === activeLesson.quiz.correctIndex ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {selectedQuizIdx === activeLesson.quiz.correctIndex ? 'Correct! ' : 'Review: '}
                      </span>
                      {pickText(activeLesson.quiz.explanation, language)}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'how' && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">Step-by-Step Mechanism</h3>
                <ol className="space-y-2.5">
                  {(language === 'tanglish' ? activeLesson.steps.tanglish : activeLesson.steps.english).map((st, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-lg border border-slate-800 bg-[#0B1222] p-3 text-xs leading-relaxed text-slate-200"
                    >
                      <span className="font-mono text-[11px] font-bold text-cyan-400 shrink-0 mt-0.5">
                        0{idx + 1}
                      </span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {tab === 'metrics' && (
              <div className="space-y-3">
                {activeLesson.metrics.map((m, i) => (
                  <MetricCard key={i} metric={m} language={language} />
                ))}
              </div>
            )}

            {tab === 'promql' && (
              <div className="space-y-3">
                {activeLesson.promql.map((pq, i) => (
                  <PromQLBlock key={i} example={pq} language={language} />
                ))}
              </div>
            )}

            {tab === 'troubleshooting' && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-slate-200">Production Troubleshooting Guide</h3>
                <ul className="space-y-2 text-xs text-slate-200">
                  {(language === 'tanglish'
                    ? activeLesson.troubleshootingGuide.tanglish
                    : activeLesson.troubleshootingGuide.english
                  ).map((tip, idx) => (
                    <li key={idx} className="rounded-lg border border-slate-800 bg-[#0B1222] p-3 leading-relaxed">
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          /* OVERVIEW SANDBOX DEFAULT PANEL */
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-200">
              {language === 'tanglish'
                ? '3D lab-la irukkura endha server, database, cache, illa Prometheus/Grafana object-aiyum click panni adhoda metrics, PromQL matrum simulation explore pannunga.'
                : 'Click any of the 12 interactive 3D infrastructure components in the laboratory to inspect its purpose, live simulated metrics, PromQL queries, and troubleshooting steps.'}
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">Pods Up</div>
                <div className="text-sm font-semibold text-emerald-400">
                  {Object.values(sim.nodesUp).filter(Boolean).length} / 3
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">HTTP Volume</div>
                <div className="text-sm font-semibold text-cyan-300">{sim.reqPerSec} req/s</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">P95 Latency</div>
                <div className={`text-sm font-semibold ${sim.p95Ms > 1000 ? 'text-rose-400' : 'text-slate-100'}`}>
                  {sim.p95Ms} ms
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">JVM Heap</div>
                <div className={`text-sm font-semibold ${sim.heapUtilizationPct > 85 ? 'text-amber-300' : 'text-blue-300'}`}>
                  {sim.heapUtilizationPct}%
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">DB Pool Active</div>
                <div className={`text-sm font-semibold ${sim.dbAvailableCount === 0 ? 'text-rose-400' : 'text-cyan-300'}`}>
                  {sim.dbActiveCount} / {sim.dbMaxPool}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#0B1222] p-2.5">
                <div className="text-[10px] text-slate-400">Cache Hit Rate</div>
                <div className="text-sm font-semibold text-emerald-300">{sim.cacheHitRatePct}%</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-3.5 space-y-2 text-xs text-slate-300">
              <div className="font-semibold text-slate-100 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                Recommended Grafana Layout (5 Sections)
              </div>
              <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400">
                <li>Availability & Traffic (up, req rate, 5xx)</li>
                <li>Performance (P50, P95, P99 latency)</li>
                <li>JVM & GC (Heap %, GC pause, GC overhead)</li>
                <li>Database (Active, Available, Awaiting)</li>
                <li>Cluster & Cache (Cluster size, Hit/Miss)</li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
