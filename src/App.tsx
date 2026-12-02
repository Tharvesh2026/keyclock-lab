import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Box,
  HelpCircle,
  Maximize2,
  Minimize2,
  RotateCcw,
  Terminal,
  Wrench,
} from 'lucide-react';
import { BootOverlay } from './components/BootOverlay';
import { BottomControlDock } from './components/BottomControlDock';
import { LeftSidebar } from './components/LeftSidebar';
import { PromQLPlayground } from './components/PromQLPlayground';
import { RightContextPanel } from './components/RightContextPanel';
import { Schematic2DFallback } from './components/Schematic2DFallback';
import { TroubleshootingSimulator } from './components/TroubleshootingSimulator';
import { INFRA_COMPONENTS } from './data/infraComponents';
import { useSimulationStore } from './simulation/useSimulationStore';
import { createLabSceneEngine, HoverInfo } from './three/LabSceneEngine';
import { InfraNodeId, LanguageMode, ModuleId } from './types/lab';

const STORAGE_COMPLETED_KEY = 'kc_lab_completed_modules_v1';
const STORAGE_LAST_MODULE_KEY = 'kc_lab_last_module_v1';

function loadCompletedModules(): ModuleId[] {
  try {
    const raw = localStorage.getItem(STORAGE_COMPLETED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ModuleId[]) : [];
  } catch {
    return [];
  }
}

function loadLastModule(): ModuleId {
  try {
    const raw = localStorage.getItem(STORAGE_LAST_MODULE_KEY);
    return (raw as ModuleId) || 'overview';
  } catch {
    return 'overview';
  }
}

