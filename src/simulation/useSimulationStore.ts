import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ClusterFaultMode,
  ErrorSimulationMode,
  SimulationState,
  TelemetryPoint,
  TrafficPreset,
} from '../types/lab';

function formatClockTime(date: Date): string {
  return date.toTimeString().slice(0, 8);
}

function buildInitialHistory(): TelemetryPoint[] {
  const now = Date.now();
  const points: TelemetryPoint[] = [];
  for (let i = 15; i >= 0; i--) {
    const t = new Date(now - i * 2000);
    const jitter = Math.sin(i * 0.7) * 18;
    points.push({
      time: formatClockTime(t),
      reqRate: Math.round(450 + jitter),
      errRate: 0.1,
      p50Ms: 88,
      p95Ms: 215,
      p99Ms: 360,
      heapPct: 52,
      gcOverheadPct: 2.1,
      dbActive: 24,
      dbAwaiting: 0,
      cacheHitPct: 90,
    });
  }
  return points;
}

export function createInitialSimulationState(): SimulationState {
  return {
    nodesUp: {
      'keycloak-1': true,
      'keycloak-2': true,
      'keycloak-3': true,
    },
    clusterFault: 'healthy',
    trafficPreset: 'normal',
    reqPerSec: 450,
    processingDelayMs: 60,
    errorMode: 'none',
    error5xxPct: 0.1,
    p50Ms: 88,
    p90Ms: 175,
    p95Ms: 215,
    p99Ms: 360,
    totalHttpRequests: 148200,
    loginFlowTriggerId: 0,
    loginFlowStage: 0,
    maxHeapGb: 4.0,
    usedHeapGb: 2.08,
    heapUtilizationPct: 52,
    nonHeapGb: 0.48,
    memoryLeakEnabled: false,
    gcAllocationRateMbPerSec: 35,
    gcObjectsActive: 18,
    gcObjectsUnused: 6,
    gcCount: 42,
    gcPauseSumSec: 1.84,
    lastGcPauseMs: 38,
    gcOverheadPct: 2.1,
    gcTriggerId: 0,
    dbMaxPool: 100,
    dbActiveCount: 24,
    dbAvailableCount: 76,
    dbAwaitingCount: 0,
    dbConcurrentRequests: 24,
    dbQueryTimeMs: 14,
    dbSlowMode: false,
    cacheHitRatePct: 90,
    cacheMissRatePct: 10,
    cacheEvictionsPerMin: 12,
    dbQueriesPerSec: 45,
    activeScenarioId: 'none',
    history: buildInitialHistory(),
  };
}

