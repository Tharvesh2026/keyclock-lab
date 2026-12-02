import {
  Activity,
  AlertOctagon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Gauge,
  HardDrive,
  Layers,
  Network,
  Server,
  ShieldCheck,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { ModuleId } from '../types/lab';

interface LeftSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  activeModuleId: ModuleId;
  completedModules: ModuleId[];
  onSelectModule: (id: ModuleId) => void;
}

const MODULE_ICONS: Record<ModuleId, typeof Activity> = {
  overview: Layers,
  'lesson-01-architecture': Network,
  'lesson-02-availability': ShieldCheck,
  'lesson-03-http-volume': Activity,
  'lesson-04-http-latency': Gauge,
  'lesson-05-http-5xx': AlertOctagon,
  'lesson-06-jvm-memory': HardDrive,
  'lesson-07-gc-pause': Trash2,
  'lesson-08-gc-overhead': Cpu,
  'lesson-09-db-pool': Database,
  'lesson-10-cluster-health': Server,
  'lesson-11-cache-performance': Zap,
  'lesson-12-troubleshooting': Activity,
  'lesson-13-promql-playground': Terminal,
};

export function LeftSidebar({
  isOpen,
  onToggle,
  activeModuleId,
  completedModules,
  onSelectModule,
}: LeftSidebarProps) {
  const completedCount = completedModules.length;
  const progressPct = Math.round((completedCount / LESSONS.length) * 100);

  if (!isOpen) {
    return (
      <div className="fixed left-3 top-16 z-20">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B1120]/95 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition-colors shadow-lg cursor-pointer"
          aria-label="Expand Learning Modules Sidebar"
        >
          <ChevronRight className="h-4 w-4 text-cyan-400" />
          <span className="whitespace-nowrap">Modules ({completedCount}/13)</span>
        </button>
      </div>
    );
  }

  return (
    <aside className="fixed left-3 top-16 bottom-24 z-20 w-72 flex flex-col rounded-xl border border-slate-800/90 bg-[#090F1D]/95 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-800/90 bg-[#0D1526]">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-100">Learning Modules</h2>
          <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
            {completedCount} / {LESSONS.length} Modules Completed
          </p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors cursor-pointer"
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="px-4 py-2 border-b border-slate-800/80 bg-[#0B1222]">
        <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {/* Sandbox overview button */}
        <button
          type="button"
          onClick={() => onSelectModule('overview')}
          className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
            activeModuleId === 'overview'
              ? 'bg-cyan-500/15 text-cyan-100 border border-cyan-500/40'
              : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
          }`}
        >
          <Layers className="h-4 w-4 shrink-0 text-cyan-400" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold truncate">3D Infrastructure Sandbox</div>
            <div className="text-[11px] text-slate-400 truncate">Explore all 12 live nodes</div>
          </div>
        </button>

        <div className="my-1.5 border-t border-slate-800/70" />

        {LESSONS.map((lesson) => {
          const Icon = MODULE_ICONS[lesson.id];
          const isActive = activeModuleId === lesson.id;
          const isDone = completedModules.includes(lesson.id);

          return (
            <button
              key={lesson.id}
              type="button"
              onClick={() => onSelectModule(lesson.id)}
              className={`w-full flex items-start gap-2.5 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-violet-500/15 text-white border border-violet-500/40'
                  : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 mt-0.5 ${
                  isActive ? 'text-cyan-300' : isDone ? 'text-emerald-400' : 'text-slate-400'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-semibold truncate">
                    {lesson.number}. {lesson.shortTitle}
                  </span>
                  {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                  <span>{lesson.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isDone ? 'Completed' : isActive ? 'In Progress' : 'Ready'}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
