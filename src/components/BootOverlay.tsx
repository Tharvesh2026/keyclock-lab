import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';

interface BootOverlayProps {
  sceneReady: boolean;
  hasEntered: boolean;
  onEnterLab: () => void;
  onExploreLessons: () => void;
}

const BOOT_STEPS = [
  'Initializing Keycloak cluster topology (3 pods)',
  'Connecting Prometheus /metrics scrapers',
  'Calibrating JVM Heap, GC engine, and 100-slot Agroal pool',
  'Lab telemetry ready',
];

export function BootOverlay({
  sceneReady,
  hasEntered,
  onEnterLab,
  onExploreLessons,
}: BootOverlayProps) {
  const [bootStep, setBootStep] = useState(0);
  const [bootFinished, setBootFinished] = useState(false);

  useEffect(() => {
    const timers: number[] = [];
    BOOT_STEPS.forEach((_, idx) => {
      const id = window.setTimeout(() => {
        setBootStep(idx + 1);
      }, (idx + 1) * 260);
      timers.push(id);
    });
    const doneId = window.setTimeout(() => {
      setBootFinished(true);
    }, 1250);
    timers.push(doneId);

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, []);

  if (hasEntered) return null;

  const showLanding = bootFinished && sceneReady;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A14]/78 px-6">
      {!showLanding ? (
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#090F1D] p-7 shadow-2xl space-y-5">
          <div className="space-y-1">
            <div className="text-xs font-mono text-cyan-400">Infrastructure Boot Sequence</div>
            <h1 className="font-display text-xl font-bold text-white">
              Keycloak Observability Lab
            </h1>
          </div>

          <div className="space-y-2">
            {BOOT_STEPS.map((line, i) => {
              const active = bootStep > i;
              return (
                <div
                  key={i}
                  className={`flex items-center justify-between text-xs font-mono transition-opacity duration-200 ${
                    active ? 'opacity-100 text-slate-200' : 'opacity-30 text-slate-500'
                  }`}
                >
                  <span>{line}</span>
                  <span className={active ? 'text-emerald-400' : 'text-slate-600'}>
                    {active ? 'OK' : '...'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
              style={{ width: `${Math.min(100, (bootStep / BOOT_STEPS.length) * 100)}%` }}
            />
          </div>
        </div>
      ) : (
        <div className="w-full max-w-2xl rounded-2xl border border-slate-700/80 bg-[#090F1D]/95 p-8 sm:p-10 shadow-2xl space-y-6 text-center">
          <div className="space-y-3">
            <p className="text-xs font-mono tracking-wider text-cyan-400">
              KEYCLOAK OBSERVABILITY LAB
            </p>
            <h1
              className="font-display text-3xl sm:text-4xl font-extrabold text-white leading-tight mx-auto max-w-xl"
              style={{ textWrap: 'balance' }}
            >
              Understand what&apos;s happening inside your infrastructure.
            </h1>
            <p className="text-sm sm:text-base text-slate-300 font-medium">
              Explore. Simulate. Diagnose. Master.
            </p>
          </div>

          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
            Inspect a live 3D Keycloak cluster, trigger simulated JVM memory leaks, GC pauses,
            100-slot database pool exhaustion, and HTTP 5xx spikes while learning Prometheus and Grafana.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onEnterLab}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm px-6 py-3 transition-colors cursor-pointer"
            >
              ENTER THE LAB
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onExploreLessons}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-700/80 text-slate-100 font-semibold text-sm px-5 py-3 transition-colors cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-violet-400" />
              EXPLORE LESSONS
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
            <span>Drag to Orbit</span>
            <span aria-hidden="true">·</span>
            <span>Scroll to Zoom</span>
            <span aria-hidden="true">·</span>
            <span>WASD + Q/E to Navigate</span>
            <span aria-hidden="true">·</span>
            <span>Click Any 3D Object to Inspect</span>
          </div>
        </div>
      )}
    </div>
  );
}
