import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { LanguageMode, MetricSpec } from '../types/lab';
import { pickText } from '../data/troubleshootingScenarios';

interface MetricCardProps {
  metric: MetricSpec;
  language: LanguageMode;
}

export function MetricCard({ metric, language }: MetricCardProps) {
  const steps = language === 'tanglish' ? metric.troubleshootingSteps.tanglish : metric.troubleshootingSteps.english;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0B1222] p-4 space-y-3">
      <div className="space-y-1">
        <div className="font-mono text-xs font-semibold text-cyan-300 break-all">
          {metric.metricName}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
          <span className="font-medium text-slate-300">{metric.metricType}</span>
          <span aria-hidden="true">·</span>
          <span>{metric.sourceCategory}</span>
        </div>
      </div>

      <div className="space-y-2 text-xs leading-relaxed text-slate-300">
        <div>
          <span className="font-semibold text-slate-100">What it measures: </span>
          {pickText(metric.whatItMeasures, language)}
        </div>
        <div>
          <span className="font-semibold text-slate-100">Why we monitor it: </span>
          {pickText(metric.whyMonitor, language)}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 pt-1 text-[11px] font-mono tabular-nums">
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-950/25 px-2.5 py-2 text-emerald-200">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400 mt-0.5" />
          <div>
            <span className="font-semibold text-emerald-300">Normal: </span>
            {metric.normalExample}
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-950/25 px-2.5 py-2 text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <span className="font-semibold text-amber-300">Warning: </span>
            {metric.warningExample}
          </div>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-950/25 px-2.5 py-2 text-rose-200">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-400 mt-0.5" />
          <div>
            <span className="font-semibold text-rose-300">Critical: </span>
            {metric.criticalExample}
          </div>
        </div>
      </div>

      {metric.configNote && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-950/20 px-3 py-2 text-[11px] text-amber-200">
          <span className="font-semibold">Config Note: </span>
          {metric.configNote}
        </div>
      )}

      <div className="pt-1 border-t border-slate-800/80">
        <div className="text-[11px] font-semibold text-slate-200 mb-1.5">Troubleshooting Steps</div>
        <ol className="space-y-1 text-xs text-slate-300 list-decimal list-inside">
          {steps.map((step, i) => (
            <li key={i} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