export default function App() {
  const {
    sim,
    simRef,
    toggleNode,
    setClusterFault,
    setTrafficPreset,
    setProcessingDelayMs,
    setErrorMode,
    setUsedHeapGb,
    toggleMemoryLeak,
    createGcObjects,
    releaseGcReferences,
    triggerSimulatedGc,
    setGcAllocationRate,
    setDbConcurrentRequests,
    setDbQueryTimeMs,
    toggleDbSlowMode,
    releaseDbConnections,
    setCacheHitRate,
    setCacheEvictions,
    triggerLoginFlow,
    applyIncidentScenario,
    resetAllSimulations,
  } = useSimulationStore();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ReturnType<typeof createLabSceneEngine> | null>(null);

  const [sceneReady, setSceneReady] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [is2DMode, setIs2DMode] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [activeModuleId, setActiveModuleId] = useState<ModuleId>(() => loadLastModule());
  const [completedModules, setCompletedModules] = useState<ModuleId[]>(() => loadCompletedModules());
  const [selectedNodeId, setSelectedNodeId] = useState<InfraNodeId | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [language, setLanguage] = useState<LanguageMode>('english');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [contextOpen, setContextOpen] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showTroubleshootingModal, setShowTroubleshootingModal] = useState(false);
  const [showPromQLModal, setShowPromQLModal] = useState(false);

  // Initialize Three.js WebGL Engine once on mount
  useEffect(() => {
    if (is2DMode) {
      setSceneReady(true);
      return;
    }
    const container = canvasMountRef.current;
    if (!container) return;

    const engine = createLabSceneEngine(container, simRef, {
      onSelectNode: (id) => {
        setSelectedNodeId(id);
        if (id) setContextOpen(true);
      },
      onHoverNode: (hover) => {
        setHoverInfo(hover);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
      onReady: () => {
        setSceneReady(true);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [is2DMode, simRef]);

  // Persist completed modules & last active module
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(completedModules));
    } catch {
      // Ignore storage quota errors
    }
  }, [completedModules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LAST_MODULE_KEY, activeModuleId);
    } catch {
      // Ignore storage quota errors
    }
  }, [activeModuleId]);

  // Global keyboard shortcut: H to collapse bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyH') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const markModuleCompleted = useCallback((id: ModuleId) => {
    if (id === 'overview') return;
    setCompletedModules((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const handleSelectModule = useCallback(
    (id: ModuleId) => {
      setActiveModuleId(id);
      setSelectedNodeId(null);
      setContextOpen(true);
      engineRef.current?.focusForModule(id);

      // Apply sensible demonstration defaults when entering specific lessons
      if (id === 'lesson-12-troubleshooting') {
        setShowTroubleshootingModal(true);
        applyIncidentScenario('scenario-a');
      } else if (id === 'lesson-13-promql-playground') {
        setShowPromQLModal(true);
      } else if (id === 'lesson-01-architecture') {
        triggerLoginFlow();
      }
    },
    [applyIncidentScenario, triggerLoginFlow]
  );

  const handleSelectNode = useCallback((id: InfraNodeId) => {
    setSelectedNodeId(id);
    setContextOpen(true);
    engineRef.current?.focusNode(id);
  }, []);

  const handleResetCamera = useCallback(() => {
    setSelectedNodeId(null);
    engineRef.current?.resetCamera();
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted inside some sandboxed iframes
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#060B16] text-slate-100 select-none">
      {/* Isolated WebGL Mount Container (never re-rendered by React state!) */}
      {!is2DMode && !contextLost ? (
        <div ref={canvasMountRef} className="fixed inset-0 w-full h-full z-0" />
      ) : (
        <Schematic2DFallback
          sim={sim}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
        />
      )}

      {/* Clean Single-Row Top Bar (3 zones) */}
      <header className="fixed top-0 left-0 right-0 z-30 h-13 flex items-center justify-between gap-6 px-4 sm:px-6 border-b border-slate-800/80 bg-[#070C18]/95">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleSelectModule('overview')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          Keycloak Observability Lab
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
          <button
            type="button"
            onClick={() => handleSelectModule('overview')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeModuleId === 'overview' ? 'text-cyan-300' : ''
            }`}
          >
            3D Sandbox
          </button>
          <button
            type="button"
            onClick={() => {
              setShowTroubleshootingModal(true);
              applyIncidentScenario('scenario-a');
            }}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wrench className="h-3.5 w-3.5 text-violet-400" />
            Incident Lab
          </button>
          <button
            type="button"
            onClick={() => setShowPromQLModal(true)}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            PromQL Lab
          </button>
          <button
            type="button"
            onClick={() => setIs2DMode((v) => !v)}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Box className="h-3.5 w-3.5 text-slate-400" />
            {is2DMode ? 'Switch to 3D' : '2D Schematic'}
          </button>
        </nav>

        {/* Zone 3: Primary Action & Compact Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowHelpModal((v) => !v)}
            className="rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Controls Help"
            title="Navigation Controls"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Toggle Fullscreen"
            title="Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleResetCamera}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
            Reset View
          </button>
        </div>
      </header>

      {/* Hover Tooltip over 3D Objects */}
      {hoverInfo && hasEntered && !is2DMode && (
        <div
          className="fixed z-30 pointer-events-none rounded-lg border border-slate-700 bg-[#090F1D]/95 px-3 py-1.5 shadow-xl"
          style={{
            left: Math.min(window.innerWidth - 210, hoverInfo.x + 14),
            top: Math.max(60, hoverInfo.y - 38),
          }}
        >
          <div className="text-xs font-semibold text-white">
            {INFRA_COMPONENTS[hoverInfo.nodeId].name}
          </div>
          <div className="text-[10px] text-cyan-300">Click to inspect metrics &amp; PromQL</div>
        </div>
      )}

      {/* Left Collapsible Learning Modules Sidebar */}
      {hasEntered && (
        <LeftSidebar
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen((o) => !o)}
          activeModuleId={activeModuleId}
          completedModules={completedModules}
          onSelectModule={handleSelectModule}
        />
      )}

      {/* Right Contextual Inspector / Lesson Guide */}
      {hasEntered && (
        <RightContextPanel
          isOpen={contextOpen}
          onClose={() => setContextOpen(false)}
          onOpen={() => setContextOpen(true)}
          selectedNodeId={selectedNodeId}
          activeModuleId={activeModuleId}
          language={language}
          onLanguageChange={setLanguage}
          sim={sim}
          completedModules={completedModules}
          onCompleteModule={markModuleCompleted}
          onLaunchModule={handleSelectModule}
          onClearNodeSelection={() => setSelectedNodeId(null)}
        />
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      {hasEntered && (
        <BottomControlDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          activeModuleId={activeModuleId}
          sim={sim}
          actions={{
            toggleNode,
            setClusterFault,
            setTrafficPreset,
            setProcessingDelayMs,
            setErrorMode,
            setUsedHeapGb,
            toggleMemoryLeak,
            createGcObjects,
            releaseGcReferences,
            triggerSimulatedGc,
            setGcAllocationRate,
            setDbConcurrentRequests,
            setDbQueryTimeMs,
            toggleDbSlowMode,
            releaseDbConnections,
            setCacheHitRate,
            setCacheEvictions,
            triggerLoginFlow,
            applyIncidentScenario,
            resetAllSimulations,
          }}
          onOpenTroubleshootingModal={() => setShowTroubleshootingModal(true)}
          onOpenPromQLModal={() => setShowPromQLModal(true)}
          onResetCamera={handleResetCamera}
        />
      )}

      {/* Controls Help Popover */}
      {showHelpModal && (
        <div className="fixed right-4 top-16 z-40 w-72 rounded-xl border border-slate-700 bg-[#090F1D] p-4 shadow-2xl space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-white">Lab Navigation Controls</span>
            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <ul className="space-y-1.5 text-slate-300">
            <li><span className="font-mono text-cyan-300">Drag / Touch:</span> Orbit 3D scene</li>
            <li><span className="font-mono text-cyan-300">Scroll / Pinch:</span> Zoom in and out</li>
            <li><span className="font-mono text-cyan-300">W A S D:</span> Pan across lab floor</li>
            <li><span className="font-mono text-cyan-300">Q / E:</span> Rotate camera around target</li>
            <li><span className="font-mono text-cyan-300">Click Node:</span> Focus &amp; inspect metrics</li>
            <li><span className="font-mono text-cyan-300">R / Esc:</span> Reset camera / Deselect</li>
            <li><span className="font-mono text-cyan-300">H:</span> Hide or show bottom dock</li>
          </ul>
        </div>
      )}

      {/* Interactive Incident Simulator Modal */}
      <TroubleshootingSimulator
        isOpen={showTroubleshootingModal}
        onClose={() => setShowTroubleshootingModal(false)}
        language={language}
        sim={sim}
        onApplyScenario={applyIncidentScenario}
        onMarkCompleted={() => markModuleCompleted('lesson-12-troubleshooting')}
      />

      {/* Interactive PromQL Playground Modal */}
      <PromQLPlayground
        isOpen={showPromQLModal}
        onClose={() => setShowPromQLModal(false)}
        language={language}
        sim={sim}
        onMarkCompleted={() => markModuleCompleted('lesson-13-promql-playground')}
      />

      {/* Boot Sequence & Landing Entry Overlay */}
      <BootOverlay
        sceneReady={sceneReady}
        hasEntered={hasEntered}
        onEnterLab={() => {
          setHasEntered(true);
          handleSelectModule('overview');
        }}
        onExploreLessons={() => {
          setHasEntered(true);
          setSidebarOpen(true);
          handleSelectModule('lesson-01-architecture');
        }}
      />
    </div>
  );
}
