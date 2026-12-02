import { LanguageMode, LocalizedText } from '../types/lab';

export interface TroubleshootingScenario {
  id: 'scenario-a' | 'scenario-b' | 'scenario-c';
  badge: string;
  title: string;
  symptom: LocalizedText;
  metricsSnapshot: {
    label: string;
    value: string;
    status: 'healthy' | 'warning' | 'critical';
  }[];
  question: LocalizedText;
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
  whyCorrect: LocalizedText;
  supportingMetrics: string[];
  investigateNext: {
    english: string[];
    tanglish: string[];
  };
  helpfulPromql: {
    label: string;
    query: string;
  }[];
}

export const TROUBLESHOOTING_SCENARIOS: TroubleshootingScenario[] = [
  {
    id: 'scenario-a',
    badge: 'Scenario A',
    title: 'Keycloak Login Is Slow',
    symptom: {
      english:
        'Customers report login pages spin for several seconds before redirecting back to the Cloud Portal.',
      tanglish:
        'Customers login button click panna apram romba neram suthittu dhaan Cloud Portal-ku pogudhu-nu complaint panranga.',
    },
    metricsSnapshot: [
      { label: 'HTTP P95 Latency', value: '3.0 s', status: 'critical' },
      { label: 'JVM Heap Usage', value: '90%', status: 'critical' },
      { label: 'GC Overhead', value: '15%', status: 'critical' },
      { label: 'CPU Usage', value: '85%', status: 'warning' },
      { label: 'DB Available Pool', value: '72 / 100', status: 'healthy' },
    ],
    question: {
      english: 'Based on the correlated metrics and 3D lab telemetry, what is the primary root cause?',
      tanglish: 'Indha metrics-aiyum 3D lab-aiyum paathu primary root cause enna-nu select pannunga:',
    },
    options: [
      { id: 'db-pool', label: 'Database connection pool exhaustion' },
      { id: 'jvm-gc', label: 'JVM memory pressure and excessive Garbage Collection activity' },
      { id: 'node-down', label: 'One Keycloak cluster node is down' },
      { id: 'traffic-drop', label: 'Upstream load balancer traffic drop' },
    ],
    correctOptionId: 'jvm-gc',
    whyCorrect: {
      english:
        'JVM Heap is at 90% and GC Overhead is 15% (above the 10% investigation threshold), driving 85% CPU and 3-second P95 pauses while the DB pool still has 72 free connections.',
      tanglish:
        'DB pool-la 72 connections free-ah irukku, aana JVM Heap 90% fill aagi GC Overhead 15% reach aayirukku. GC pause-nala dhaan P95 3 seconds aayiduchu.',
    },
    supportingMetrics: [
      'HTTP P95 Latency = 3s (Warning > 1s)',
      'JVM Heap Usage = 90% (Warning > 85%)',
      'GC Overhead = 15% (Warning > 10%)',
      'CPU Usage = 85%',
    ],
    investigateNext: {
      english: [
        'Check per-pod heap usage history (see if one pod is leaking memory).',
        'Inspect JVM GC logs and object allocation rate.',
        'Check for memory leaks (heap not dropping after Full GC) and review -Xmx sizing.',
      ],
      tanglish: [
        'Individual pod heap history check pannunga.',
        'GC logs matrum object allocation rate inspect pannunga.',
        'Memory leak irukka illa JVM heap size kammiya irukka verify pannunga.',
      ],
    },
    helpfulPromql: [
      {
        label: 'Heap Utilization %',
        query: 'sum(jvm_memory_used_bytes{job="keycloak",area="heap"}) / sum(jvm_memory_max_bytes{job="keycloak",area="heap"}) * 100',
      },
      {
        label: 'Avg GC Pause Duration',
        query: 'sum(rate(jvm_gc_pause_seconds_sum{job="keycloak"}[5m])) / sum(rate(jvm_gc_pause_seconds_count{job="keycloak"}[5m]))',
      },
    ],
  },
  {
    id: 'scenario-b',
    badge: 'Scenario B',
    title: 'Database Connection Exhaustion',
    symptom: {
      english:
        'Authentication requests stall for 2+ seconds and intermittent 503/504 errors appear during peak logins.',
      tanglish:
        'Peak hours-la login 2 seconds mela aagudhu, appo appo 503/504 timeout errors varudhu.',
    },
    metricsSnapshot: [
      { label: 'HTTP P95 Latency', value: '2.0 s', status: 'critical' },
      { label: 'DB Active Connections', value: '100', status: 'critical' },
      { label: 'DB Available Connections', value: '0', status: 'critical' },
      { label: 'DB Awaiting Connections', value: '30', status: 'critical' },
      { label: 'JVM Heap Usage', value: '50%', status: 'healthy' },
      { label: 'GC Overhead', value: '2% (Normal)', status: 'healthy' },
    ],
    question: {
      english: 'JVM Heap is 50% and GC is normal, yet P95 is 2s. What is causing the bottleneck?',
      tanglish: 'JVM Heap 50% & GC normal-ah irukku, aana P95 = 2s. Root cause enna?',
    },
    options: [
      { id: 'db-saturation', label: 'Database connection pool saturation (Agroal exhausted)' },
      { id: 'gc-thrash', label: 'JVM Garbage Collection thrashing' },
      { id: 'cluster-split', label: 'JGroups split-brain cluster failure' },
      { id: 'client-401', label: 'Users typing wrong passwords (HTTP 401)' },
    ],
    correctOptionId: 'db-saturation',
    whyCorrect: {
      english:
        'All 100 Agroal connections are Active, Available is 0, and 30 threads are blocked in `agroal_awaiting_count`. JVM Heap (50%) and GC are healthy, proving the stall is downstream at the DB pool.',
      tanglish:
        'JVM & GC healthy-ah irukku. Aana Agroal-la 100 connections-um active, 0 available, matrum 30 requests wait pannudhu — idhu clear DB connection pool exhaustion.',
    },
    supportingMetrics: [
      'agroal_active_count = 100 / 100',
      'agroal_available_count = 0',
      'agroal_awaiting_count = 30',
      'HTTP P95 = 2s while JVM Heap = 50%',
    ],
    investigateNext: {
      english: [
        'Inspect PostgreSQL slow queries and long-running transactions.',
        'Check PostgreSQL CPU, disk IOPS, and lock contention.',
        'Verify Agroal pool config — do NOT blindly increase max-pool-size if DB is overloaded.',
      ],
      tanglish: [
        'PostgreSQL slow queries matrum long-running transactions check pannunga.',
        'Database CPU & disk I/O inspect pannunga.',
        'DB overload-ah irundha pool size blind-ah koottadheenga.',
      ],
    },
    helpfulPromql: [
      {
        label: 'DB Pool Utilization %',
        query: 'sum(agroal_active_count{job="keycloak"}) / (sum(agroal_active_count{job="keycloak"}) + sum(agroal_available_count{job="keycloak"})) * 100',
      },
      {
        label: 'Awaiting Connections',
        query: 'sum(agroal_awaiting_count{job="keycloak"})',
      },
    ],
  },
  {
    id: 'scenario-c',
    badge: 'Scenario C',
    title: 'One Keycloak Cluster Node Is Down',
    symptom: {
      english:
        'Alert fires for degraded cluster size while remaining pods show rising CPU usage.',
      tanglish:
        'Cluster size drop alert vandhirukku, meedhi irukkura pods-la CPU usage yeritte pogudhu.',
    },
    metricsSnapshot: [
      { label: 'Expected Cluster Size', value: '3', status: 'healthy' },
      { label: 'Actual Cluster Size', value: '2', status: 'critical' },
      { label: 'Pod 1 & Pod 2', value: 'up = 1 (Running)', status: 'healthy' },
      { label: 'Pod 3', value: 'up = 0 (CrashLoopBackOff)', status: 'critical' },
    ],
    question: {
      english: 'How should you diagnose this incident based on the cluster and pod metrics?',
      tanglish: 'Indha cluster & pod metrics vachu enna root cause-nu identify pannunga:',
    },
    options: [
      { id: 'cache-hit', label: 'Cache hit ratio is too high (95%)' },
      { id: 'node-crash', label: 'Third Keycloak instance failure (Pod 3 CrashLoopBackOff), reducing cluster capacity' },
      { id: 'prom-bug', label: 'Prometheus histogram buckets disabled' },
      { id: 'db-ok', label: 'PostgreSQL has too many free connections' },
    ],
    correctOptionId: 'node-crash',
    whyCorrect: {
      english:
        'Expected Cluster Size is 3, Actual is 2, and keycloak-3 reports `up = 0` in CrashLoopBackOff. Remaining 2 pods keep the app alive but absorb 50% more load each.',
      tanglish:
        'Expected 3 pods-la Pod 3 CrashLoopBackOff aagi `up = 0` aayiduchu. Remaining 2 pods app-ai run pannalum avangalukku traffic load adhigamaagum.',
    },
    supportingMetrics: [
      'Actual Cluster Size = 2 (Expected = 3)',
      'up{instance="keycloak-3"} = 0',
      'Pod 3 status = CrashLoopBackOff',
    ],
    investigateNext: {
      english: [
        'Inspect Pod 3 logs (`kubectl logs --previous`) and restart reason.',
        'Check container memory limits (OOMKilled) and liveness/readiness probes.',
        'Verify Infinispan/JGroups cluster connectivity once Pod 3 recovers.',
      ],
      tanglish: [
        'Pod 3 crash logs matrum restart reason check pannunga.',
        'Memory limits (OOMKilled) matrum liveness/readiness probes inspect pannunga.',
        'Recover aanadhum JGroups/Infinispan cluster membership check pannunga.',
      ],
    },
    helpfulPromql: [
      {
        label: 'Available Scrape Targets',
        query: 'up{job="keycloak"}',
      },
      {
        label: 'Cluster Membership (Vendor)',
        query: 'vendor_cluster_size{job="keycloak"}',
      },
    ],
  },
];

