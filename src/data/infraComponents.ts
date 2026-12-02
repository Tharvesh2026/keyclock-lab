import { InfraComponentSpec, InfraNodeId } from '../types/lab';

export const INFRA_COMPONENTS: Record<InfraNodeId, InfraComponentSpec> = {
  'http-gateway': {
    id: 'http-gateway',
    name: 'HTTP Traffic Gateway',
    shortLabel: 'HTTP Gateway',
    role: 'Ingress Load Balancer & Reverse Proxy',
    accentColor: '#38BDF8',
    relatedModuleId: 'lesson-03-http-volume',
    overview: {
      english:
        'Routes incoming B2B, B2C, Admin, and Reseller authentication requests from the Cloud Portal across the Keycloak cluster.',
      tanglish:
        'B2B, B2C, Admin matrum Reseller login requests ellame Cloud Portal vazhiya indha Gateway moolama dhaan Keycloak cluster-ku varudhu.',
    },
    howItWorks: {
      english:
        'Receives TLS traffic on /realms/*/protocol/openid-connect/*, balances load across healthy Keycloak pods, and reports HTTP status outcomes and latency histograms.',
      tanglish:
        'Login button click panna odane request inga varum. Healthy-ah irukkura Keycloak pods-ku traffic-ai split panni anuppum, apdiye HTTP status codes matrum latency record aagum.',
    },
    healthyState: 'Balanced traffic distribution · P95 < 300ms · 5xx error rate < 0.2%',
    unhealthyState: 'Traffic drop to 20 req/s, P95 > 1000ms, or 5xx error rate > 2%',
    metrics: [
      {
        metricName: 'http_server_requests_seconds_count',
        metricType: 'Counter',
        sourceCategory: 'HTTP / Micrometer',
        whatItMeasures: {
          english: 'Cumulative count of HTTP requests processed by Keycloak since process startup.',
          tanglish: 'Keycloak start aanadhulendhu evlo HTTP requests receive pannirukku-nu count pannura cumulative counter.',
        },
        whyMonitor: {
          english: 'Detects sudden traffic drops (gateway/network failure), traffic spikes, and 5xx server error surges.',
          tanglish: 'Traffic sudden-ah drop aana (gateway/network issue) illa spike aana, apdiye 5xx error rate yerudha-nu kandupidikka.',
        },
        normalExample: '450 req/s steady across 3 pods · 5xx < 0.1%',
        warningExample: 'Traffic drops > 50% unexpectedly or 5xx reaches 1%',
        criticalExample: '5xx error rate > 2% for 5 minutes or 0 req/s outage',
        troubleshootingSteps: {
          english: [
            'Compare total traffic vs 5xx (outcome="SERVER_ERROR") rate.',
            'Check 401/403/429 rates separately to distinguish client auth errors from server failures.',
            'Inspect load balancer target health and Keycloak HTTP logs.',
          ],
          tanglish: [
            'Total request rate kooda outcome="SERVER_ERROR" rate compare pannunga.',
            '401, 403, 429 errors-aiyum thaniya check panni client vs server issue confirm pannunga.',
            'Load balancer target health matrum Keycloak logs inspect pannunga.',
          ],
        },
        configNote: 'Requires KC_METRICS_ENABLED=true on Keycloak.',
      },
    ],
    promql: {
      title: 'Cluster HTTP Request Rate (req/s)',
      query: 'sum(\n  rate(\n    http_server_requests_seconds_count{\n      job="keycloak"\n    }[5m]\n  )\n)',
      explanation: {
        english: 'Calculates per-second HTTP request rate averaged over 5 minutes across all Keycloak pods.',
        tanglish: 'Ella Keycloak pods-oda last 5 minutes average requests per second-ai add panni kaatum.',
      },
      sampleOutput: '450.0 req/s',
    },
    troubleshooting: {
      english: [
        'Sudden drop in request volume does not always mean Keycloak crashed — check upstream portal and DNS.',
        'If P95 spikes while request count is flat, inspect JVM GC and DB connection pool downstream.',
      ],
      tanglish: [
        'Request count drop aana odane Keycloak down-nu mudivu pannaadheenga; portal or network issue-um irukkalam.',
        'Traffic normal-ah irundhu latency yeruna, JVM GC matrum DB pool check pannunga.',
      ],
    },
  },

  'keycloak-1': {
    id: 'keycloak-1',
    name: 'Keycloak Instance 1',
    shortLabel: 'Keycloak Pod 1',
    role: 'Primary IAM Authentication Node',
    accentColor: '#10B981',
    relatedModuleId: 'lesson-02-availability',
    overview: {
      english:
        'Runs the Quarkus-based Keycloak IAM runtime handling OIDC/SAML logins, credential verification, and JWT token signing.',
      tanglish:
        'Keycloak pod 1 user credentials validate panni JWT/OIDC tokens generate pannura main authentication server instance.',
    },
    howItWorks: {
      english:
        'Exposes /metrics for Prometheus scraping. Participates in the Infinispan distributed cluster and maintains its own JVM heap and Agroal pool.',
      tanglish:
        'Prometheus scrape panna /metrics endpoint expose pannum. Cluster member-ah irundhu JVM heap matrum DB pool manage pannum.',
    },
    healthyState: 'up = 1 · Scrapeable by Prometheus · Heap < 75%',
    unhealthyState: 'up = 0 · Scrape timeout / CrashLoopBackOff · Pod unreachable',
    metrics: [
      {
        metricName: 'up',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Whether Prometheus successfully scraped the /metrics endpoint (1 = success, 0 = failed).',
          tanglish: 'Prometheus indha Keycloak pod-oda /metrics endpoint-ai successful-ah scrape pannucha (1) illaya (0)-nu sollum.',
        },
        whyMonitor: {
          english: 'Immediate signal when an instance goes offline, restarts, or loses network connectivity to Prometheus.',
          tanglish: 'Pod crash aanalo, restart aanalo, illa metrics endpoint unreachable aanalo udane theriyum.',
        },
        normalExample: 'up{instance="keycloak-1"} = 1',
        warningExample: 'Intermittent scrape drops during rolling deploy',
        criticalExample: 'up = 0 sustained for > 1 minute',
        troubleshootingSteps: {
          english: [
            'Check Kubernetes pod status and restart count.',
            'Verify /metrics endpoint accessibility and scrape auth config.',
            'Remember: up = 1 only confirms /metrics responded, not that login flows succeed.',
          ],
          tanglish: [
            'Kubernetes pod status matrum restart count check pannunga.',
            '/metrics endpoint accessible-ah matrum scrape config correct-ah irukka paaru.',
            'Important: up = 1 na metrics varudhu-nu dhaan artham; login work aagudha-nu thaniya verify pannanum.',
          ],
        },
      },
    ],
    promql: {
      title: 'Instance Scrape Availability',
      query: 'up{job="keycloak", instance="keycloak-1"}',
      explanation: {
        english: 'Returns 1 if Prometheus can scrape keycloak-1, or 0 if scraping fails.',
        tanglish: 'Keycloak-1 scrape success aana 1, fail aana 0 kaatum.',
      },
      sampleOutput: '1 (Healthy)',
    },
    troubleshooting: {
      english: [
        'If 1 of 3 instances has up = 0, the application stays online via remaining 2 pods, but capacity drops by 33%.',
        'Check pod-level heap utilization — aggregate cluster heap can hide one pod at 95%.',
      ],
      tanglish: [
        '3 pods-la 1 pod up = 0 aanalum matha 2 pods app-ai run pannum, aana capacity korayum.',
        'Individual pod heap check pannunga; total cluster average-la oru pod 95% irundhaalum theriyama poidum.',
      ],
    },
  },

  'keycloak-2': {
    id: 'keycloak-2',
    name: 'Keycloak Instance 2',
    shortLabel: 'Keycloak Pod 2',
    role: 'Cluster IAM Authentication Node',
    accentColor: '#10B981',
    relatedModuleId: 'lesson-02-availability',
    overview: {
      english:
        'Second redundant Keycloak pod sharing traffic load and replicating authentication sessions with Pods 1 and 3.',
      tanglish:
        'Traffic load share panni session replication maintain pannura second Keycloak pod.',
    },
    howItWorks: {
      english:
        'Processes OAuth2/OIDC token exchanges concurrently while syncing distributed cache entries across JGroups/Infinispan.',
      tanglish:
        'Concurrent login requests handle panni JGroups/Infinispan vazhiya session cache sync pannum.',
    },
    healthyState: 'up = 1 · Cluster member active · Nominal latency',
    unhealthyState: 'up = 0 · Traffic shifts to Pods 1 & 3, raising CPU load',
    metrics: [
      {
        metricName: 'up',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Prometheus scrape health for keycloak-2 (1 = reachable, 0 = unreachable).',
          tanglish: 'Keycloak-2 Prometheus scrape status (1 = reachable, 0 = unreachable).',
        },
        whyMonitor: {
          english: 'Ensures full high-availability redundancy across all 3 cluster instances.',
          tanglish: '3 instances-um high availability-oda irukka-nu confirm panna.',
        },
        normalExample: 'up = 1 (3/3 pods reachable)',
        warningExample: '1 pod temporarily restarting during deploy',
        criticalExample: 'up = 0 for > 1 minute',
        troubleshootingSteps: {
          english: [
            'Inspect kubectl describe pod keycloak-2 and container logs.',
            'Check readiness/liveness probe failures and memory limits.',
          ],
          tanglish: [
            'Pod logs matrum restart reason check pannunga.',
            'Liveness/readiness probes matrum memory limits verify pannunga.',
          ],
        },
      },
    ],
    promql: {
      title: 'Total Reachable Keycloak Instances',
      query: 'sum(up{job="keycloak"})',
      explanation: {
        english: 'Counts how many Keycloak pods are currently returning metrics to Prometheus.',
        tanglish: 'Ippo ethana Keycloak pods Prometheus-ku metrics respond pannudhu-nu count pannum.',
      },
      sampleOutput: '3',
    },
    troubleshooting: {
      english: [
        'Verify Prometheus target discovery in Kubernetes ServiceMonitor.',
        'Monitor remaining pods for CPU/heap surge when this pod drops out.',
      ],
      tanglish: [
        'Pod drop aana matha pods-la CPU matrum memory surge aagudha paaru.',
      ],
    },
  },

  'keycloak-3': {
    id: 'keycloak-3',
    name: 'Keycloak Instance 3',
    shortLabel: 'Keycloak Pod 3',
    role: 'Cluster IAM Authentication Node',
    accentColor: '#10B981',
    relatedModuleId: 'lesson-10-cluster-health',
    overview: {
      english:
        'Third Keycloak cluster node providing horizontal capacity and distributed failover resilience.',
      tanglish:
        'Horizontal scaling matrum failover resilience tharura third Keycloak pod.',
    },
    howItWorks: {
      english:
        'Demonstrates why per-pod monitoring matters: if Pod 3 hits 95% heap or enters CrashLoopBackOff, cluster averages can mask it.',
      tanglish:
        'Pod 3-la memory leak vandhu 95% heap aanaalum, matha pods 40% irundha aggregate average-la theriyadhu — adhanala pod-level monitoring mukkiyam.',
    },
    healthyState: 'up = 1 · Cluster Size = 3 · Balanced heap usage',
    unhealthyState: 'CrashLoopBackOff / up = 0 · Cluster Size drops to 2',
    metrics: [
      {
        metricName: 'up',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Metrics endpoint reachability for keycloak-3.',
          tanglish: 'Keycloak-3 metrics endpoint reachability indicator.',
        },
        whyMonitor: {
          english: 'Detects single-pod CrashLoopBackOff or OOMKilled events quickly.',
          tanglish: 'Single pod CrashLoopBackOff or OOMKilled aana udane detect panna.',
        },
        normalExample: 'up = 1 · Pod Running',
        warningExample: 'Heap > 85% on keycloak-3 alone',
        criticalExample: 'up = 0 · CrashLoopBackOff',
        troubleshootingSteps: {
          english: [
            'Check previous container logs (`kubectl logs --previous`).',
            'Inspect OOMKilled status and JVM -Xmx bounds vs container memory limits.',
          ],
          tanglish: [
            'Pod crash logs matrum OOMKilled event irukka-nu check pannunga.',
            'Container memory limit-ku yetha maari JVM heap sizing irukka verify pannunga.',
          ],
        },
      },
    ],
    promql: {
      title: 'Per-Pod Heap Utilization',
      query: 'jvm_memory_used_bytes{job="keycloak", area="heap"}\n/\njvm_memory_max_bytes{job="keycloak", area="heap"} * 100',
      explanation: {
        english: 'Computes heap percentage per instance instead of summing across the cluster, exposing hot pods.',
        tanglish: 'Ella pods-aiyum sum pannama individual pod-oda heap percentage kaatum — oru pod mattum 95% irundha udane theriyum.',
      },
      sampleOutput: 'Pod 1: 42% · Pod 2: 45% · Pod 3: 95%',
    },
    troubleshooting: {
      english: [
        'Inspect pod-level heap before assuming cluster averages are safe.',
        'Verify JGroups/Infinispan cluster membership recovery after restart.',
      ],
      tanglish: [
        'Cluster average nalla irundhaalum individual pod metrics check pannunga.',
      ],
    },
  },

  'cluster-network': {
    id: 'cluster-network',
    name: 'Cluster Communication Network',
    shortLabel: 'Cluster Mesh',
    role: 'Infinispan / JGroups Membership & Sync',
    accentColor: '#8B5CF6',
    relatedModuleId: 'lesson-10-cluster-health',
    overview: {
      english:
        'Connects all 3 Keycloak instances via Infinispan/JGroups to synchronize authentication sessions, brute-force counters, and cache invalidations.',
      tanglish:
        '3 Keycloak pods-aiyum Infinispan/JGroups moolama connect panni user sessions matrum cache invalidation sync pannura cluster mesh.',
    },
    howItWorks: {
      english:
        'Maintains cluster membership view. When a pod crashes or a network partition occurs, cluster size drops from 3 to 2 and remaining nodes absorb extra traffic.',
      tanglish:
        'Cluster-la ethana nodes active-ah irukku-nu track pannum. Oru pod crash aanalo network cut aanalo Cluster Size 3-lendhu 2 aagum.',
    },
    healthyState: 'Expected Cluster Size = 3 · Actual = 3 · Low sync latency',
    unhealthyState: 'Actual Cluster Size < 3 · Split-brain or pod dropout',
    metrics: [
      {
        metricName: 'vendor_cluster_size',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Vendor-Specific',
        whatItMeasures: {
          english: 'Number of active Keycloak members participating in the distributed cluster.',
          tanglish: 'Distributed cluster-la currently ethana Keycloak nodes participate pannudhu-nu kaatum.',
        },
        whyMonitor: {
          english: 'Detects pod crashes, network partitions, or JGroups discovery failures before users see session errors.',
          tanglish: 'Pod crash, network partition, or discovery failure vandha session errors varradhukku munnaadiye alert aaga.',
        },
        normalExample: 'Cluster Size = 3 (Expected 3)',
        warningExample: 'Cluster oscillating during rolling update',
        criticalExample: 'Cluster Size = 2 (below expected 3)',
        troubleshootingSteps: {
          english: [
            'Check Kubernetes pod status and restart counts.',
            'Inspect Keycloak logs for Infinispan/JGroups errors.',
            'Verify headless service / DNS_PING / KUBE_PING discovery config.',
          ],
          tanglish: [
            'Pod status matrum restart count check pannunga.',
            'Logs-la Infinispan / JGroups errors irukka paaru.',
            'Cluster discovery configuration matrum network connectivity verify pannunga.',
          ],
        },
        configNote: 'Exact metric name (`vendor_cluster_size`) varies by Keycloak version and exporter; verify `/metrics` output.',
      },
    ],
    promql: {
      title: 'Cluster Membership Count',
      query: 'vendor_cluster_size{job="keycloak"}',
      explanation: {
        english: 'Reports active cluster members per node view (verify exact vendor metric name in your /metrics endpoint).',
        tanglish: 'Cluster-la active-ah irukkura members count kaatum (ungal Keycloak version /metrics-la exact name verify pannunga).',
      },
      sampleOutput: '3 (Healthy) / 2 (Degraded)',
      caveat: 'vendor_cluster_size is vendor/exporter-dependent and not uniform across all Keycloak versions.',
    },
    troubleshooting: {
      english: [
        'Do not rely blindly on vendor metric names — inspect /metrics HELP lines in your deployment.',
        'A missing node shifts traffic to remaining pods, spiking CPU and latency.',
      ],
      tanglish: [
        'Vendor metric name ella Keycloak version-layum ore maari irukkadhu — `/metrics` output-la verify pannunga.',
      ],
    },
  },

  'jvm-memory': {
    id: 'jvm-memory',
    name: 'JVM Memory Block',
    shortLabel: 'JVM Heap',
    role: 'Java Heap & Non-Heap Memory Runtime',
    accentColor: '#3B82F6',
    relatedModuleId: 'lesson-06-jvm-memory',
    overview: {
      english:
        'Keycloak runs on the JVM. The Heap stores User, Session, Token, Cache, and temporary request objects allocated during authentication.',
      tanglish:
        'Keycloak oru Java app. Authentication appo create aagura User, Session, Token, matrum Cache objects ellame indha JVM Heap-la dhaan store aagum.',
    },
    howItWorks: {
      english:
        'Divided into Used Heap, Free Heap (up to Configured Max Heap), and Non-Heap (Metaspace/Code Cache). Sustained usage > 85–90% indicates memory pressure or leak.',
      tanglish:
        'Heap-la Used Heap, Free Heap, matrum Max Heap irukku. Adhu illama Non-Heap-um irukku. Sustained-ah 90% reach aana memory pressure or leak irukku-nu artham.',
    },
    healthyState: 'Heap Utilization 35%–70% · Healthy headroom',
    unhealthyState: 'Sustained Heap > 85%–90% · OutOfMemoryError risk',
    metrics: [
      {
        metricName: 'jvm_memory_used_bytes',
        metricType: 'Gauge',
        sourceCategory: 'JVM Metrics',
        whatItMeasures: {
          english: 'Current memory bytes consumed by JVM memory areas (area="heap" or area="nonheap").',
          tanglish: 'JVM memory areas (heap / nonheap) ippo evlo bytes use pannudhu-nu kaatum.',
        },
        whyMonitor: {
          english: 'High sustained heap usage forces aggressive Garbage Collection and can crash the pod with OOM.',
          tanglish: 'Heap romba fill aana GC adhigama run aagum, illana pod OutOfMemoryError-la crash aagum.',
        },
        normalExample: '2.0 GB / 4.0 GB (50% utilization)',
        warningExample: '> 85% sustained for 10 minutes',
        criticalExample: '> 92% with rising GC pause times',
        troubleshootingSteps: {
          english: [
            'Check individual pod heap usage — do not rely only on cluster-wide sums.',
            'Inspect concurrent active sessions and cache sizing.',
            'Take a heap dump if memory fails to drop after Full GC (memory leak).',
          ],
          tanglish: [
            'Individual pod heap check pannunga, aggregate sum mattum paakadheenga.',
            'Concurrent user sessions matrum cache size adhigama irukka paaru.',
            'GC apramum memory korayala-na memory leak possibility check pannunga.',
          ],
        },
        configNote: 'Verify `jvm_memory_max_bytes` vs `base_memory_maxHeap_bytes` in your Keycloak version so numerator/denominator match.',
      },
    ],
    promql: {
      title: 'JVM Heap Utilization (%)',
      query: 'sum(jvm_memory_used_bytes{job="keycloak", area="heap"})\n/\nsum(jvm_memory_max_bytes{job="keycloak", area="heap"}) * 100',
      explanation: {
        english: 'Divides used heap bytes by configured max heap bytes across Keycloak instances.',
        tanglish: 'Used heap bytes-ai max heap bytes-ala divide panni overall heap utilization percentage kaatum.',
      },
      sampleOutput: '80.0%',
      caveat: 'Some Keycloak exporters expose `base_memory_maxHeap_bytes` — ensure numerator and denominator share the same scope.',
    },
    troubleshooting: {
      english: [
        '80% utilization alone is not always an emergency, but > 90% sustained needs immediate investigation.',
        'Correlate high heap with GC overhead and P95 login latency.',
      ],
      tanglish: [
        '80% udane problem illa, aana 90% continuous-ah irundha udane investigate pannanum.',
      ],
    },
  },

  'gc-engine': {
    id: 'gc-engine',
    name: 'Garbage Collection Engine',
    shortLabel: 'GC Engine',
    role: 'JVM Object Reclamation & Pause Monitor',
    accentColor: '#F59E0B',
    relatedModuleId: 'lesson-07-gc-pause',
    overview: {
      english:
        'Continuously scans the JVM Heap to reclaim memory from short-lived User, Session, and Token objects once requests finish.',
      tanglish:
        'Authentication request mudinja apram unused aagura objects-ai identify panni JVM Heap memory-ai free pannura Garbage Collector engine.',
    },
    howItWorks: {
      english:
        'When allocation rate surges or heap fills, GC cycles run more often. Certain GC phases pause application threads (Stop-the-World), adding directly to login latency.',
      tanglish:
        'Objects romba vegama create aagumbodhu GC adikkadi run aagum. Sila GC phases-la application threads pause aagum — adhanala customer login slow aagalam.',
    },
    healthyState: 'GC Pause < 50ms avg · GC Overhead < 5%',
    unhealthyState: 'GC Overhead > 10% · Frequent long pauses > 200ms',
    metrics: [
      {
        metricName: 'jvm_gc_pause_seconds_sum',
        metricType: 'Counter',
        sourceCategory: 'JVM Metrics',
        whatItMeasures: {
          english: 'Cumulative total seconds spent in recorded JVM garbage collection pauses.',
          tanglish: 'JVM Garbage Collection pause-ku mothama evlo seconds spend aayirukku-nu count pannura cumulative counter.',
        },
        whyMonitor: {
          english: 'High GC pause accumulation stalls authentication threads and spikes HTTP P95/P99 latency.',
          tanglish: 'GC pause adhigamaana application threads freeze aagi login P95 latency jump aagum.',
        },
        normalExample: 'rate(...[5m]) = 0.02 (~2% wall-clock pause)',
        warningExample: 'Avg pause > 150ms or GC overhead > 10% for 5m',
        criticalExample: 'GC overhead > 15% with P95 > 3s',
        troubleshootingSteps: {
          english: [
            'Divide `jvm_gc_pause_seconds_sum` rate by `jvm_gc_pause_seconds_count` rate for true average pause.',
            'Inspect heap usage, allocation rate, and GC logs.',
            'Note: Not every GC operation pauses all application threads — depends on collector (G1/ZGC).',
          ],
          tanglish: [
            'Average GC pause duration theriyanum-na `sum` rate-ai `count` rate-ala divide pannunga.',
            'Heap usage, object allocation rate, matrum GC logs inspect pannunga.',
            'Ella GC operation-um full app-ai pause pannadhu — adhu collector algorithm-ai depend pannum.',
          ],
        },
      },
    ],
    promql: {
      title: 'Average GC Pause Duration (sec)',
      query: 'sum(rate(jvm_gc_pause_seconds_sum{job="keycloak"}[5m]))\n/\nsum(rate(jvm_gc_pause_seconds_count{job="keycloak"}[5m]))',
      explanation: {
        english: 'Estimates average pause duration per GC event over the last 5 minutes.',
        tanglish: 'Last 5 minutes-la oru GC event average-ah evlo neram pause pannudhu-nu calculate pannum.',
      },
      sampleOutput: '0.045 s (45 ms)',
    },
    troubleshooting: {
      english: [
        'Distinguish GC Pause Time (thread stall duration) from GC Overhead (CPU/time share spent on GC).',
        'Verify whether `jvm_gc_overhead` is exposed by your exporter before alerting on it.',
      ],
      tanglish: [
        'GC Pause Time vera, GC Overhead vera — rendukkum ulla difference clear-ah purinjikonga.',
      ],
    },
  },

  'distributed-cache': {
    id: 'distributed-cache',
    name: 'Distributed Cache',
    shortLabel: 'Infinispan Cache',
    role: 'In-Memory Realm, User & Session Cache',
    accentColor: '#10B981',
    relatedModuleId: 'lesson-11-cache-performance',
    overview: {
      english:
        'Stores frequently accessed realm settings, user metadata, and sessions in RAM so Keycloak avoids hitting PostgreSQL on every login.',
      tanglish:
        'User details matrum realm configs-ai memory-la store panni, ovvoru login-kum PostgreSQL query poadradhai avoid pannura cache layer.',
    },
    howItWorks: {
      english:
        'Incoming lookups check Cache first: a HIT returns data immediately in memory; a MISS queries PostgreSQL and updates the cache. High evictions degrade hit rate.',
      tanglish:
        'Data cache-la irundha HIT (fast response). Illana MISS — database-la fetch panni cache update pannum. Evictions adhigamaana DB load yerum.',
    },
    healthyState: 'Cache Hit Rate > 85% · Low evictions',
    unhealthyState: 'Cache Hit dropping < 65% · High evictions & DB load surge',
    metrics: [
      {
        metricName: 'vendor_cache_manager_default_*',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Vendor-Specific',
        whatItMeasures: {
          english: 'Cache hit counts, miss counts, and eviction statistics per Infinispan cache.',
          tanglish: 'Infinispan cache-oda hits, misses, matrum evictions count-ai track pannum.',
        },
        whyMonitor: {
          english: 'When cache hit rate drops, repeated queries flood PostgreSQL, spiking DB CPU and HTTP latency.',
          tanglish: 'Cache hit rate koranja database queries adhigamaagi DB CPU matrum login latency increase aagum.',
        },
        normalExample: 'Cache Hit = 90% · Cache Miss = 10%',
        warningExample: 'Cache Hit drops to 70% with rising evictions',
        criticalExample: 'Cache thrashing (< 50% hit) overloading DB',
        troubleshootingSteps: {
          english: [
            'Compare cache miss & eviction trends against database query volume.',
            'Review Infinispan cache max-count limits and cluster sync health.',
          ],
          tanglish: [
            'Cache miss & evictions count-ai database query count kooda compare pannunga.',
            'Keycloak cache size config matrum cluster sync health check pannunga.',
          ],
        },
        configNote: 'Vendor cache metric names (`vendor_cache_manager_default_*`) vary by Keycloak version — check `/metrics`.',
      },
    ],
    promql: {
      title: 'Cache Hit Ratio (Vendor-Specific Pattern)',
      query: 'sum(rate(vendor_cache_manager_default_cache_hits_total{job="keycloak"}[5m]))\n/\n(\n  sum(rate(vendor_cache_manager_default_cache_hits_total{job="keycloak"}[5m]))\n  +\n  sum(rate(vendor_cache_manager_default_cache_misses_total{job="keycloak"}[5m]))\n) * 100',
      explanation: {
        english: 'Calculates percentage of cache lookups served from memory vs falling through to the database.',
        tanglish: 'Total cache lookups-la evlo percentage memory-lendhe serve aagudhu-nu percentage kaatum.',
      },
      sampleOutput: '90.2%',
      caveat: 'Verify exact cache metric names in your Keycloak /metrics endpoint.',
    },
    troubleshooting: {
      english: [
        'High cache misses are not automatically a bug — cold caches or unique first-time users naturally miss.',
        'Investigate when hit rate drops concurrently with higher evictions and DB CPU.',
      ],
      tanglish: [
        'Cache miss mattum paathu problem-nu solla mudiyadhu; eviction + DB load rendu serndhu yeruna dhaan issue.',
      ],
    },
  },

  'db-pool': {
    id: 'db-pool',
    name: 'Database Connection Pool',
    shortLabel: 'Agroal Pool',
    role: 'Managed PostgreSQL Connection Manifold',
    accentColor: '#06B6D4',
    relatedModuleId: 'lesson-09-db-pool',
    overview: {
      english:
        'Maintains a pre-warmed pool of reusable PostgreSQL connections (100 max in our lab) so login requests never pay TCP/auth handshake overhead.',
      tanglish:
        'Ovvoru request-kum pudhu DB connection open pannaama, already ready-ah irukkura connections collection-ai reuse pannura Agroal pool.',
    },
    howItWorks: {
      english:
        'Keycloak borrows an available connection (Blue), executes SQL, and releases it back (Green). If all 100 are Active (Red/Exhausted), new requests wait in `agroal_awaiting_count`.',
      tanglish:
        'Request vandha free connection eduthukkum (Active). Work mudinja thirumba pool-ku release pannum. 100-um busy aana pudhu requests awaiting queue-la wait pannum.',
    },
    healthyState: 'Active < 60 · Available > 40 · Awaiting = 0',
    unhealthyState: 'Active = 100 · Available = 0 · Awaiting > 0 (Pool Exhausted)',
    metrics: [
      {
        metricName: 'agroal_active_count / agroal_available_count / agroal_awaiting_count',
        metricType: 'Gauge',
        sourceCategory: 'Agroal Metrics',
        whatItMeasures: {
          english: 'Number of DB connections currently active, free in pool, and threads waiting for a connection.',
          tanglish: 'Currently DB-ku use aagura connections, free-ah irukkura connections, matrum connection-kaga wait pannura threads count.',
        },
        whyMonitor: {
          english: 'Pool exhaustion stalls authentication requests, spikes P95 latency, and cascades into 5xx timeouts.',
          tanglish: 'Pool full aana login requests wait panni timeout aagi 5xx errors varum.',
        },
        normalExample: 'Active = 25 · Available = 75 · Awaiting = 0',
        warningExample: 'Pool Utilization > 85% for 5m or Awaiting > 0',
        criticalExample: 'Available = 0 sustained · Awaiting = 30+',
        troubleshootingSteps: {
          english: [
            'Always include `agroal_awaiting_count` — threads can start queueing before available hits 0.',
            'Check slow SQL queries, long-running transactions, and DB CPU/I/O.',
            'Warning: Simply increasing pool size when DB is already saturated can overload PostgreSQL further.',
          ],
          tanglish: [
            'Dashboard-la `agroal_awaiting_count`-aiyum kandippa add pannunga.',
            'Slow SQL queries, long transactions, matrum DB CPU/I/O check pannunga.',
            'DB overload-ah irukkumbodhu pool size-ai increase pannina DB innum crash aagalam!',
          ],
        },
      },
    ],
    promql: {
      title: 'Agroal Connection Pool Utilization (%)',
      query: 'sum(agroal_active_count{job="keycloak"})\n/\n(\n  sum(agroal_active_count{job="keycloak"})\n  +\n  sum(agroal_available_count{job="keycloak"})\n) * 100',
      explanation: {
        english: 'Computes percentage of pooled database connections currently in use.',
        tanglish: 'Total pool capacity-la evlo percentage connections ippo active-ah use aagudhu-nu kaatum.',
      },
      sampleOutput: '80.0%',
    },
    troubleshooting: {
      english: [
        'Do not blindly raise max-pool-size without checking PostgreSQL connection capacity and query latency.',
      ],
      tanglish: [
        'Pool size increase pannuradhukku munnaadi database slow queries fix pannunga.',
      ],
    },
  },

  'postgres-db': {
    id: 'postgres-db',
    name: 'PostgreSQL Database',
    shortLabel: 'PostgreSQL DB',
    role: 'Shared Persistent Identity & Realm Store',
    accentColor: '#6366F1',
    relatedModuleId: 'lesson-09-db-pool',
    overview: {
      english:
        'Shared relational database storing user credentials, role mappings, realm configurations, clients, and persistent session metadata.',
      tanglish:
        'User details, passwords/credentials, roles, matrum realm configurations ellame store pannura shared PostgreSQL database.',
    },
    howItWorks: {
      english:
        'All 3 Keycloak instances read and write here via the Agroal connection pool. Slow queries or DB unavailability immediately degrade login latency and 5xx rates.',
      tanglish:
        'Ella Keycloak pods-um Agroal pool vazhiya indha DB-kitta dhaan pesum. DB slow aanalo down aanalo login slow aagum illa 503/500 varum.',
    },
    healthyState: 'Low query latency (< 15ms) · Healthy I/O & CPU',
    unhealthyState: 'Slow queries / lock contention / DB unreachable (5xx spike)',
    metrics: [
      {
        metricName: 'agroal_awaiting_count',
        metricType: 'Gauge',
        sourceCategory: 'Agroal Metrics',
        whatItMeasures: {
          english: 'Threads queued inside Keycloak waiting for a PostgreSQL connection to free up.',
          tanglish: 'PostgreSQL connection kidaikkama Keycloak-la wait pannura requests count.',
        },
        whyMonitor: {
          english: 'Downstream DB slowdowns manifest immediately as rising awaiting connections and P95 latency.',
          tanglish: 'DB slow aana udane awaiting count yerum, adhula irundhu DB problem-nu therinjikalam.',
        },
        normalExample: '0 awaiting threads',
        warningExample: '1–5 awaiting threads transiently',
        criticalExample: '30+ awaiting threads with 0 available',
        troubleshootingSteps: {
          english: [
            'Inspect pg_stat_activity for long-running queries or lock waits.',
            'Verify PostgreSQL CPU, disk IOPS, and network latency from Keycloak pods.',
          ],
          tanglish: [
            'PostgreSQL-la slow queries matrum long-running transactions irukka paaru.',
            'DB CPU, disk I/O matrum pod-to-DB network latency check pannunga.',
          ],
        },
      },
    ],
    promql: {
      title: 'Threads Awaiting DB Connections',
      query: 'sum(agroal_awaiting_count{job="keycloak"})',
      explanation: {
        english: 'Shows total requests stalled waiting for an available connection from Agroal.',
        tanglish: 'DB connection illama evlo requests queue-la wait pannudhu-nu kaatum.',
      },
      sampleOutput: '0 (Healthy) / 30 (Exhausted)',
    },
    troubleshooting: {
      english: [
        'If Keycloak P95 rises while JVM Heap & GC are normal, look straight at DB latency and Agroal awaiting count.',
      ],
      tanglish: [
        'JVM Heap & GC normal-ah irundhum login slow-na, DB latency matrum Agroal awaiting count check pannunga.',
      ],
    },
  },

  prometheus: {
    id: 'prometheus',
    name: 'Prometheus Monitoring Server',
    shortLabel: 'Prometheus',
    role: 'Time-Series Metrics Scraper & PromQL Engine',
    accentColor: '#F97316',
    relatedModuleId: 'lesson-13-promql-playground',
    overview: {
      english:
        'Periodically sends HTTP GET /metrics scrapes to every Keycloak instance, evaluates alerting thresholds, and powers PromQL queries.',
      tanglish:
        'Regular interval-la ella Keycloak pods-oda `/metrics` endpoint-ai scrape panni time-series data store pannura monitoring server.',
    },
    howItWorks: {
      english:
        'Pulls Counters, Gauges, and Histograms on a fixed scrape interval (e.g. 15s), generates `up` series automatically, and evaluates PromQL aggregations.',
      tanglish:
        'Pull model-la ovvoru 15s-kum metrics eduthu `up` status record pannum; Grafana indha Prometheus-kitta dhaan PromQL queries run pannum.',
    },
    healthyState: 'All targets UP · Scrape duration < 100ms',
    unhealthyState: 'Target scrape failing (up = 0) · High cardinality lag',
    metrics: [
      {
        metricName: 'up{job="keycloak"}',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Synthesized by Prometheus on every scrape: 1 if scrape succeeded, 0 if target failed.',
          tanglish: 'Prometheus scrape success aana 1, fail aana 0-nu generate pannura standard metric.',
        },
        whyMonitor: {
          english: 'First metric checked during any incident — confirms whether monitoring can reach the service.',
          tanglish: 'Incident vandha first check pannura metric — service reach aagudha-nu paakuradhukku.',
        },
        normalExample: '3 / 3 targets up = 1',
        warningExample: '2 / 3 targets up = 1',
        criticalExample: '0 / 3 targets up (total visibility loss or outage)',
        troubleshootingSteps: {
          english: [
            'Verify ServiceMonitor / scrape target endpoints and TLS/auth tokens.',
            'Remember histogram collection (`KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true`) adds metric cardinality overhead.',
          ],
          tanglish: [
            'Scrape config matrum network connectivity check pannunga.',
            'HTTP histograms enable pannina scrape size konjam adhigamaagum-nu nyabagam vachikonga.',
          ],
        },
      },
    ],
    promql: {
      title: 'Cluster Availability Ratio',
      query: 'avg(up{job="keycloak"}) * 100',
      explanation: {
        english: 'Returns percentage of Keycloak scrape targets currently reachable.',
        tanglish: 'Keycloak cluster targets-la evlo percentage reachable-ah irukku-nu kaatum.',
      },
      sampleOutput: '100% (3/3) or 66.7% (2/3)',
    },
    troubleshooting: {
      english: [
        'Use `rate()` on cumulative counters and `histogram_quantile()` on `_bucket` metrics.',
      ],
      tanglish: [
        'Counters-ku `rate()` use pannunga, histograms-ku `histogram_quantile()` use pannunga.',
      ],
    },
  },

  grafana: {
    id: 'grafana',
    name: 'Grafana Monitoring Dashboard',
    shortLabel: 'Grafana',
    role: '5-Section Production Observability Console',
    accentColor: '#A855F7',
    relatedModuleId: 'lesson-12-troubleshooting',
    overview: {
      english:
        'Visualizes Prometheus PromQL queries across 5 structured dashboards: Availability & Traffic, Performance, JVM & GC, Database, and Cluster & Cache.',
      tanglish:
        'Prometheus data-va 5 clear dashboards-ah (Availability, Performance, JVM & GC, Database, Cluster & Cache) visualize panni kaatura observability console.',
    },
    howItWorks: {
      english:
        'Combines correlated metrics side by side so engineers spot leading warning signs (heap rising, awaiting connections > 0) before customers face downtime.',
      tanglish:
        'Oru metric mattum paakama, ella metrics-aiyum correlate panni problem varradhukku munnaadiye warning identify panna help pannum.',
    },
    healthyState: 'All 5 dashboard sections green · No firing alerts',
    unhealthyState: 'Correlated anomalies (e.g. P95 3s + Heap 90% + GC 15%)',
    metrics: [
      {
        metricName: 'http_server_requests_seconds_bucket',
        metricType: 'Histogram',
        sourceCategory: 'Config-Dependent',
        whatItMeasures: {
          english: 'Cumulative request counts across latency buckets (`le`), enabling P50/P90/P95/P99 latency panels.',
          tanglish: 'Request latency buckets count pannum; idha vachu dhaan Grafana-la P95/P99 graphs varaiyrom.',
        },
        whyMonitor: {
          english: 'Averages hide tail latency; P95 and P99 reveal the slowest user login experiences.',
          tanglish: 'Average paatha slow requests hide aagidum; P95/P99 dhaan slow logins-ai kaatum.',
        },
        normalExample: 'P95 = 180ms · P99 = 350ms',
        warningExample: 'P95 > 1000ms for 5 minutes',
        criticalExample: 'P95 > 2500ms (user login noticeably slow)',
        troubleshootingSteps: {
          english: [
            'Confirm `KC_METRICS_ENABLED=true` and `KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true`.',
            'Correlate P95 spikes with JVM GC pause, CPU, and DB pool panels.',
          ],
          tanglish: [
            '`KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true` set pannirukka verify pannunga.',
            'P95 yeruna odane JVM GC, CPU, matrum DB pool panels kooda correlate pannunga.',
          ],
        },
        configNote: 'Requires KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true; increases monitoring overhead.',
      },
    ],
    promql: {
      title: 'HTTP P95 Latency (seconds)',
      query: 'histogram_quantile(\n  0.95,\n  sum by (le) (\n    rate(\n      http_server_requests_seconds_bucket{\n        job="keycloak"\n      }[5m]\n    )\n  )\n)',
      explanation: {
        english: 'Computes the 95th percentile request duration in seconds across all Keycloak pods.',
        tanglish: '95% login requests evlo seconds-kulla mudiyudhu-nu calculate pannum.',
      },
      sampleOutput: '0.24 s (240 ms)',
      caveat: 'Requires KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true.',
    },
    troubleshooting: {
      english: [
        'Start incident triage in order: `up` -> HTTP traffic -> P95 latency -> JVM/GC -> Agroal DB pool -> Cluster & Cache.',
      ],
      tanglish: [
        'Troubleshooting order: `up` -> HTTP volume -> P95 -> JVM/GC -> Agroal pool -> Cluster & Cache.',
      ],
    },
  },
};
