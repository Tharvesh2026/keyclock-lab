import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert, Wrench, X } from 'lucide-react';
import { TROUBLESHOOTING_SCENARIOS, pickText } from '../data/troubleshootingScenarios';
import { LanguageMode, SimulationState } from '../types/lab';
import { PromQLBlock } from './PromQLBlock';

interface TroubleshootingSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageMode;
  sim: SimulationState;
  onApplyScenario: (id: 'none' | 'scenario-a' | 'scenario-b' | 'scenario-c') => void;
  onMarkCompleted: () => void;
}

export function TroubleshootingSimulator({
  isOpen,
  onClose,
  language,
  onApplyScenario,
  onMarkCompleted,
}: TroubleshootingSimulatorProps) {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const scenario = TROUBLESHOOTING_SCENARIOS[scenarioIdx];
  const chosenOptionId = answers[scenario.id];
  const isAnswered = Boolean(chosenOptionId);
  const isCorrect = chosenOptionId === scenario.correctOptionId;

  const selectScenario = (idx: number) => {
    setScenarioIdx(idx);
    onApplyScenario(TROUBLESHOOTING_SCENARIOS[idx].id);
  };

  const handleChooseOption = (optionId: string) => {
    const nextAnswers = { ...answers, [scenario.id]: optionId };
    setAnswers(nextAnswers);
    if (
      TROUBLESHOOTING_SCENARIOS.every(
        (sc) => nextAnswers[sc.id] === sc.correctOptionId
      )
    ) {
      onMarkCompleted();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040812]/80 p-4">
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl border border-slate-700/80 bg-[#090F1D] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0D1526]">
          <div className="flex items-center gap-3">
            <Wrench className="h-5 w-5 text-violet-400 shrink-0" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Become the Production Monitoring Engineer
              </h2>
              <p className="text-xs text-slate-400">
                Simulated Incident Lab · Correlate Grafana telemetry with the 3D infrastructure
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            aria-label="Close Incident Simulator"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scenario Tabs */}
        <div className="flex flex-wrap items-center gap-2 px-6 py-3 border-b border-slate-800 bg-[#0B1222]">
          {TROUBLESHOOTING_SCENARIOS.map((sc, idx) => {
            const solved = answers[sc.id] === sc.correctOptionId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => selectScenario(idx)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  idx === scenarioIdx
                    ? 'border-violet-400 bg-violet-500/20 text-white'
                    : 'border-slate-800 bg-[#070C18] text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>{sc.badge}: {sc.title}</span>
                {solved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Symptom Banner */}
          <div className="rounded-xl border border-slate-800 bg-[#0B1222] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-300">Reported Production Symptom</span>
              <button
                type="button"
                onClick={() => onApplyScenario(scenario.id)}
                className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 underline cursor-pointer"
              >
                Inject Fault into 3D Scene
              </button>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{pickText(scenario.symptom, language)}</p>
          </div>

          {/* Metrics Snapshot */}
          <div>
            <div className="text-xs font-semibold text-slate-300 mb-2">
              Observed Simulated Grafana Snapshot
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {scenario.metricsSnapshot.map((m, i) => {
                const style =
                  m.status === 'critical'
                    ? 'border-rose-500/35 bg-rose-950/25 text-rose-200'
                    : m.status === 'warning'
                      ? 'border-amber-500/35 bg-amber-950/25 text-amber-200'
                      : 'border-emerald-500/25 bg-emerald-950/20 text-emerald-200';
                return (
                  <div key={i} className={`rounded-lg border p-3 ${style}`}>
                    <div className="text-[11px] opacity-80">{m.label}</div>
                    <div className="font-mono text-sm font-bold tabular-nums mt-0.5 flex items-center gap-1.5">
                      {m.status === 'critical' && <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />}
                      {m.status === 'warning' && <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />}
                      {m.status === 'healthy' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                      <span>{m.value}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Diagnostic Question */}
          <div className="space-y-3">
            <div className="text-sm font-semibold text-white">
              {pickText(scenario.question, language)}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {scenario.options.map((opt) => {
                const chosen = chosenOptionId === opt.id;
                const right = opt.id === scenario.correctOptionId;
                let cls = 'border-slate-800 bg-[#0B1222] text-slate-200 hover:border-slate-600';
                if (isAnswered) {
                  if (right) cls = 'border-emerald-500/60 bg-emerald-950/35 text-emerald-100';
                  else if (chosen) cls = 'border-rose-500/60 bg-rose-950/35 text-rose-100';
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChooseOption(opt.id)}
                    className={`rounded-xl border px-4 py-3 text-left text-xs font-medium transition-colors cursor-pointer ${cls}`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Diagnosis Debrief */}
          {isAnswered && (
            <div className="rounded-xl border border-slate-700/80 bg-[#0D1526] p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold">
                {isCorrect ? (
                  <span className="text-emerald-400">Root Cause Confirmed</span>
                ) : (
                  <span className="text-amber-300">Not Quite — Here Is the Engineering Diagnosis</span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-slate-200">
                {pickText(scenario.whyCorrect, language)}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-semibold text-cyan-300 mb-1.5">Supporting Metrics</div>
                  <ul className="space-y-1 text-xs font-mono text-slate-300">
                    {scenario.supportingMetrics.map((sm, i) => (
                      <li key={i}>· {sm}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <div className="text-xs font-semibold text-violet-300 mb-1.5">What to Investigate Next</div>
                  <ol className="list-decimal list-inside space-y-1 text-xs text-slate-300">
                    {(language === 'tanglish' ? scenario.investigateNext.tanglish : scenario.investigateNext.english).map(
                      (step, i) => (
                        <li key={i}>{step}</li>
                      )
                    )}
                  </ol>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                {scenario.helpfulPromql.map((pq, i) => (
                  <PromQLBlock
                    key={i}
                    language={language}
                    example={{
                      title: pq.label,
                      query: pq.query,
                      explanation: {
                        english: 'Run this query in Grafana / Prometheus to isolate the bottleneck.',
                        tanglish: 'Indha query-ai Grafana/Prometheus-la run panni bottleneck confirm pannunga.',
                      },
                      sampleOutput: 'Simulated Diagnostic Series',
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