export interface PromQLFunctionDoc {
  name: string;
  signature: string;
  summary: LocalizedText;
  exampleQuery: string;
  exampleResult: string;
}

export const PROMQL_FUNCTIONS: PromQLFunctionDoc[] = [
  {
    name: 'rate()',
    signature: 'rate(counter_metric[5m])',
    summary: {
      english:
        'Calculates the per-second average rate of increase of a cumulative counter over a range window (e.g. [5m]), automatically handling pod counter resets.',
      tanglish:
        'Cumulative counter metric last 5 minutes-la per second evlo vegama increase aagudhu-nu calculate pannum; pod restart reset-aiyum handle pannum.',
    },
    exampleQuery: 'rate(http_server_requests_seconds_count{job="keycloak"}[5m])',
    exampleResult: '150.0 req/s per pod',
  },
  {
    name: 'increase()',
    signature: 'increase(counter_metric[5m])',
    summary: {
      english:
        'Calculates the total increase in a counter over the specified time window (equivalent to rate() multiplied by window seconds).',
      tanglish:
        'Specific time window-kulla (e.g. 5 mins) total-ah evlo requests / pauses increase aayirukku-nu count tharum.',
    },
    exampleQuery: 'sum(increase(http_server_requests_seconds_count{job="keycloak"}[5m]))',
    exampleResult: '+135,000 requests in 5m',
  },
  {
    name: 'sum()',
    signature: 'sum(expr) or sum by (label) (expr)',
    summary: {
      english:
        'Aggregates values across multiple pods/labels into a single cluster total, or groups totals by specific labels like `by (le)` or `by (instance)`.',
      tanglish:
        'Multiple pods-oda values ellathaiyum add panni cluster total tharum; `by (le)` potta bucket-wise sum pannum.',
    },
    exampleQuery: 'sum(agroal_active_count{job="keycloak"})',
    exampleResult: '80 active connections total',
  },
  {
    name: 'avg()',
    signature: 'avg(expr)',
    summary: {
      english:
        'Computes the arithmetic mean across series (e.g. `avg(up{job="keycloak"}) * 100` for % of pods up). Note: averages can hide hot pods or tail latency!',
      tanglish:
        'Series ellathoda average calculate pannum (e.g. `avg(up) * 100`). Note: average oru hot pod-ai illa slow tail latency-ai maraikkalam!',
    },
    exampleQuery: 'avg(up{job="keycloak"}) * 100',
    exampleResult: '66.7% (2 of 3 pods up)',
  },
  {
    name: 'histogram_quantile()',
    signature: 'histogram_quantile(0.95, sum by (le) (rate(bucket[5m])))',
    summary: {
      english:
        'Estimates the φ-quantile (0.50 = P50, 0.95 = P95, 0.99 = P99) from `_bucket` histogram metrics. Always aggregate with `sum by (le)` first!',
      tanglish:
        'Histogram `_bucket` metric-la irundhu P50, P95, P99 latency estimate pannum. Munnaadi kandippa `sum by (le)` podanum.',
    },
    exampleQuery: 'histogram_quantile(0.95, sum by (le) (rate(http_server_requests_seconds_bucket{job="keycloak"}[5m])))',
    exampleResult: '0.42 seconds (420 ms)',
  },
];