function recomputeDerivedMetrics(s: SimulationState): SimulationState {
  const upCount =
    (s.nodesUp['keycloak-1'] ? 1 : 0) +
    (s.nodesUp['keycloak-2'] ? 1 : 0) +
    (s.nodesUp['keycloak-3'] ? 1 : 0);

  const trafficMap: Record<TrafficPreset, number> = {
    low: 120,
    normal: 450,
    high: 920,
    spike: 1650,
    drop: 20,
  };
  const baseReq = trafficMap[s.trafficPreset];
  const reqPerSec = upCount === 0 ? 0 : baseReq;

  // Error rate
  let error5xxPct = 0.1;
  if (s.errorMode === 'internal-error') error5xxPct = 5.0;
  else if (s.errorMode === 'service-unavailable') error5xxPct = 14.5;
  else if (s.errorMode === 'db-unavailable') error5xxPct = 42.0;
  if (s.dbAwaitingCount >= 25 && error5xxPct < 4.5) {
    error5xxPct = 4.5;
  }
  if (upCount === 0) error5xxPct = 100;

  // DB Pool math
  const effectiveLoad = Math.round(
    s.dbConcurrentRequests * (s.dbSlowMode ? 2.4 : 1) * (s.dbQueryTimeMs / 15) * 0.45 +
      s.dbConcurrentRequests * 0.55
  );
  const dbActiveCount = Math.min(s.dbMaxPool, Math.max(0, effectiveLoad));
  const dbAvailableCount = Math.max(0, s.dbMaxPool - dbActiveCount);
  const dbAwaitingCount = effectiveLoad > s.dbMaxPool ? effectiveLoad - s.dbMaxPool : 0;

  // Heap & GC math
  const heapUtilizationPct = Number(
    Math.min(99, Math.max(8, (s.usedHeapGb / s.maxHeapGb) * 100)).toFixed(1)
  );
  const gcPressureFactor =
    (heapUtilizationPct > 78 ? (heapUtilizationPct - 75) * 0.45 : 0) +
    (s.gcAllocationRateMbPerSec / 120) * 5.2;
  const gcOverheadPct =
    s.activeScenarioId === 'scenario-a'
      ? 15.0
      : Number(Math.min(35, Math.max(1.2, 1.4 + gcPressureFactor)).toFixed(1));

  // Latency math (P50, P90, P95, P99)
  const dbPenaltyMs = dbAwaitingCount * 42 + (s.dbSlowMode ? 260 : 0);
  const gcPenaltyMs = gcOverheadPct > 10 ? (gcOverheadPct - 8) * 180 : gcOverheadPct * 12;
  const clusterPenaltyMs = upCount === 2 ? 95 : upCount === 1 ? 380 : 0;

  let p50Ms = Math.round(s.processingDelayMs * 1.1 + dbPenaltyMs * 0.35 + gcPenaltyMs * 0.25 + clusterPenaltyMs * 0.4);
  let p90Ms = Math.round(p50Ms * 1.85 + s.processingDelayMs * 0.6);
  let p95Ms = Math.round(p50Ms * 2.25 + dbPenaltyMs * 0.65 + gcPenaltyMs * 0.9);
  let p99Ms = Math.round(p95Ms * 1.65 + gcPenaltyMs * 0.6);

  if (s.activeScenarioId === 'scenario-a') {
    p50Ms = 950;
    p90Ms = 2300;
    p95Ms = 3000;
    p99Ms = 4600;
  } else if (s.activeScenarioId === 'scenario-b') {
    p50Ms = 680;
    p90Ms = 1580;
    p95Ms = 2000;
    p99Ms = 3400;
  }

  // Cache math
  const cacheMissRatePct = Number((100 - s.cacheHitRatePct).toFixed(1));
  const dbQueriesPerSec = Math.round((reqPerSec * (cacheMissRatePct / 100)) + reqPerSec * 0.05);

  return {
    ...s,
    reqPerSec,
    error5xxPct,
    dbActiveCount,
    dbAvailableCount,
    dbAwaitingCount,
    heapUtilizationPct,
    gcOverheadPct,
    p50Ms,
    p90Ms,
    p95Ms,
    p99Ms,
    cacheMissRatePct,
    dbQueriesPerSec,
  };
}

