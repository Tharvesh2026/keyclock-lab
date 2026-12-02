export type LanguageMode = 'english' | 'tanglish';

export type InfraNodeId =
  | 'http-gateway'
  | 'keycloak-1'
  | 'keycloak-2'
  | 'keycloak-3'
  | 'cluster-network'
  | 'jvm-memory'
  | 'gc-engine'
  | 'distributed-cache'
  | 'db-pool'
  | 'postgres-db'
  | 'prometheus'
  | 'grafana';

export type ModuleId =
  | 'overview'
  | 'lesson-01-architecture'
  | 'lesson-02-availability'
  | 'lesson-03-http-volume'
  | 'lesson-04-http-latency'
  | 'lesson-05-http-5xx'
  | 'lesson-06-jvm-memory'
  | 'lesson-07-gc-pause'
  | 'lesson-08-gc-overhead'
  | 'lesson-09-db-pool'
  | 'lesson-10-cluster-health'
  | 'lesson-11-cache-performance'
  | 'lesson-12-troubleshooting'
  | 'lesson-13-promql-playground';

export type MetricType = 'Gauge' | 'Counter' | 'Histogram' | 'Vendor / Derived';

export type MetricSourceCategory =
  | 'Standard Prometheus'
  | 'HTTP / Micrometer'
  | 'JVM Metrics'
  | 'Agroal Metrics'
  | 'Vendor-Specific'
  | 'Config-Dependent';

export interface LocalizedText {
  english: string;
  tanglish: string;
}

export interface MetricSpec {
  metricName: string;
  metricType: MetricType;
  sourceCategory: MetricSourceCategory;
  whatItMeasures: LocalizedText;
  whyMonitor: LocalizedText;
  normalExample: string;
  warningExample: string;
  criticalExample: string;
  troubleshootingSteps: {
    english: string[];
    tanglish: string[];
  };
  configNote?: string;
}

export interface PromQLExample {
  title: string;
  query: string;
  explanation: LocalizedText;
  sampleOutput: string;
  caveat?: string;
}

export interface InfraComponentSpec {
  id: InfraNodeId;
  name: string;
  shortLabel: string;
  role: string;
  accentColor: string;
  relatedModuleId: ModuleId;
  overview: LocalizedText;
  howItWorks: LocalizedText;
  healthyState: string;
  unhealthyState: string;
  metrics: MetricSpec[];
  promql: PromQLExample;
  troubleshooting: {
    english: string[];
    tanglish: string[];
  };
}

export interface LessonQuiz {
  question: LocalizedText;
  options: string[];
  correctIndex: number;
  explanation: LocalizedText;
}

export interface LessonSpec {
  id: ModuleId;
  number: string;
  title: string;
  shortTitle: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  focusNodeId: InfraNodeId;
  objective: LocalizedText;
  steps: {
    english: string[];
    tanglish: string[];
  };
  practicalScenario: LocalizedText;
  metrics: MetricSpec[];
  promql: PromQLExample[];
  troubleshootingGuide: {
    english: string[];
    tanglish: string[];
  };
  accuracyWarning?: LocalizedText;
  quiz: LessonQuiz;
}

export type TrafficPreset = 'low' | 'normal' | 'high' | 'spike' | 'drop';
export type ErrorSimulationMode = 'none' | 'db-unavailable' | 'internal-error' | 'service-unavailable';
export type ClusterFaultMode = 'healthy' | 'pod-crash' | 'network-partition' | 'node-restart';

export interface TelemetryPoint {
  time: string;
  reqRate: number;
  errRate: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  heapPct: number;
  gcOverheadPct: number;
  dbActive: number;
  dbAwaiting: number;
  cacheHitPct: number;
}

export interface SimulationState {
  // Node availability (Lesson 02 / 10)
  nodesUp: {
    'keycloak-1': boolean;
    'keycloak-2': boolean;
    'keycloak-3': boolean;
  };
  clusterFault: ClusterFaultMode;

  // Traffic & Errors (Lesson 03, 04, 05)
  trafficPreset: TrafficPreset;
  reqPerSec: number;
  processingDelayMs: number;
  errorMode: ErrorSimulationMode;
  error5xxPct: number;
  p50Ms: number;
  p90Ms: number;
  p95Ms: number;
  p99Ms: number;
  totalHttpRequests: number;

  // Login flow animation trigger (Lesson 01)
  loginFlowTriggerId: number;
  loginFlowStage: number; // 0 = idle, 1..5 = Customer -> Portal/LB -> Keycloak -> DB -> Token

  // JVM Memory & GC (Lesson 06, 07, 08)
  maxHeapGb: number;
  usedHeapGb: number;
  heapUtilizationPct: number;
  nonHeapGb: number;
  memoryLeakEnabled: boolean;
  gcAllocationRateMbPerSec: number;
  gcObjectsActive: number;
  gcObjectsUnused: number;
  gcCount: number;
  gcPauseSumSec: number;
  lastGcPauseMs: number;
  gcOverheadPct: number;
  gcTriggerId: number;

  // Database Connection Pool (Lesson 09)
  dbMaxPool: number;
  dbActiveCount: number;
  dbAvailableCount: number;
  dbAwaitingCount: number;
  dbConcurrentRequests: number;
  dbQueryTimeMs: number;
  dbSlowMode: boolean;

  // Cache Performance (Lesson 11)
  cacheHitRatePct: number;
  cacheMissRatePct: number;
  cacheEvictionsPerMin: number;
  dbQueriesPerSec: number;

  // Active Scenario Override (Lesson 12)
  activeScenarioId: 'none' | 'scenario-a' | 'scenario-b' | 'scenario-c';

  // Live rolling chart history
  history: TelemetryPoint[];
}

export type HealthStatus = 'healthy' | 'warning' | 'critical';