export interface PromQLPreset {
  id: string;
  label: string;
  category: string;
  query: string;
  unit: string;
  caveat?: string;
  breakdown: {
    english: string[];
    tanglish: string[];
  };
  evaluateSimulated: (sim: {
    nodesUpCount: number;
    reqPerSec: number;
    error5xxPct: number;
    p95Ms: number;
    heapUtilizationPct: number;
    gcPauseAvgMs: number;
    dbUtilizationPct: number;
    cacheHitRatePct: number;
  }) => { currentValue: string; series: { time: string; value: number }[] };
}

export const PROMQL_PRESETS: PromQLPreset[] = [
  {
    id: 'up-sum',
    label: 'Reachable Pods (`sum(up)`)',
    category: 'Availability',
    query: 'sum(up{job="keycloak"})',
    unit: 'pods',
    breakdown: {
      english: [
        '`up{job="keycloak"}` emits 1 for each scrapeable pod and 0 for unreachable pods.',
        '`sum(...)` adds them together to report active scrapeable instances out of 3.',
      ],
      tanglish: [
        '`up{job="keycloak"}` ovvoru scrapeable pod-kum 1 tharum.',
        '`sum(...)` total-ah ethana pods up-la irukku-nu kaatum.',
      ],
    },
    evaluateSimulated: (sim) => ({
      currentValue: `${sim.nodesUpCount} / 3 pods`,
      series: [-5, -4, -3, -2, -1, 0].map((m) => ({
        time: m === 0 ? 'Now' : `${m}m`,
        value: m === 0 ? sim.nodesUpCount : 3,
      })),
    }),
  },
  {
    id: 'http-rate',
    label: 'HTTP Request Rate (`sum(rate(...))`)',
    category: 'HTTP Volume',
    query: 'sum(\n  rate(\n    http_server_requests_seconds_count{\n      job="keycloak"\n    }[5m]\n  )\n)',
    unit: 'req/s',
    breakdown: {
      english: [
        '`http_server_requests_seconds_count` is a cumulative counter of requests.',
        '`rate(...[5m])` computes per-second velocity over the last 5 minutes.',
        '`sum(...)` aggregates throughput across all Keycloak pods.',
      ],
      tanglish: [
        'Cumulative counter-ai `rate(...[5m])` per-second requests-ah maathum.',
        '`sum(...)` ella pods-oda throughput-ai add pannum.',
      ],
    },
    evaluateSimulated: (sim) => ({
      currentValue: `${sim.reqPerSec.toFixed(0)} req/s`,
      series: [-5, -4, -3, -2, -1, 0].map((m, idx) => ({
        time: m === 0 ? 'Now' : `${m}m`,
        value: Math.round(sim.reqPerSec * (0.88 + (idx % 3) * 0.06)),
      })),
    }),
  },
  {
    id: 'p95-latency',
    label: 'HTTP P95 Latency (`histogram_quantile`)',
    category: 'Latency',
    query: 'histogram_quantile(\n  0.95,\n  sum by (le) (\n    rate(\n      http_server_requests_seconds_bucket{\n        job="keycloak"\n      }[5m]\n    )\n  )\n)',
    unit: 'sec',
    caveat: 'Requires KC_METRICS_ENABLED=true and KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true.',
    breakdown: {
      english: [
        '`rate(..._bucket[5m])` computes per-second growth of each latency bucket.',
        '`sum by (le)` merges buckets across all pods while keeping `le` boundaries.',
        '`histogram_quantile(0.95, ...)` interpolates the 95th percentile latency in seconds.',
      ],
      tanglish: [
        '`rate()` bucket distribution eduthu `sum by (le)` pods-ai merge pannum.',
        '`histogram_quantile(0.95, ...)` 95% requests mudiyura latency seconds-la tharum.',
      ],
    },
    evaluateSimulated: (sim) => ({
      currentValue: `${(sim.p95Ms / 1000).toFixed(2)} s (${sim.p95Ms} ms)`,
      series: [-5, -4, -3, -2, -1, 0].map((m, idx) => ({
        time: m === 0 ? 'Now' : `${m}m`,
        value: Number(((sim.p95Ms / 1000) * (0.82 + (idx % 3) * 0.09)).toFixed(2)),
      })),
    }),
  },
  {
    id: 'http-5xx',
    label: 'HTTP 5xx Error Rate',
    category: 'Errors',
    query: 'sum(\n  rate(\n    http_server_requests_seconds_count{\n      job="keycloak",\n      outcome="SERVER_ERROR"\n    }[5m]\n  )\n)',
    unit: 'err/s',
    breakdown: {
      english: [
        '`outcome="SERVER_ERROR"` filters only 5xx responses (500/502/503/504).',
        '`rate(...[5m])` converts cumulative errors into errors per second.',
      ],
      tanglish: [
        '`outcome="SERVER_ERROR"` 5xx errors mattum filter pannum.',
        '`rate(...[5m])` per second evlo server errors varudhu-nu kaatum.',
      ],
    },
    evaluateSimulated: (sim) => {
      const errPerSec = Number(((sim.reqPerSec * sim.error5xxPct) / 100).toFixed(1));
      return {
        currentValue: `${errPerSec} err/s (${sim.error5xxPct.toFixed(1)}%)`,
        series: [-5, -4, -3, -2, -1, 0].map((m, idx) => ({
          time: m === 0 ? 'Now' : `${m}m`,
          value: Number((errPerSec * (0.85 + (idx % 2) * 0.15)).toFixed(1)),
        })),
      };
    },
  },
  {
    id: 'jvm-heap',
    label: 'JVM Heap Utilization (%)',
    category: 'JVM Memory',
    query: 'sum(jvm_memory_used_bytes{job="keycloak", area="heap"})\n/\nsum(jvm_memory_max_bytes{job="keycloak", area="heap"}) * 100',
    unit: '%',
    caveat: 'Verify `jvm_memory_max_bytes` vs `base_memory_maxHeap_bytes` in your Keycloak /metrics output.',
    breakdown: {
      english: [
        'Numerator sums live heap bytes used across instances.',
        'Denominator sums configured max heap bytes; `* 100` converts to percentage.',
      ],
      tanglish: [
        'Numerator live used heap bytes; denominator configured max heap bytes.',
        '* 100 potta overall heap utilization % kidaikkum.',
      ],
    },
    evaluateSimulated: (sim) => ({
      currentValue: `${sim.heapUtilizationPct.toFixed(1)}%`,
      series: [-5, -4, -3, -2, -1, 0].map((m, idx) => ({
        time: m === 0 ? 'Now' : `${m}m`,
        value: Math.min(100, Math.round(sim.heapUtilizationPct * (0.92 + idx * 0.015))),
      })),
    }),
  },
  {
    id: 'db-pool-util',
    label: 'Agroal DB Pool Utilization (%)',
    category: 'Database Pool',
    query: 'sum(agroal_active_count{job="keycloak"})\n/\n(\n  sum(agroal_active_count{job="keycloak"})\n  +\n  sum(agroal_available_count{job="keycloak"})\n) * 100',
    unit: '%',
    breakdown: {
      english: [
        'Compares currently leased active DB connections against total pool capacity (active + available).',
        'Pair with `sum(agroal_awaiting_count{job="keycloak"})` to catch queuing early.',
      ],
      tanglish: [
        'Active connections-ai total pool (active + available)-ala divide panni utilization % kaatum.',
      ],
    },
    evaluateSimulated: (sim) => ({
      currentValue: `${sim.dbUtilizationPct.toFixed(1)}%`,
      series: [-5, -4, -3, -2, -1, 0].map((m, idx) => ({
        time: m === 0 ? 'Now' : `${m}m`,
        value: Math.min(100, Math.round(sim.dbUtilizationPct * (0.9 + (idx % 3) * 0.05))),
      })),
    }),
  },
];

export function pickText(text: LocalizedText, lang: LanguageMode): string {
  return lang === 'tanglish' ? text.tanglish : text.english;
}