export function useSimulationStore() {
  const [sim, setSim] = useState<SimulationState>(() => createInitialSimulationState());
  const simRef = useRef<SimulationState>(sim);

  const commit = useCallback((updater: (prev: SimulationState) => SimulationState) => {
    setSim((prev) => {
      const next = recomputeDerivedMetrics(updater(prev));
      simRef.current = next;
      return next;
    });
  }, []);

  // Periodic telemetry tick (every 1.2s) for realistic rolling charts & memory leak drift
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSim((prev) => {
        let nextUsedHeap = prev.usedHeapGb;
        let nextUnused = prev.gcObjectsUnused;
        let nextGcCount = prev.gcCount;
        let nextGcSum = prev.gcPauseSumSec;
        let nextPauseMs = prev.lastGcPauseMs;

        if (prev.memoryLeakEnabled && nextUsedHeap < prev.maxHeapGb * 0.96) {
          nextUsedHeap = Number((nextUsedHeap + 0.06).toFixed(2));
          nextUnused = Math.min(36, nextUnused + 1);
        } else if (prev.gcAllocationRateMbPerSec > 75 && nextUsedHeap < prev.maxHeapGb * 0.92) {
          nextUsedHeap = Number((nextUsedHeap + 0.03).toFixed(2));
          nextUnused = Math.min(32, nextUnused + 2);
          if (nextUnused >= 24) {
            // Auto minor GC
            nextUsedHeap = Number(Math.max(1.2, nextUsedHeap - 0.35).toFixed(2));
            nextUnused = 4;
            nextGcCount += 1;
            nextPauseMs = Math.round(45 + prev.gcAllocationRateMbPerSec * 1.4);
            nextGcSum = Number((nextGcSum + nextPauseMs / 1000).toFixed(3));
          }
        }

        const wave = Math.sin(Date.now() * 0.0015) * (prev.reqPerSec * 0.04);
        const point: TelemetryPoint = {
          time: formatClockTime(new Date()),
          reqRate: Math.max(0, Math.round(prev.reqPerSec + wave)),
          errRate: prev.error5xxPct,
          p50Ms: prev.p50Ms,
          p95Ms: prev.p95Ms,
          p99Ms: prev.p99Ms,
          heapPct: prev.heapUtilizationPct,
          gcOverheadPct: prev.gcOverheadPct,
          dbActive: prev.dbActiveCount,
          dbAwaiting: prev.dbAwaitingCount,
          cacheHitPct: prev.cacheHitRatePct,
        };

        const next = recomputeDerivedMetrics({
          ...prev,
          usedHeapGb: nextUsedHeap,
          gcObjectsUnused: nextUnused,
          gcCount: nextGcCount,
          gcPauseSumSec: nextGcSum,
          lastGcPauseMs: nextPauseMs,
          totalHttpRequests: prev.totalHttpRequests + Math.round(prev.reqPerSec * 1.2),
          history: [...prev.history.slice(-19), point],
        });
        simRef.current = next;
        return next;
      });
    }, 1200);

    return () => window.clearInterval(timer);
  }, []);

  // Login flow stage progression
  const loginTimersRef = useRef<number[]>([]);
  const triggerLoginFlow = useCallback(() => {
    loginTimersRef.current.forEach((id) => window.clearTimeout(id));
    loginTimersRef.current = [];
    commit((s) => ({ ...s, loginFlowTriggerId: s.loginFlowTriggerId + 1, loginFlowStage: 1 }));
    [2, 3, 4, 5, 0].forEach((stage, idx) => {
      const id = window.setTimeout(() => {
        commit((s) => ({ ...s, loginFlowStage: stage }));
      }, (idx + 1) * 750);
      loginTimersRef.current.push(id);
    });
  }, [commit]);

  useEffect(() => {
    return () => loginTimersRef.current.forEach((id) => window.clearTimeout(id));
  }, []);

  const toggleNode = useCallback(
    (nodeId: 'keycloak-1' | 'keycloak-2' | 'keycloak-3') => {
      commit((s) => {
        const nextNodes = { ...s.nodesUp, [nodeId]: !s.nodesUp[nodeId] };
        const upCount = Object.values(nextNodes).filter(Boolean).length;
        return {
          ...s,
          activeScenarioId: 'none',
          nodesUp: nextNodes,
          clusterFault: upCount === 3 ? 'healthy' : 'pod-crash',
        };
      });
    },
    [commit]
  );

  const setClusterFault = useCallback(
    (mode: ClusterFaultMode) => {
      commit((s) => {
        if (mode === 'healthy') {
          return {
            ...s,
            activeScenarioId: 'none',
            clusterFault: 'healthy',
            nodesUp: { 'keycloak-1': true, 'keycloak-2': true, 'keycloak-3': true },
          };
        }
        return {
          ...s,
          activeScenarioId: 'none',
          clusterFault: mode,
          nodesUp: { 'keycloak-1': true, 'keycloak-2': true, 'keycloak-3': false },
        };
      });
    },
    [commit]
  );

  const setTrafficPreset = useCallback(
    (trafficPreset: TrafficPreset) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', trafficPreset }));
    },
    [commit]
  );

  const setProcessingDelayMs = useCallback(
    (processingDelayMs: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', processingDelayMs }));
    },
    [commit]
  );

  const setErrorMode = useCallback(
    (errorMode: ErrorSimulationMode) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', errorMode }));
    },
    [commit]
  );

  const setUsedHeapGb = useCallback(
    (usedHeapGb: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', usedHeapGb }));
    },
    [commit]
  );

  const toggleMemoryLeak = useCallback(() => {
    commit((s) => ({ ...s, activeScenarioId: 'none', memoryLeakEnabled: !s.memoryLeakEnabled }));
  }, [commit]);

  const createGcObjects = useCallback(() => {
    commit((s) => ({
      ...s,
      activeScenarioId: 'none',
      gcObjectsActive: Math.min(36, s.gcObjectsActive + 6),
      usedHeapGb: Number(Math.min(s.maxHeapGb * 0.96, s.usedHeapGb + 0.36).toFixed(2)),
    }));
  }, [commit]);

  const releaseGcReferences = useCallback(() => {
    commit((s) => {
      const moved = Math.min(s.gcObjectsActive, 8);
      return {
        ...s,
        activeScenarioId: 'none',
        gcObjectsActive: Math.max(4, s.gcObjectsActive - moved),
        gcObjectsUnused: Math.min(36, s.gcObjectsUnused + moved),
      };
    });
  }, [commit]);

  const triggerSimulatedGc = useCallback(() => {
    commit((s) => {
      const reclaimed = s.gcObjectsUnused;
      const pauseMs = Math.round(35 + reclaimed * 7 + (s.heapUtilizationPct > 80 ? 90 : 0));
      return {
        ...s,
        activeScenarioId: 'none',
        gcTriggerId: s.gcTriggerId + 1,
        gcObjectsUnused: 0,
        usedHeapGb: Number(Math.max(1.1, s.usedHeapGb - reclaimed * 0.055).toFixed(2)),
        gcCount: s.gcCount + 1,
        lastGcPauseMs: pauseMs,
        gcPauseSumSec: Number((s.gcPauseSumSec + pauseMs / 1000).toFixed(3)),
      };
    });
  }, [commit]);

  const setGcAllocationRate = useCallback(
    (gcAllocationRateMbPerSec: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', gcAllocationRateMbPerSec }));
    },
    [commit]
  );

  const setDbConcurrentRequests = useCallback(
    (dbConcurrentRequests: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', dbConcurrentRequests }));
    },
    [commit]
  );

  const setDbQueryTimeMs = useCallback(
    (dbQueryTimeMs: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', dbQueryTimeMs }));
    },
    [commit]
  );

  const toggleDbSlowMode = useCallback(() => {
    commit((s) => ({ ...s, activeScenarioId: 'none', dbSlowMode: !s.dbSlowMode }));
  }, [commit]);

  const releaseDbConnections = useCallback(() => {
    commit((s) => ({
      ...s,
      activeScenarioId: 'none',
      dbConcurrentRequests: 16,
      dbQueryTimeMs: 12,
      dbSlowMode: false,
    }));
  }, [commit]);

  const setCacheHitRate = useCallback(
    (cacheHitRatePct: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', cacheHitRatePct }));
    },
    [commit]
  );

  const setCacheEvictions = useCallback(
    (cacheEvictionsPerMin: number) => {
      commit((s) => ({ ...s, activeScenarioId: 'none', cacheEvictionsPerMin }));
    },
    [commit]
  );

  const applyIncidentScenario = useCallback(
    (scenarioId: 'none' | 'scenario-a' | 'scenario-b' | 'scenario-c') => {
      if (scenarioId === 'none') {
        const fresh = createInitialSimulationState();
        simRef.current = fresh;
        setSim(fresh);
        return;
      }
      if (scenarioId === 'scenario-a') {
        commit(() => ({
          ...createInitialSimulationState(),
          activeScenarioId: 'scenario-a',
          usedHeapGb: 3.6,
          gcAllocationRateMbPerSec: 120,
          gcObjectsUnused: 26,
          lastGcPauseMs: 320,
          dbConcurrentRequests: 28,
        }));
      } else if (scenarioId === 'scenario-b') {
        commit(() => ({
          ...createInitialSimulationState(),
          activeScenarioId: 'scenario-b',
          dbConcurrentRequests: 95,
          dbQueryTimeMs: 42,
          dbSlowMode: true,
          usedHeapGb: 2.0,
        }));
      } else if (scenarioId === 'scenario-c') {
        commit(() => ({
          ...createInitialSimulationState(),
          activeScenarioId: 'scenario-c',
          clusterFault: 'pod-crash',
          nodesUp: { 'keycloak-1': true, 'keycloak-2': true, 'keycloak-3': false },
          trafficPreset: 'high',
        }));
      }
    },
    [commit]
  );

  const resetAllSimulations = useCallback(() => {
    const fresh = createInitialSimulationState();
    simRef.current = fresh;
    setSim(fresh);
  }, []);

  return {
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
  };
}
