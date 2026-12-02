import { LessonSpec } from '../types/lab';

export const LESSONS: LessonSpec[] = [
  {
    id: 'lesson-01-architecture',
    number: '01',
    title: 'Keycloak Architecture',
    shortTitle: 'Architecture',
    difficulty: 'Beginner',
    focusNodeId: 'http-gateway',
    objective: {
      english:
        'Trace a live login request from Customer through Cloud Portal, Keycloak cluster, Database, and JWT Token Generation.',
      tanglish:
        'Customer login button click pannadhu lendhu Cloud Portal, Keycloak pods, Database, matrum Token generation varaikkum request epdi travel aagudhu-nu paapom.',
    },
    steps: {
      english: [
        'B2B, B2C, Admin, and Reseller users initiate login from the Cloud Management Portal.',
        'The HTTP Traffic Gateway routes the authentication request to a healthy Keycloak pod.',
        'Keycloak validates credentials and fetches user roles/permissions from Cache or PostgreSQL.',
        'Keycloak signs and returns an access/refresh token back to the Cloud Portal.',
      ],
      tanglish: [
        'B2B, B2C, Admin, matrum Reseller users Cloud Portal moolama login panranga.',
        'HTTP Gateway indha request-ai healthy Keycloak pod-ku route pannum.',
        'Keycloak credentials validate panni Cache illa PostgreSQL-la user roles fetch pannum.',
        'Final-ah JWT Token generate panni Cloud Portal-ku thirumba anuppum.',
      ],
    },
    practicalScenario: {
      english:
        '10,000 users attempt to log in simultaneously. If login feels slow, observability metrics pinpoint whether the bottleneck is at the Gateway, Keycloak JVM, Database Pool, or Cluster sync.',
      tanglish:
        '10,000 users ore time-la login panna try panranga. Login slow aana problem Gateway-la irukka, JVM-la irukka, illa Database-la irukka-nu metrics vachu dhaan kandupidippom.',
    },
    metrics: [
      {
        metricName: 'up / http_server_requests_seconds_count / agroal_active_count',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'End-to-end health across Availability, HTTP Volume, JVM, DB Pool, and Cluster.',
          tanglish: 'Availability, HTTP traffic, JVM memory, DB pool, matrum Cluster health ellame serndha full architecture visibility.',
        },
        whyMonitor: {
          english: 'Every hop in the login pipeline leaves a distinct metric signature when degraded.',
          tanglish: 'Login flow-la endha hop slow aanalum adhukkana metric-la udane symptom theriyum.',
        },
        normalExample: 'up=1 · P95 < 250ms · DB Active < 50%',
        warningExample: 'P95 > 1s or Heap > 85%',
        criticalExample: 'up=0 or 5xx > 2% or DB Available=0',
        troubleshootingSteps: {
          english: [
            'Check `up` first to verify scrape reachability.',
            'Inspect HTTP request volume and P95 latency.',
            'Correlate JVM Heap/GC and Agroal DB pool metrics.',
          ],
          tanglish: [
            'First `up` check pannunga.',
            'Aduthu HTTP traffic matrum P95 latency paaru.',
            'Apram JVM Heap/GC matrum DB Pool check pannunga.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'Cluster Health Overview',
        query: 'up{job="keycloak"}',
        explanation: {
          english: 'Baseline availability check across all running Keycloak pods in the architecture.',
          tanglish: 'Architecture-la ulla ella Keycloak pods-um metrics-ku respond pannudha-nu check pannum.',
        },
        sampleOutput: 'keycloak-1: 1, keycloak-2: 1, keycloak-3: 1',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Click "Trigger Login Request Flow" below and watch each stage illuminate in 3D.',
        'Click any 3D component in the flow to inspect its role and metrics.',
      ],
      tanglish: [
        'Keezha irukkura "Trigger Login Request Flow" button click panni 3D-la packet travel aaguradha paaru.',
      ],
    },
    quiz: {
      question: {
        english: 'During a Keycloak login request, why does Keycloak query PostgreSQL or Infinispan Cache?',
        tanglish: 'Login request varumbodhu Keycloak edhukku Database illa Cache check pannudhu?',
      },
      options: [
        'To render frontend CSS stylesheets',
        'To fetch user details, credentials, roles, and realm configuration before token generation',
        'To scrape Prometheus metrics',
        'To compile Java bytecode',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Keycloak verifies credentials and loads user details, roles, and realm settings before signing and issuing tokens.',
        tanglish: 'User credentials validate panni, user roles matrum realm details edutha apram dhaan Token generate panna mudiyum.',
      },
    },
  },

  {
    id: 'lesson-02-availability',
    number: '02',
    title: 'Availability Monitoring',
    shortTitle: 'Availability (up)',
    difficulty: 'Beginner',
    focusNodeId: 'keycloak-1',
    objective: {
      english:
        'Understand how Prometheus scrapes `/metrics` to generate `up`, and why `up = 0` on one pod does not mean full application downtime.',
      tanglish:
        'Prometheus `/metrics` scrape panni `up` metric epdi generate pannudhu, matrum oru pod `up = 0` aana full app down illa-ngradha purinjikuvom.',
    },
    steps: {
      english: [
        'Prometheus sends HTTP GET /metrics to each Keycloak pod on a regular scrape interval.',
        'If the scrape succeeds, Prometheus records `up = 1`; if it fails or times out, `up = 0`.',
        'With 3 pods running, shutting down 1 pod leaves 2/3 instances scrapeable — the app stays online at reduced capacity.',
        'Shut down a simulated pod below to watch its node turn red and trigger an alert.',
      ],
      tanglish: [
        'Prometheus regular interval-la ella Keycloak pods-kum HTTP GET /metrics request anuppum.',
        'Scrape success aana `up = 1`; fail aana `up = 0`.',
        '3 pods-la 1 pod down aanalum matha 2 pods login handle pannum, aana capacity 33% korayum.',
        'Keezha oru pod-ai shut down panni 3D-la red-ah maaruradhaiyum alert varradhaiyum paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Pod 3 enters CrashLoopBackOff. Prometheus reports `up{instance="keycloak-3"} = 0`, while Pods 1 and 2 remain `up = 1`.',
      tanglish:
        'Keycloak Pod 3 crash aagi CrashLoopBackOff-la irukku. Pod 1 & 2 `up = 1` irukkuradhala portal work aagum, aana Pod 3 `up = 0` alert varum.',
    },
    metrics: [
      {
        metricName: 'up',
        metricType: 'Gauge',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Synthesized scrape success gauge per target instance (1 = scrapeable, 0 = scrape failed).',
          tanglish: 'Ovvoru instance-oda `/metrics` scrape success (1) or failure (0) status.',
        },
        whyMonitor: {
          english: 'Fastest indicator of pod crashes, network isolation, or broken metrics endpoints.',
          tanglish: 'Pod crash, network issue, illa metrics endpoint failure-ai udane kandupidikka.',
        },
        normalExample: 'up = 1 on all 3 Keycloak pods',
        warningExample: 'Brief up = 0 during rolling pod restart',
        criticalExample: 'up = 0 for 1 minute (Critical Alert)',
        troubleshootingSteps: {
          english: [
            'Check Kubernetes pod running status & container restart count.',
            'Verify Keycloak process health and `/metrics` endpoint accessibility.',
            'Check Prometheus network connectivity and scrape auth configuration.',
          ],
          tanglish: [
            'Kubernetes pod running-ah matrum container restart aagudha check pannunga.',
            '`/metrics` endpoint accessible-ah matrum scrape config correct-ah irukka paaru.',
          ],
        },
        configNote: 'Important: `up = 1` only proves `/metrics` responded — always monitor HTTP 5xx and login checks separately.',
      },
    ],
    promql: [
      {
        title: 'Per-Instance Availability',
        query: 'up{job="keycloak"}',
        explanation: {
          english: 'Lists 1 or 0 for every scraped Keycloak pod.',
          tanglish: 'Ovvoru Keycloak pod-க்கும் 1 or 0 status kaatum.',
        },
        sampleOutput: 'kc-1: 1 | kc-2: 1 | kc-3: 0',
      },
      {
        title: 'Total Available Pods',
        query: 'sum(up{job="keycloak"})',
        explanation: {
          english: 'Counts total reachable Keycloak instances.',
          tanglish: 'Mothama ethana Keycloak pods reachable-ah irukku-nu count pannum.',
        },
        sampleOutput: '2 (out of 3)',
      },
    ],
    troubleshootingGuide: {
      english: [
        '1. Check Kubernetes pod status (`CrashLoopBackOff`, `OOMKilled`).',
        '2. Verify Prometheus ServiceMonitor target endpoints and TLS/auth.',
        '3. Remember: `up = 0` on 1 pod does NOT mean total app outage, and `up = 1` does NOT guarantee logins succeed.',
      ],
      tanglish: [
        '1. Pod status matrum restart count check pannunga.',
        '2. Scrape network & `/metrics` path check pannunga.',
        '3. `up = 1` na login confirm work aagudhu-nu artham illa — HTTP errors-aiyum monitor pannanum.',
      ],
    },
    quiz: {
      question: {
        english: 'If 1 out of 3 Keycloak pods shows `up = 0`, what does this actually mean?',
        tanglish: '3 pods-la 1 pod `up = 0` kaatina enna artham?',
      },
      options: [
        'The entire application is 100% down for all customers',
        'Prometheus cannot scrape that pod’s /metrics endpoint; the other 2 pods can still serve traffic at reduced capacity',
        'PostgreSQL has deleted all user records',
        'Java Garbage Collection has stopped working globally',
      ],
      correctIndex: 1,
      explanation: {
        english: '`up = 0` means Prometheus failed to scrape that specific instance. Remaining healthy pods still handle logins, though capacity is reduced.',
        tanglish: 'Andha oru pod-oda metrics endpoint scrape aagala-nu artham. Matha 2 pods traffic handle pannum, aana capacity korayum.',
      },
    },
  },

  {
    id: 'lesson-03-http-volume',
    number: '03',
    title: 'HTTP Request Volume',
    shortTitle: 'HTTP Volume',
    difficulty: 'Beginner',
    focusNodeId: 'http-gateway',
    objective: {
      english:
        'Learn how cumulative Counter metrics work and why `rate(...[5m])` turns monotonically increasing counts into actionable requests/second.',
      tanglish:
        'Counter metric epdi increment aagum matrum `rate(...[5m])` use panni epdi requests/sec calculate panrom-nu kathukuvom.',
    },
    steps: {
      english: [
        '`http_server_requests_seconds_count` is a cumulative Counter — it only goes up (100 -> 500 -> 900 -> 1500) until pod restart.',
        'Applying `rate(...[5m])` computes the per-second growth rate over the last 5 minutes.',
        'Wrapping with `sum(...)` aggregates request rates across all 3 Keycloak instances.',
        'Switch between Low, Normal, High, Spike, and Traffic Drop presets to observe particle flow and live rate graphs.',
      ],
      tanglish: [
        '`http_server_requests_seconds_count` oru cumulative Counter — pod start aanadhulendhu count kooditte pogum.',
        '`rate(...[5m])` last 5 minutes-la average requests per second calculate pannum.',
        '`sum(...)` ella Keycloak pods-oda request rate-aiyum add pannum.',
        'Traffic presets maathi 3D particles matrum live graph epdi maarudhu paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Normal cluster traffic is 450 req/sec (100 + 150 + 200 across 3 pods). Suddenly it drops to 20 req/sec — investigate whether it is an upstream portal/LB failure or genuine off-peak traffic.',
      tanglish:
        'Normal-ah 450 req/sec varum. Sudden-ah 20 req/sec-ah drop aana, udane Keycloak crash-nu mudivu pannaama portal/LB/network check pannanum.',
    },
    metrics: [
      {
        metricName: 'http_server_requests_seconds_count',
        metricType: 'Counter',
        sourceCategory: 'HTTP / Micrometer',
        whatItMeasures: {
          english: 'Total number of HTTP requests processed by Keycloak since container startup.',
          tanglish: 'Container start aanadhulendhu Keycloak process panna total HTTP requests count.',
        },
        whyMonitor: {
          english: 'Spots traffic surges (load/DDoS) and sudden drops (upstream outage or integration breakage).',
          tanglish: 'Traffic spike aana scaling venuma illa sudden drop aana integration/LB problem-ah-nu therinjikka.',
        },
        normalExample: '450 req/sec steady across 3 pods',
        warningExample: 'Unexpected 2x traffic spike or 50% drop',
        criticalExample: 'Traffic drops near 0 req/sec during business hours',
        troubleshootingSteps: {
          english: [
            'Do not immediately assume Keycloak crashed on a traffic drop — check real customer demand and upstream Cloud Portal.',
            'Verify Load Balancer health checks and DNS routing.',
          ],
          tanglish: [
            'Traffic koranja udane Keycloak failure-nu ninaikkaadheenga; real traffic-um koranjirukkalam.',
            'Load balancer matrum Cloud Portal integration check pannunga.',
          ],
        },
        configNote: 'Requires KC_METRICS_ENABLED=true.',
      },
    ],
    promql: [
      {
        title: 'Total HTTP Request Rate (req/s)',
        query: 'sum(\n  rate(\n    http_server_requests_seconds_count{\n      job="keycloak"\n    }[5m]\n  )\n)',
        explanation: {
          english: 'Computes per-second HTTP throughput across all Keycloak pods using a 5-minute rate window.',
          tanglish: 'Ella pods-layum last 5 minutes-la per second evlo requests vandhirukku-nu sum panni kaatum.',
        },
        sampleOutput: '450.0 req/s',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Always wrap Counter metrics in `rate()` or `increase()` — plotting raw counters just draws a staircase.',
        'Check upstream gateway & portal logs if request rate drops suddenly.',
      ],
      tanglish: [
        'Counter metric-ai eppovume `rate()` illa `increase()` pottu dhaan plot pannanum.',
      ],
    },
    quiz: {
      question: {
        english: 'Why do we wrap `http_server_requests_seconds_count` inside `rate(...[5m])` instead of graphing it raw?',
        tanglish: 'Raw counter-ai plot pannaama edhukku `rate(...[5m])` use panrom?',
      },
      options: [
        'Because raw counters only measure memory bytes',
        'Because it is a cumulative counter that keeps increasing; rate() calculates per-second traffic velocity',
        'Because rate() automatically fixes HTTP 500 errors',
        'Because Prometheus deletes counters every 5 minutes',
      ],
      correctIndex: 1,
      explanation: {
        english: 'A cumulative counter only grows over time; `rate()[5m]` converts it into average requests per second and handles counter resets on pod restarts.',
        tanglish: 'Cumulative counter increase aagitte irukkum; `rate()` dhaan adha requests/second velocity-ah maathum.',
      },
    },
  },

  {
    id: 'lesson-04-http-latency',
    number: '04',
    title: 'HTTP Request Latency',
    shortTitle: 'Latency (P95)',
    difficulty: 'Intermediate',
    focusNodeId: 'http-gateway',
    objective: {
      english:
        'Understand why averages mislead, how Histogram buckets measure tail latency, and how `histogram_quantile(0.95, ...)` exposes slow logins.',
      tanglish:
        'Average latency paatha enna problem miss aagum, matrum Histogram buckets moolama P95/P99 epdi slow logins-ai kaatum-nu paapom.',
    },
    steps: {
      english: [
        'A login request passes through Gateway -> Keycloak -> Database -> Token Generator -> Response.',
        'If 4 requests take 100–200ms and 1 request takes 2000ms, the average looks okay (590ms), hiding the 2-second pain.',
        'P95 = 500ms means 95% of requests complete in <= 500ms, while the slowest 5% exceed 500ms.',
        'Drag the Processing Delay slider to see particles slow down and watch P50/P90/P95/P99 diverge.',
      ],
      tanglish: [
        'Login request Gateway -> Keycloak -> DB -> Token Generator vazhiya pogum.',
        '5 requests-la onnu mattum 2000ms eduthaalum average kammiya theriyum — adhanala P95/P99 use panrom.',
        'P95 = 500ms na 95% requests 500ms-kulla mudiyudhu, meedhi 5% adha vida slow-ah irukku.',
        'Processing Delay slider drag panni particles slow aaguradhaiyum P95 spike aaguradhaiyum paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Normal P95 is 200ms. Today P95 climbs to 2500ms (2.5s) and customers complain login feels sluggish.',
      tanglish:
        'Normal P95 = 200ms. Ippo 2500ms aayirukku. Customer login slow-nu complaint varudhu — CPU, GC, DB, network ellam check pannanum.',
    },
    metrics: [
      {
        metricName: 'http_server_requests_seconds_bucket',
        metricType: 'Histogram',
        sourceCategory: 'Config-Dependent',
        whatItMeasures: {
          english: 'Cumulative request counts partitioned by upper latency bounds (`le` buckets).',
          tanglish: 'Ovvoru latency bucket (`le`) kulla evlo requests mudinjidhu-nu count pannum.',
        },
        whyMonitor: {
          english: 'Reveals tail latency (P95, P99) experienced by real users that averages hide.',
          tanglish: 'Average-la hide aagura slow login requests-ai P95/P99 moolama kandupidikka.',
        },
        normalExample: 'P50 = 90ms · P95 = 220ms · P99 = 390ms',
        warningExample: 'P95 > 1 second for 5 minutes',
        criticalExample: 'P95 > 2.5 seconds (severe login slowdown)',
        troubleshootingSteps: {
          english: [
            'Check Keycloak CPU usage and JVM GC pause durations.',
            'Inspect Database query latency and Agroal connection pool.',
            'Check network latency and any external Identity Provider (IdP) latency.',
          ],
          tanglish: [
            'Keycloak CPU matrum JVM GC pause check pannunga.',
            'Database query latency matrum Agroal DB pool check pannunga.',
            'Network latency matrum external IdP irundha adhoda response time check pannunga.',
          ],
        },
        configNote: 'Requires KC_METRICS_ENABLED=true AND KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true (increases monitoring overhead).',
      },
    ],
    promql: [
      {
        title: 'HTTP P95 Latency (seconds)',
        query: 'histogram_quantile(\n  0.95,\n  sum by (le) (\n    rate(\n      http_server_requests_seconds_bucket{\n        job="keycloak"\n      }[5m]\n    )\n  )\n)',
        explanation: {
          english: 'Aggregates histogram buckets by `le` across pods and estimates the 95th percentile duration in seconds.',
          tanglish: '`sum by (le)` buckets-ai combine panni 0.95 (95th percentile) latency seconds-la calculate pannum.',
        },
        sampleOutput: '0.80 s (800 ms)',
        caveat: 'Will return empty data unless KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true is configured.',
      },
    ],
    troubleshootingGuide: {
      english: [
        'High P95 does not automatically mean Keycloak code is slow — downstream PostgreSQL or network latency can cause it.',
        'Always pair `sum by (le)` with `histogram_quantile()` so buckets from all pods combine properly.',
      ],
      tanglish: [
        'P95 yeruna Keycloak mattum kaaranam illa; DB slow-ah irundhaalum P95 yerum.',
      ],
    },
    accuracyWarning: {
      english: 'Requires `KC_METRICS_ENABLED=true` and `KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true`. Enabling histograms adds cardinality/CPU overhead.',
      tanglish: 'Indha metric varanum-na `KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true` enable pannanum; idhu konjam monitoring overhead koottum.',
    },
    quiz: {
      question: {
        english: 'Which Keycloak configuration flag is mandatory for `http_server_requests_seconds_bucket` (P95) to be exported?',
        tanglish: '`http_server_requests_seconds_bucket` metric export aaga endha Keycloak config mukkiyam?',
      },
      options: [
        'KC_CACHE=local',
        'KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true',
        'KC_DB=dev-mem',
        'KC_LOG_LEVEL=debug',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Without `KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true` (alongside `KC_METRICS_ENABLED=true`), histogram buckets are not emitted and P95 queries fail.',
        tanglish: '`KC_HTTP_METRICS_HISTOGRAMS_ENABLED=true` set pannala-na histogram buckets export aagadhu, P95 query work aagadhu.',
      },
    },
  },

  {
    id: 'lesson-05-http-5xx',
    number: '05',
    title: 'HTTP 5xx Errors',
    shortTitle: 'HTTP 5xx Errors',
    difficulty: 'Intermediate',
    focusNodeId: 'http-gateway',
    objective: {
      english:
        'Filter `http_server_requests_seconds_count` for `outcome="SERVER_ERROR"`, compute error percentage, and distinguish 4xx client errors from 5xx server errors.',
      tanglish:
        '`outcome="SERVER_ERROR"` filter panni 5xx error percentage calculate panradhum, 4xx vs 5xx difference-um paapom.',
    },
    steps: {
      english: [
        '4xx codes (400, 401, 403, 404, 429) indicate client/auth issues (wrong password, unauthorized, rate-limited).',
        '5xx codes (500, 502, 503, 504) indicate server-side failures inside Keycloak, its DB, or gateway.',
        'Calculate Error % = (5xx rate / total request rate) * 100. Example: 50/sec out of 1000/sec = 5%.',
        'Simulate Database Unavailable or Internal Server Error below to watch red error particles surge.',
      ],
      tanglish: [
        '4xx (401/403/429) client side error — thappana password illa rate limit.',
        '5xx (500/502/503/504) server side failure — Keycloak crash, DB connect aagala, illa timeout.',
        'Error % = (5xx rate / total rate) * 100. 5% error rate na udane investigate pannanum.',
        'Keezha DB Unavailable or Internal Error simulate panni red particles surge aaguradha paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Users click Login, Keycloak cannot reach PostgreSQL, and HTTP 500/503 responses jump to 5% of all requests.',
      tanglish:
        'Users login try pannumbodhu Keycloak DB connect panna mudiyala — HTTP 500/503 errors 5% aayiduchu.',
    },
    metrics: [
      {
        metricName: 'http_server_requests_seconds_count{outcome="SERVER_ERROR"}',
        metricType: 'Counter',
        sourceCategory: 'HTTP / Micrometer',
        whatItMeasures: {
          english: 'Count of HTTP responses resulting in 5xx server-side errors.',
          tanglish: 'Server-side 5xx errors evlo vandhirukku-nu count pannum.',
        },
        whyMonitor: {
          english: 'Directly reflects failed logins and broken authentication flows affecting end users.',
          tanglish: 'End users-ku login fail aagudha-nu direct-ah kaatura metric.',
        },
        normalExample: '0% – 0.1% server errors',
        warningExample: '0.5% – 2% server errors',
        criticalExample: '> 2% for 5 minutes (Critical Alert)',
        troubleshootingSteps: {
          english: [
            'Check Keycloak application logs for stack traces.',
            'Verify PostgreSQL connectivity and Agroal pool saturation.',
            'Check pod CPU, memory, and cluster communication; monitor 401/403/429 separately.',
          ],
          tanglish: [
            'Keycloak logs-la exception stack trace irukka paaru.',
            'Database connectivity matrum DB pool saturation check pannunga.',
            '401, 403, 429 errors-aiyum thaniya monitor pannunga.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'HTTP 5xx Server Error Rate (req/s)',
        query: 'sum(\n  rate(\n    http_server_requests_seconds_count{\n      job="keycloak",\n      outcome="SERVER_ERROR"\n    }[5m]\n  )\n)',
        explanation: {
          english: 'Calculates server-error responses per second over the last 5 minutes.',
          tanglish: 'Last 5 minutes-la per second evlo 5xx errors varudhu-nu calculate pannum.',
        },
        sampleOutput: '50.0 err/s (5% of 1000 req/s)',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Never rely on 5xx alone — spikes in 401/403 or 429 can indicate broken client integrations or brute-force attacks.',
      ],
      tanglish: [
        '5xx mattum paakama 401, 403, 429 metrics-aiyum koodave monitor pannunga.',
      ],
    },
    quiz: {
      question: {
        english: 'A client sends an invalid token and gets HTTP 401. Does this show up under `outcome="SERVER_ERROR"`?',
        tanglish: 'Oru user wrong credentials anuppi HTTP 401 vandha, adhu `outcome="SERVER_ERROR"`-la varuma?',
      },
      options: [
        'Yes, all non-200 codes are SERVER_ERROR',
        'No, 401 is a 4xx client error; SERVER_ERROR tracks 5xx server-side failures',
        'Only if PostgreSQL is offline',
        'Only when GC overhead > 10%',
      ],
      correctIndex: 1,
      explanation: {
        english: 'HTTP 401 is a 4xx client/authentication error. `outcome="SERVER_ERROR"` captures 5xx responses (500, 502, 503, 504).',
        tanglish: '401 client-side error. `SERVER_ERROR` 5xx server failures (500/502/503/504) mattum dhaan count pannum.',
      },
    },
  },

  {
    id: 'lesson-06-jvm-memory',
    number: '06',
    title: 'JVM Memory',
    shortTitle: 'JVM Memory',
    difficulty: 'Intermediate',
    focusNodeId: 'jvm-memory',
    objective: {
      english:
        'Explore Heap vs Non-Heap memory, visualize Used/Free/Max Heap, and understand why cluster-wide sums can hide a single pod at 95% heap.',
      tanglish:
        'JVM Heap vs Non-Heap purinjikittu, Used/Free/Max Heap tank-ai control panni, individual pod monitoring en mukkiyam-nu paapom.',
    },
    steps: {
      english: [
        'Keycloak runs on the Java Virtual Machine (JVM). Objects like User, Session, Token, and Cache live in the Heap.',
        'Non-Heap stores class metadata (Metaspace) and compiled code cache.',
        '80% Heap (e.g. 3.2 GB / 4.0 GB) is a watch point; sustained > 85–90% signals memory pressure or a leak.',
        'Drag the Heap Allocation slider or toggle Simulate Memory Leak to watch the 3D tank rise.',
      ],
      tanglish: [
        'Keycloak Java-la run aagudhu. User, Session, Token, Cache objects Heap memory-la allocate aagum.',
        'Non-Heap-la class metadata & code cache irukkum.',
        '80% Heap udane danger illa, aana continuous-ah 85–90% mela pona memory leak or session overload irukku.',
        'Slider drag panni 3D JVM tank-la memory level yeruradhaiyum percentage gauge-um paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Pod 1 is at 40% heap, Pod 2 at 45%, and Pod 3 at 95%. Aggregate cluster utilization reads ~60%, masking that Pod 3 is seconds away from OutOfMemoryError.',
      tanglish:
        'Pod 1 = 40%, Pod 2 = 45%, Pod 3 = 95%. Cluster aggregate 60% kaatinaalum Pod 3 danger zone-la irukku — adhanala per-pod alert mukkiyam.',
    },
    metrics: [
      {
        metricName: 'jvm_memory_used_bytes / jvm_memory_max_bytes',
        metricType: 'Gauge',
        sourceCategory: 'JVM Metrics',
        whatItMeasures: {
          english: 'Current used bytes vs configured maximum bytes for JVM Heap and Non-Heap regions.',
          tanglish: 'JVM Heap matrum Non-Heap areas ippo evlo bytes use pannudhu vs maximum capacity.',
        },
        whyMonitor: {
          english: 'Predicts GC thrashing and OutOfMemoryError pod crashes before authentication fails.',
          tanglish: 'GC thrashing matrum OOMKilled pod crash varradhukku munnaadiye warning kidaikka.',
        },
        normalExample: 'Used = 2.0 GB / Max = 4.0 GB (50%)',
        warningExample: '> 85% sustained for 10 minutes',
        criticalExample: '> 92% sustained + rising GC pauses',
        troubleshootingSteps: {
          english: [
            'Check per-pod heap usage (not just cluster sum).',
            'Inspect active user sessions, cache sizing, and allocation rate.',
            'Verify `jvm_memory_max_bytes` vs `base_memory_maxHeap_bytes` in your Keycloak version.',
          ],
          tanglish: [
            'Individual pod heap utilization check pannunga.',
            'Active sessions, cache size, matrum memory leak irukka inspect pannunga.',
          ],
        },
        configNote: 'Some Keycloak configurations expose `base_memory_maxHeap_bytes` instead of `jvm_memory_max_bytes`. Always compare metrics from the same scope.',
      },
    ],
    promql: [
      {
        title: 'Cluster Heap Utilization (%)',
        query: 'sum(jvm_memory_used_bytes{job="keycloak", area="heap"})\n/\nsum(jvm_memory_max_bytes{job="keycloak", area="heap"}) * 100',
        explanation: {
          english: 'Computes overall heap utilization percentage across matching pods.',
          tanglish: 'Used heap / Max heap * 100 panni overall heap percentage kaatum.',
        },
        sampleOutput: '80.0%',
        caveat: 'Verify `jvm_memory_max_bytes` exists in your `/metrics` endpoint (vs `base_memory_maxHeap_bytes`).',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Always create both aggregate and per-instance (`by (instance)`) heap panels in Grafana.',
      ],
      tanglish: [
        'Grafana-la aggregate heap koodave per-pod heap graph-um kandippa vaikkanum.',
      ],
    },
    accuracyWarning: {
      english: 'Verify whether your Keycloak version exports `jvm_memory_max_bytes` or `base_memory_maxHeap_bytes`, and keep numerator/denominator in the same scope.',
      tanglish: 'Unga Keycloak version-la `jvm_memory_max_bytes` irukka illa `base_memory_maxHeap_bytes` irukka-nu `/metrics`-la verify pannunga.',
    },
    quiz: {
      question: {
        english: 'Pod 1 uses 40% heap, Pod 2 uses 45%, and Pod 3 uses 95%. What danger occurs if you only alert on cluster-wide `sum(used) / sum(max)`?',
        tanglish: 'Pod 3 95% heap-la irukkumbodhu cluster average mattum paatha enna problem varum?',
      },
      options: [
        'Prometheus stops scraping all pods',
        'Cluster average (~60%) looks healthy and hides Pod 3’s imminent OOM crash',
        'Heap automatically expands to 100 GB',
        'Database connections drop to zero',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Cluster aggregation masks single-pod exhaustion (~60% looks fine while Pod 3 is at 95%). Per-pod monitoring is mandatory.',
        tanglish: 'Aggregate average ~60% safe-ah kaati Pod 3 95% danger-la irukkuradha maraichidum. Per-pod monitoring mandatory.',
      },
    },
  },

  {
    id: 'lesson-07-gc-pause',
    number: '07',
    title: 'Garbage Collection',
    shortTitle: 'GC Pause',
    difficulty: 'Advanced',
    focusNodeId: 'gc-engine',
    objective: {
      english:
        'Visualize object allocation, reference release, and GC reclamation in 3D, and compute average GC pause duration using `sum / count`.',
      tanglish:
        'Objects create aagi unused aaguradhaum, GC robot adha reclaim panradhaiyum 3D-la paathu, average GC pause calculate pannuvom.',
    },
    steps: {
      english: [
        'Every login creates User, Session, and Token objects on the JVM Heap.',
        'Once the response finishes, references are released and objects become eligible for reclamation.',
        'The Garbage Collector identifies unused objects and frees heap space; certain phases pause application threads.',
        'Use the interactive buttons below to Create Objects, Release References, Trigger GC, and vary Allocation Rate.',
      ],
      tanglish: [
        'Ovvoru login request-um User, Session, Token objects Heap-la create pannum.',
        'Request mudinja apram unused objects-ai GC identify panni memory reclaim pannum.',
        'GC work pannumbodhu sila phases-la application threads pause aagi latency koottum.',
        'Keezha Create Objects, Release References, Trigger GC buttons use panni live behavior paaru.',
      ],
    },
    practicalScenario: {
      english:
        'A 200ms GC pause stalls affected request threads; if `rate(jvm_gc_pause_seconds_sum[5m]) = 0.02`, ~2% of wall-clock time is accumulating as GC pauses.',
      tanglish:
        '200ms GC pause vandha login delay aagum. `rate(sum[5m]) = 0.02` na ~2% wall-clock time GC pause-la pogudhu-nu artham.',
    },
    metrics: [
      {
        metricName: 'jvm_gc_pause_seconds_sum & jvm_gc_pause_seconds_count',
        metricType: 'Counter',
        sourceCategory: 'JVM Metrics',
        whatItMeasures: {
          english: 'Cumulative pause seconds (`_sum`) and total GC pause events (`_count`).',
          tanglish: 'Total GC pause seconds (`_sum`) matrum GC run aana count (`_count`).',
        },
        whyMonitor: {
          english: 'Long or frequent GC pauses directly cause HTTP P95/P99 latency spikes.',
          tanglish: 'GC pause adhigamaana customer login P95 latency udane jump aagum.',
        },
        normalExample: 'rate(sum[5m]) <= 0.02 · Avg pause < 40ms',
        warningExample: 'Avg pause > 150ms or rate(sum[5m]) > 0.05',
        criticalExample: 'Avg pause > 500ms causing login timeouts',
        troubleshootingSteps: {
          english: [
            'Check heap usage, GC frequency, and object allocation rate.',
            'Inspect GC logs and verify JVM heap sizing (-Xms / -Xmx).',
            'Remember: Not every GC operation pauses all application threads.',
          ],
          tanglish: [
            'Heap usage, GC frequency, matrum allocation rate check pannunga.',
            'GC logs inspect panni memory leak irukka paaru.',
            'Ella GC operation-um full app-ai pause pannadhu — collector type-ai depend pannum.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'GC Pause Seconds Accumulated per Second',
        query: 'sum(rate(jvm_gc_pause_seconds_sum{job="keycloak"}[5m]))',
        explanation: {
          english: 'Measures how many seconds of GC pause accumulate per wall-clock second (0.02 ~ 2%).',
          tanglish: 'Per second-ku evlo seconds GC pause accumulate aagudhu-nu kaatum (0.02 ~ 2%).',
        },
        sampleOutput: '0.02 s/s (~2%)',
      },
      {
        title: 'Average GC Pause Duration (sum / count)',
        query: 'sum(rate(jvm_gc_pause_seconds_sum{job="keycloak"}[5m]))\n/\nsum(rate(jvm_gc_pause_seconds_count{job="keycloak"}[5m]))',
        explanation: {
          english: 'Divides total pause time rate by pause event count rate to estimate average pause length.',
          tanglish: 'Total pause time-ai pause count-ala divide panni oru GC pause average duration calculate pannum.',
        },
        sampleOutput: '0.048 s (48 ms)',
      },
    ],
    troubleshootingGuide: {
      english: [
        '`jvm_gc_pause_seconds_sum` alone does not tell pause frequency or average length — always divide by `_count` rate.',
      ],
      tanglish: [
        '`_sum` mattum paatha average pause theriyadhu — `_count`-ala divide pannanum.',
      ],
    },
    quiz: {
      question: {
        english: 'How do you calculate the average duration of each GC pause in PromQL?',
        tanglish: 'PromQL-la average GC pause duration epdi calculate pannuvom?',
      },
      options: [
        'Multiply jvm_gc_pause_seconds_sum by 100',
        'Divide rate(jvm_gc_pause_seconds_sum[5m]) by rate(jvm_gc_pause_seconds_count[5m])',
        'Subtract jvm_memory_used_bytes from jvm_gc_pause_seconds_sum',
        'Use up{job="keycloak"}',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Dividing the rate of total pause seconds by the rate of pause count yields the average seconds per GC pause.',
        tanglish: '`sum` rate-ai `count` rate-ala divide pannina average GC pause duration kidaikkum.',
      },
    },
  },

  {
    id: 'lesson-08-gc-overhead',
    number: '08',
    title: 'GC Overhead',
    shortTitle: 'GC Overhead',
    difficulty: 'Advanced',
    focusNodeId: 'gc-engine',
    objective: {
      english:
        'Distinguish GC Pause Time (thread stall duration) from GC Overhead (share of CPU/execution resources consumed by GC work).',
      tanglish:
        'GC Pause Time-kum GC Overhead-kum ulla difference purinjikittu, GC overhead adhigamaana throughput epdi drop aagudhu-nu paapom.',
    },
    steps: {
      english: [
        'Out of 100 seconds of CPU/execution budget, if GC spends 15s and application logic gets 85s, GC overhead is ~15%.',
        'GC Pause Time measures how long threads freeze; GC Overhead measures how much resource GC steals from real work.',
        'Thresholds like `GC Overhead > 10% for 5 min` serve as investigation triggers, not universal laws.',
        'Drag the GC Activity slider below to see the 3D CPU Allocation Machine shift budget away from Application Work.',
      ],
      tanglish: [
        '100 seconds execution-la 15 seconds GC work-ku pona, Application work-ku 85 seconds dhaan kidaikkum (GC overhead = 15%).',
        'GC overhead 10% mela continuous-ah pona application throughput romba korayum.',
        'Slider-ai kootti 3D CPU Allocation Machine-la GC vs App work split maaruradha paaru.',
      ],
    },
    practicalScenario: {
      english:
        'GC Overhead reaches 15% while Heap sits near 90%. Keycloak spends massive CPU cycles collecting short-lived garbage, choking login throughput.',
      tanglish:
        'GC Overhead 15% matrum Heap 90% reach aana CPU full-ah memory clean pannave spend aagum; login requests queue aagum.',
    },
    metrics: [
      {
        metricName: 'jvm_gc_overhead',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Config-Dependent',
        whatItMeasures: {
          english: 'Fraction/percentage of CPU/execution resources spent on Garbage Collection.',
          tanglish: 'Application resources-la evlo percentage Garbage Collection work-ku spend aagudhu-nu kaatum.',
        },
        whyMonitor: {
          english: 'Reveals severe GC thrashing that reduces throughput even before full OOM crashes occur.',
          tanglish: 'OOM crash varradhukku munnaadiye GC thrashing throughput-ai affect pannudha-nu therinjikka.',
        },
        normalExample: 'GC Overhead < 3%',
        warningExample: '> 10% for 5 minutes (investigation starting threshold)',
        criticalExample: '> 15% sustained (severe throughput loss)',
        troubleshootingSteps: {
          english: [
            'Verify whether `jvm_gc_overhead` is exposed by your exporter and check its exact unit (0–1 vs 0–100) in `/metrics`.',
            'Investigate high object allocation, insufficient heap (-Xmx), memory leaks, or oversized caches.',
          ],
          tanglish: [
            'First `/metrics` output-la `jvm_gc_overhead` export aagudha & adhoda unit enna-nu verify pannunga.',
            'High allocation, insufficient heap, illa memory leak irukka-nu investigate pannunga.',
          ],
        },
        configNote: 'Caution: `jvm_gc_overhead` is NOT a universal standard metric across all Keycloak versions/exporters. Always verify `/metrics`.',
      },
    ],
    promql: [
      {
        title: 'GC Overhead Percentage (Verify Exporter)',
        query: 'jvm_gc_overhead{job="keycloak"} * 100',
        explanation: {
          english: 'If exported as a 0–1 ratio by Micrometer, multiplying by 100 converts it to a percentage.',
          tanglish: 'Exporter 0–1 ratio-la kudutha * 100 panni percentage-ah paakalam (unit `/metrics`-la verify pannunga).',
        },
        sampleOutput: '15.0% (Warning > 10%)',
        caveat: 'Verify `jvm_gc_overhead` existence and unit in `/metrics` before creating production alerts.',
      },
    ],
    troubleshootingGuide: {
      english: [
        '10% for 5 minutes is an example starting threshold — tune it using load tests and SLOs.',
      ],
      tanglish: [
        '10% oru starting threshold mattum dhaan; load test panni unga app-ku yetha maari tune pannanum.',
      ],
    },
    accuracyWarning: {
      english: '`jvm_gc_overhead` is not present in every Keycloak version or JVM exporter. Check `/metrics` HELP lines and units.',
      tanglish: '`jvm_gc_overhead` ella Keycloak versions-layum irukkadhu — `/metrics` output-la confirm pannunga.',
    },
    quiz: {
      question: {
        english: 'What is the key conceptual difference between GC Pause Time and GC Overhead?',
        tanglish: 'GC Pause Time-kum GC Overhead-kum enna mukkiyamana difference?',
      },
      options: [
        'They are identical metrics with different names',
        'GC Pause Time measures thread pause duration; GC Overhead measures CPU/time share consumed by GC work',
        'GC Overhead only applies to PostgreSQL',
        'GC Pause Time measures network bandwidth',
      ],
      correctIndex: 1,
      explanation: {
        english: 'GC Pause Time measures how long application threads are paused; GC Overhead measures the proportion of CPU/execution resources spent on GC.',
        tanglish: 'GC Pause Time application threads evlo neram pause aagudhu-nu sollum; GC Overhead GC-ku evlo CPU/time resources pogudhu-nu sollum.',
      },
    },
  },

  {
    id: 'lesson-09-db-pool',
    number: '09',
    title: 'Database Connection Pool',
    shortTitle: 'DB Pool (Agroal)',
    difficulty: 'Intermediate',
    focusNodeId: 'db-pool',
    objective: {
      english:
        'Interact with a 100-slot Agroal Connection Pool in 3D, observe Active vs Available vs Awaiting connections, and learn why enlarging the pool can backfire.',
      tanglish:
        '100 connections konda Agroal DB Pool-ai 3D-la control panni, Active, Available, Awaiting metrics matrum pool exhaustion epdi nadakkudhu-nu paapom.',
    },
    steps: {
      english: [
        'Opening a fresh TCP + TLS + PostgreSQL connection per login is too slow, so Keycloak reuses a pool of 100 pre-warmed connections.',
        'Green pins = Available (`agroal_available_count`), Blue pins = Active (`agroal_active_count`), Red = Exhausted.',
        'When Active hits 100 and Available hits 0, incoming requests stack in `agroal_awaiting_count`, spiking latency and timeouts.',
        'Increase Concurrent Requests or Query Time below to trigger pool saturation and watch the waiting queue grow.',
      ],
      tanglish: [
        'Ovvoru login-kum pudhu DB connection open panna slow aagum; adhanala Agroal Connection Pool connections-ai reuse pannum.',
        'Green = Available, Blue = Active, Red = Exhausted. 100-um busy aana pudhu requests awaiting queue-la wait pannum.',
        'Concurrent Requests or Query Time kootti 100-slot pool full aaguradhaiyum queue grow aaguradhaiyum paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Max = 100, Active = 100, Available = 0, Awaiting = 30. Logins take 2+ seconds and time out. Warning: raising pool size to 300 if PostgreSQL is already CPU-saturated will crash the DB faster.',
      tanglish:
        'Active = 100, Available = 0, Awaiting = 30. DB-ye overload-ah irundha pool size increase pannuradhu DB-ai innum slow aakkum — slow SQL queries fix pannanum.',
    },
    metrics: [
      {
        metricName: 'agroal_active_count / agroal_available_count / agroal_awaiting_count',
        metricType: 'Gauge',
        sourceCategory: 'Agroal Metrics',
        whatItMeasures: {
          english: 'Active DB connections in use, free connections in pool, and threads waiting for a connection.',
          tanglish: 'Use-la irukkura connections, free connections, matrum wait pannura threads count.',
        },
        whyMonitor: {
          english: 'Detects pool exhaustion and slow PostgreSQL queries before 5xx timeouts cascade.',
          tanglish: 'Connection exhaustion matrum slow SQL queries-ai 5xx timeout varradhukku munnaadiye pidikka.',
        },
        normalExample: 'Active = 20 · Available = 80 · Awaiting = 0',
        warningExample: 'Utilization > 85% for 5m or Awaiting > 0',
        criticalExample: 'Available = 0 sustained · Awaiting = 30',
        troubleshootingSteps: {
          english: [
            'Always monitor `agroal_awaiting_count` alongside active and available — waiting can start before available hits 0.',
            'Inspect slow SQL queries, long-running transactions, and DB CPU/I/O.',
            'Review pool config only after confirming PostgreSQL can handle higher concurrency.',
          ],
          tanglish: [
            '`agroal_awaiting_count`-aiyum dashboard-la add pannunga.',
            'Slow SQL queries, long transactions, matrum DB CPU/I/O check pannunga.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'Agroal Connection Pool Utilization (%)',
        query: 'sum(agroal_active_count{job="keycloak"})\n/\n(\n  sum(agroal_active_count{job="keycloak"})\n  +\n  sum(agroal_available_count{job="keycloak"})\n) * 100',
        explanation: {
          english: 'Calculates active percentage of total pooled connections.',
          tanglish: 'Active / (Active + Available) * 100 panni pool utilization % kaatum.',
        },
        sampleOutput: '80.0%',
      },
      {
        title: 'Requests Waiting for DB Connection',
        query: 'sum(agroal_awaiting_count{job="keycloak"})',
        explanation: {
          english: 'Shows queued requests blocked waiting for a free database connection.',
          tanglish: 'Free DB connection illama evlo requests wait pannudhu-nu kaatum.',
        },
        sampleOutput: '30 (Pool Exhausted)',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Increasing connection pool size is NOT a silver bullet — if PostgreSQL cannot serve 100 concurrent queries, 200 connections will overload it further.',
      ],
      tanglish: [
        'Pool size increase pannina problem solve aagidum-nu ninaikkaadheenga; DB slow-na query optimize pannanum.',
      ],
    },
    quiz: {
      question: {
        english: 'If `agroal_active_count = 100`, `agroal_available_count = 0`, and PostgreSQL CPU is at 98%, what is the worst first fix?',
        tanglish: 'DB Pool 100/100 full aagi PostgreSQL CPU 98% irukkumbodhu edhu thappana mudivu?',
      },
      options: [
        'Inspect slow SQL queries and long-running transactions',
        'Blindly double the Keycloak DB pool size to 200 without tuning PostgreSQL',
        'Monitor agroal_awaiting_count',
        'Check DB disk I/O and lock contention',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Doubling the pool when PostgreSQL is already overloaded sends even more concurrent queries to a struggling database, worsening latency.',
        tanglish: 'PostgreSQL already 98% CPU-la irukkumbodhu pool size double panna DB innum overload aagi crash aagum.',
      },
    },
  },

  {
    id: 'lesson-10-cluster-health',
    number: '10',
    title: 'Cluster Health',
    shortTitle: 'Cluster Health',
    difficulty: 'Intermediate',
    focusNodeId: 'cluster-network',
    objective: {
      english:
        'Simulate pod crashes, network partitions, and node recovery across a 3-node Keycloak cluster and inspect distributed cache/capacity impact.',
      tanglish:
        '3-node Keycloak cluster-la pod crash, network disconnect, matrum recovery simulate panni capacity & cache sync impact paapom.',
    },
    steps: {
      english: [
        'Production Keycloak runs as a cluster (Expected Cluster Size = 3) connected via Infinispan/JGroups.',
        'When a pod crashes or a network partition occurs, Actual Cluster Size drops from 3 to 2.',
        'Remaining 2 pods receive 50% more traffic each, raising CPU and P95 latency while risking cache synchronization gaps.',
        'Trigger Pod Crash, Network Disconnect, or Recover Node below.',
      ],
      tanglish: [
        'Production-la 3 Keycloak nodes Infinispan/JGroups vazhiya cluster-ah run aagum.',
        'Oru pod crash aanalo network disconnect aanalo Actual Cluster Size 3-lendhu 2 aagum.',
        'Meedhi 2 pods-ku traffic adhigama poyi CPU & latency yerum, cache sync problem varalam.',
        'Keezha Pod Crash / Network Disconnect / Recover buttons click panni 3D cluster reaction paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Expected Cluster Size = 3, Actual = 2. Pod 3 shows CrashLoopBackOff; Pods 1 & 2 handle all logins with elevated CPU.',
      tanglish:
        'Expected = 3, Actual = 2. Pod 3 CrashLoopBackOff-la irukku; Pod 1 & 2 full load edukkudhu.',
    },
    metrics: [
      {
        metricName: 'vendor_cluster_size',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Vendor-Specific',
        whatItMeasures: {
          english: 'Active cluster member count observed by Keycloak/Infinispan.',
          tanglish: 'Keycloak cluster-la currently participate pannura nodes count.',
        },
        whyMonitor: {
          english: 'Detects split-brain network partitions, discovery failures, or silent node dropouts.',
          tanglish: 'Split-brain network issue, discovery failure, illa pod dropout-ai kandupidikka.',
        },
        normalExample: 'Expected = 3 · Actual = 3',
        warningExample: 'Brief membership change during rolling restart',
        criticalExample: 'Actual Cluster Size < Expected (e.g. 2 < 3)',
        troubleshootingSteps: {
          english: [
            'Check Kubernetes pod status & restart counts.',
            'Inspect Keycloak logs for JGroups/Infinispan errors.',
            'Verify cluster discovery (KUBE_PING / DNS_PING) and inter-pod networking.',
          ],
          tanglish: [
            'Pod status & restart count check pannunga.',
            'Logs-la Infinispan / JGroups errors irukka paaru.',
            'Cluster discovery matrum pod-to-pod network check pannunga.',
          ],
        },
        configNote: '`vendor_cluster_size` is vendor/exporter-dependent. Verify exact metric names in your `/metrics` output.',
      },
    ],
    promql: [
      {
        title: 'Keycloak Cluster Size (Vendor Metric)',
        query: 'vendor_cluster_size{job="keycloak"}',
        explanation: {
          english: 'Reports cluster member count per node (verify exact label/metric name in your `/metrics`).',
          tanglish: 'Cluster-la ethana nodes irukku-nu kaatum (exact metric name `/metrics`-la verify pannunga).',
        },
        sampleOutput: '3 (Healthy) / 2 (Degraded)',
        caveat: 'Not a universal standard metric across all Keycloak distributions.',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Do not hardcode vendor metric names in alerts without checking `/metrics` on your exact Keycloak version.',
      ],
      tanglish: [
        'Vendor metric names-ai blind-ah use pannaama `/metrics`-la check panni alert podunga.',
      ],
    },
    accuracyWarning: {
      english: '`vendor_cluster_size` varies by Keycloak distribution and metrics exporter; confirm exact metric names in `/metrics`.',
      tanglish: '`vendor_cluster_size` ella Keycloak version-layum ore maari irukkadhu — `/metrics` output-la verify pannunga.',
    },
    quiz: {
      question: {
        english: 'When Actual Cluster Size drops from 3 to 2 during peak traffic, what happens to the remaining 2 pods?',
        tanglish: 'Cluster Size 3-lendhu 2-ah drop aana remaining 2 pods-ku enna aagum?',
      },
      options: [
        'They automatically shut down too',
        'They receive increased traffic per pod, raising CPU, latency, and risking session/cache sync issues',
        'Their JVM heap doubles automatically',
        'Prometheus switches `up` to 2',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Traffic previously shared across 3 pods now funnels into 2 pods, increasing per-pod CPU, heap pressure, and latency.',
        tanglish: '3 pods share panna traffic ippo 2 pods-ku pogum — adhanala CPU, latency yerum, cache sync issue varalam.',
      },
    },
  },

  {
    id: 'lesson-11-cache-performance',
    number: '11',
    title: 'Cache Performance',
    shortTitle: 'Cache Hit / Miss',
    difficulty: 'Intermediate',
    focusNodeId: 'distributed-cache',
    objective: {
      english:
        'See how Cache HITs (green fast-path) protect PostgreSQL while Cache MISSes (yellow detour) and high evictions shift load onto the database.',
      tanglish:
        'Cache HIT (green path) DB load-ai epdi koraikkudhu, matrum Cache MISS (yellow path) & evictions adhigamaana DB load epdi yerudhu-nu paapom.',
    },
    steps: {
      english: [
        'Without cache, every login queries PostgreSQL for the same user/realm records.',
        'Cache HIT (green particles): data is served directly from RAM — zero DB query needed.',
        'Cache MISS (yellow particles): Keycloak queries PostgreSQL, retrieves the record, and updates the cache.',
        'Adjust Cache Hit Ratio and Eviction Pressure sliders below to watch DB query rate react in real time.',
      ],
      tanglish: [
        'Cache illana ovvoru login-kum repeated-ah PostgreSQL query pogum.',
        'Cache HIT (green): memory-lendhe data eduthukkum, DB query thevai illa.',
        'Cache MISS (yellow): DB-la fetch panni cache update pannum.',
        'Sliders adjust panni Hit/Miss particles matrum DB Query rate maaruradha paaru.',
      ],
    },
    practicalScenario: {
      english:
        'Cache Hit Rate drops from 90% to 55% due to aggressive evictions. Database query count, DB CPU, and HTTP P95 latency all climb together.',
      tanglish:
        'Evictions adhigamaagi Cache Hit 90%-lendhu 55% drop aana, DB queries, DB CPU, matrum HTTP latency ellame yerum.',
    },
    metrics: [
      {
        metricName: 'vendor_cache_manager_default_*',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Vendor-Specific',
        whatItMeasures: {
          english: 'Infinispan cache hits, misses, and eviction counts.',
          tanglish: 'Infinispan cache hits, misses, matrum evictions counts.',
        },
        whyMonitor: {
          english: 'Explains sudden PostgreSQL load increases caused by cache degradation or undersized caches.',
          tanglish: 'Cache degradation nala database-ku load yerudha-nu kandupidikka.',
        },
        normalExample: 'Cache Hit = 90% · Low evictions',
        warningExample: 'Hit rate dropping < 75% with rising evictions',
        criticalExample: 'Cache thrashing (< 50% hit) saturating DB',
        troubleshootingSteps: {
          english: [
            'Compare cache misses and eviction counts against DB query volume.',
            'Inspect Keycloak Infinispan cache size limits and cluster sync.',
            'Remember: cache misses alone are not automatically a bug (depends on workload).',
          ],
          tanglish: [
            'Cache miss & evictions-ai DB query count kooda compare pannunga.',
            'Keycloak cache config matrum cluster sync check pannunga.',
          ],
        },
        configNote: '`vendor_cache_manager_default_*` metric names vary across Keycloak versions — verify actual names in `/metrics`.',
      },
    ],
    promql: [
      {
        title: 'Cache Hit Ratio (Vendor-Specific Pattern)',
        query: 'sum(rate(vendor_cache_manager_default_cache_hits_total{job="keycloak"}[5m]))\n/\n(\n  sum(rate(vendor_cache_manager_default_cache_hits_total{job="keycloak"}[5m]))\n  +\n  sum(rate(vendor_cache_manager_default_cache_misses_total{job="keycloak"}[5m]))\n) * 100',
        explanation: {
          english: 'Percentage of cache lookups satisfied without querying PostgreSQL.',
          tanglish: 'DB query illama memory-lendhe serve aagura cache lookups percentage.',
        },
        sampleOutput: '90.0%',
        caveat: 'Verify exact cache metric names in your Keycloak `/metrics` endpoint.',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Correlate cache miss spikes with DB query rate and DB CPU before tuning cache sizes (larger caches consume more JVM Heap!).',
      ],
      tanglish: [
        'Cache size koottina JVM Heap usage-um yerum-ngradha nyabagam vachikonga.',
      ],
    },
    accuracyWarning: {
      english: '`vendor_cache_manager_default_*` is not a universal standard metric family; actual metric names depend on Keycloak version and exporter.',
      tanglish: '`vendor_cache_manager_default_*` metric names ella version-layum ore maari irukkadhu — `/metrics` verify pannunga.',
    },
    quiz: {
      question: {
        english: 'If Cache Hit Rate drops sharply and Evictions spike, what happens to PostgreSQL?',
        tanglish: 'Cache Hit koranju Evictions yeruna PostgreSQL-ku enna aagum?',
      },
      options: [
        'PostgreSQL CPU drops to 0%',
        'More requests miss the cache and fall through to PostgreSQL, increasing DB queries, DB CPU, and HTTP latency',
        'Prometheus stops scraping Keycloak',
        'HTTP 200 turns into HTTP 404',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Frequent cache misses force Keycloak to query PostgreSQL repeatedly, raising DB CPU and login latency.',
        tanglish: 'Cache miss adhigamaana Keycloak adikkadi PostgreSQL query pannum — DB CPU matrum login latency yerum.',
      },
    },
  },

  {
    id: 'lesson-12-troubleshooting',
    number: '12',
    title: 'Production Troubleshooting',
    shortTitle: 'Incident Lab',
    difficulty: 'Advanced',
    focusNodeId: 'grafana',
    objective: {
      english:
        'Become the Production Monitoring Engineer: correlate multi-system metrics in 3D to diagnose real Keycloak incidents.',
      tanglish:
        'Production Monitoring Engineer-ah maari, multiple metrics-ai correlate panni 3D lab-la real incidents-oda root cause kandupidinga.',
    },
    steps: {
      english: [
        'In real production incidents, never look at a single metric in isolation.',
        'Follow the SRE triage sequence: `up` -> HTTP traffic -> P95 latency -> JVM Heap/GC -> Agroal DB pool -> Cluster & Cache.',
        'Select Scenario A, B, or C in the interactive Incident Simulator to inject the live fault into the 3D infrastructure.',
        'Inspect the glowing 3D components, correlate the telemetry numbers, and pick the true root cause.',
      ],
      tanglish: [
        'Real production-la ore oru metric mattum paaka maatom; ellathaiyum correlate pannuvom.',
        'Order: `up` -> HTTP traffic -> P95 -> JVM/GC -> Agroal DB pool -> Cluster & Cache.',
        'Scenario A, B, or C select panni 3D lab-la live fault-ai paathu root cause diagnose pannunga.',
      ],
    },
    practicalScenario: {
      english:
        'A customer reports: "I cannot log into the Cloud Management Platform!" Use correlated Grafana & Prometheus telemetry to pinpoint the bottleneck.',
      tanglish:
        'Customer complaint: "Cloud Portal-la login panna mudiyala!" Correlated metrics paathu exact root cause sollunga.',
    },
    metrics: [
      {
        metricName: 'Correlated Incident Telemetry',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Cross-layer correlation across HTTP P95, JVM Heap, GC Overhead, Agroal DB Pool, and Cluster Size.',
          tanglish: 'HTTP P95, JVM Heap, GC Overhead, Agroal DB Pool, matrum Cluster Size ellathaiyum serndhu paakura correlation.',
        },
        whyMonitor: {
          english: 'Same symptom ("login is slow") can come from JVM GC pressure OR DB pool saturation — correlation tells them apart.',
          tanglish: '"Login slow" appadingura ore symptom JVM GC nala varudha illa DB pool nala varudha-nu correlation dhaan sollum.',
        },
        normalExample: 'P95 < 250ms · Heap < 70% · DB Active < 50% · Cluster = 3',
        warningExample: 'Any single layer crossing warning threshold',
        criticalExample: 'Multi-metric cascade (e.g. P95 3s + Heap 90% + GC 15%)',
        troubleshootingSteps: {
          english: [
            'High P95 + High Heap + High GC Overhead = Memory/GC pressure.',
            'High P95 + Normal Heap/GC + Active 100/Available 0/Awaiting 30 = DB Connection Pool exhaustion.',
            'Expected Cluster 3 / Actual 2 + CrashLoopBackOff = Single Keycloak node failure.',
          ],
          tanglish: [
            'High P95 + High Heap + High GC = Memory/GC pressure.',
            'High P95 + Normal Heap + DB Active 100/Awaiting 30 = DB Pool exhaustion.',
            'Expected 3 / Actual 2 = Cluster node failure.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'Incident Correlation Triage Check',
        query: 'histogram_quantile(0.95, sum by (le) (rate(http_server_requests_seconds_bucket{job="keycloak"}[5m])))',
        explanation: {
          english: 'Start with user-facing P95 latency, then branch to JVM vs DB vs Cluster queries.',
          tanglish: 'First user-facing P95 check pannitu, aduthu JVM vs DB vs Cluster queries check pannunga.',
        },
        sampleOutput: '3.00 s (Investigate JVM/GC or DB Pool)',
      },
    ],
    troubleshootingGuide: {
      english: [
        'Use the Incident Simulator panel to solve all 3 production scenarios.',
      ],
      tanglish: [
        'Incident Simulator-la ulla 3 scenarios-aiyum solve panni experience eduthukonga.',
      ],
    },
    quiz: {
      question: {
        english: 'P95 is 2s, Agroal Active=100, Available=0, Awaiting=30, while JVM Heap is 50% and GC Overhead is normal. What is the root cause?',
        tanglish: 'P95 = 2s, DB Active = 100, Available = 0, Awaiting = 30, aana JVM Heap 50% & GC normal. Root cause enna?',
      },
      options: [
        'JVM Heap Memory Leak',
        'Database Connection Pool Saturation / Slow DB',
        'Prometheus Scrape Misconfiguration',
        'Infinispan Cache Hit Rate too high',
      ],
      correctIndex: 1,
      explanation: {
        english: 'Heap and GC are healthy, while Agroal has 0 available connections and 30 waiting requests — classic DB connection pool saturation.',
        tanglish: 'JVM Heap & GC normal-ah irukku, aana DB Pool 100/100 full aagi 30 requests wait pannudhu — Database connection pool saturation!',
      },
    },
  },

  {
    id: 'lesson-13-promql-playground',
    number: '13',
    title: 'PromQL Playground',
    shortTitle: 'PromQL Lab',
    difficulty: 'Intermediate',
    focusNodeId: 'prometheus',
    objective: {
      english:
        'Master PromQL building blocks (`rate()`, `increase()`, `sum()`, `avg()`, `histogram_quantile()`) with an interactive simulated query lab.',
      tanglish:
        '`rate()`, `increase()`, `sum()`, `avg()`, `histogram_quantile()` functions epdi work aagudhu-nu interactive simulated editor-la test panni paapom.',
    },
    steps: {
      english: [
        'Understand metric types: Counters (`_count`, `_sum`) always grow; Gauges (`up`, `agroal_active_count`) go up and down; Histograms (`_bucket`) track distributions.',
        'Click any PromQL function chip (`rate()`, `increase()`, `sum()`, `avg()`, `histogram_quantile()`) for a concise example.',
        'Edit or load preset Keycloak queries to inspect simulated time-series results and query breakdowns.',
        'Optionally ask the Lab AI Assistant (`gemini-3.1-flash-lite`) for an instant step-by-step breakdown in English or Tanglish.',
      ],
      tanglish: [
        'Counters eppovume increase aagum; Gauges mela/keezha pogum; Histograms bucket distribution store pannum.',
        'Function chips click panni ovvoru PromQL function-oda micro-example paaru.',
        'Preset queries run panni simulated time-series graph & breakdown paaru.',
        'Optional-ah Gemini AI button click panni query explanation English or Tanglish-la ketkalam.',
      ],
    },
    practicalScenario: {
      english:
        'Your team asks for a new Grafana panel tracking 5xx error percentage and P95 latency. Test and validate the PromQL syntax against simulated metrics first.',
      tanglish:
        'Grafana-la 5xx error % matrum P95 panel podradhukku munnaadi PromQL query-ai simulated lab-la test panni verify pannuvom.',
    },
    metrics: [
      {
        metricName: 'PromQL Function Reference (Simulated Lab)',
        metricType: 'Vendor / Derived',
        sourceCategory: 'Standard Prometheus',
        whatItMeasures: {
          english: 'Evaluates simulated Keycloak time-series expressions safely in-browser.',
          tanglish: 'Real Prometheus connect pannaama browser-laye simulated Keycloak metrics mela PromQL test pannum.',
        },
        whyMonitor: {
          english: 'Prevents common PromQL mistakes like graphing raw counters or omitting `sum by (le)` in histograms.',
          tanglish: 'Raw counter plot panradhu illa `sum by (le)` miss panradhu maari common mistakes avoid panna.',
        },
        normalExample: 'sum(rate(http_server_requests_seconds_count{job="keycloak"}[5m]))',
        warningExample: 'Missing rate() on a Counter metric',
        criticalExample: 'Missing sum by (le) inside histogram_quantile()',
        troubleshootingSteps: {
          english: [
            'Use `rate()` for per-second speed; use `increase()` for total count gained in a window.',
            'Keep `le` label when aggregating histogram buckets before `histogram_quantile()`.',
          ],
          tanglish: [
            'Per-second speed-ku `rate()`, window-kulla total count-ku `increase()` use pannunga.',
            '`histogram_quantile()` munnaadi kandippa `sum by (le)` podunga.',
          ],
        },
      },
    ],
    promql: [
      {
        title: 'HTTP Throughput (rate + sum)',
        query: 'sum(rate(http_server_requests_seconds_count{job="keycloak"}[5m]))',
        explanation: {
          english: 'Sums per-second HTTP request rates across all Keycloak pods.',
          tanglish: 'Ella Keycloak pods-oda requests/second-ai add panni kaatum.',
        },
        sampleOutput: '450 req/s (Simulated)',
      },
    ],
    troubleshootingGuide: {
      english: [
        'All data in this Playground is simulated for safe learning — no external Prometheus server is queried.',
      ],
      tanglish: [
        'Indha Playground-la kaatura ella data-vum simulated data mattum dhaan.',
      ],
    },
    quiz: {
      question: {
        english: 'Which label MUST be preserved inside `sum by (...)` when computing `histogram_quantile(0.95, ...)`?',
        tanglish: '`histogram_quantile(0.95, ...)` calculate pannumbodhu `sum by (...)`-la endha label kandippa irukkanum?',
      },
      options: ['instance', 'le (less than or equal bucket boundary)', 'pod_ip', 'method'],
      correctIndex: 1,
      explanation: {
        english: '`le` defines the histogram bucket boundaries; `histogram_quantile()` cannot interpolate P95 without `le`.',
        tanglish: '`le` dhaan bucket upper bound label — adhu illana `histogram_quantile()` work aagadhu.',
      },
    },
  },
];
