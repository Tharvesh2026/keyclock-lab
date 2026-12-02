import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { InfraNodeId, ModuleId, SimulationState } from '../types/lab';
import {
  buildClusterNetwork,
  buildDbPool,
  buildDistributedCache,
  buildGcEngine,
  buildGrafana,
  buildHttpGateway,
  buildJvmMemory,
  buildKeycloakPod,
  buildPostgresDb,
  buildPrometheus,
  createSharedMaterials,
  NodeRig,
} from './infraModels';
import {
  createBrushedMetalRoughnessTexture,
  createContactShadowTexture,
  createGrafanaScreenTexture,
  createLabFloorTexture,
} from './proceduralTextures';

export interface HoverInfo {
  nodeId: InfraNodeId;
  x: number;
  y: number;
}

export interface LabSceneCallbacks {
  onSelectNode: (nodeId: InfraNodeId | null) => void;
  onHoverNode: (hover: HoverInfo | null) => void;
  onContextLost: (lost: boolean) => void;
  onReady: () => void;
}

interface ConduitSpec {
  id: string;
  curve: THREE.CatmullRomCurve3;
  kind: 'http' | 'cluster' | 'cache-hit' | 'cache-miss' | 'db' | 'scrape' | 'grafana' | 'jvm';
  targetPod?: 'keycloak-1' | 'keycloak-2' | 'keycloak-3';
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
}

interface ParticleUnit {
  conduitIdx: number;
  t: number;
  speed: number;
  isError: boolean;
}

// Module-scope scratch math helpers (Zero GC in render loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _upVec = new THREE.Vector3(0, 1, 0);

const OVERVIEW_CAM_POS = new THREE.Vector3(0, 15.5, 22.5);
const OVERVIEW_TARGET = new THREE.Vector3(0, 1.0, -1.0);

const CAMERA_FOCUS_OFFSETS: Record<InfraNodeId, THREE.Vector3> = {
  'http-gateway': new THREE.Vector3(4.5, 4.2, 6.2),
  'keycloak-1': new THREE.Vector3(-4.8, 4.0, 5.5),
  'keycloak-2': new THREE.Vector3(4.5, 4.2, 5.5),
  'keycloak-3': new THREE.Vector3(4.8, 4.0, 5.5),
  'cluster-network': new THREE.Vector3(4.2, 4.8, 5.8),
  'jvm-memory': new THREE.Vector3(4.5, 4.2, 5.4),
  'gc-engine': new THREE.Vector3(4.8, 4.6, 5.6),
  'distributed-cache': new THREE.Vector3(4.2, 4.0, 5.2),
  'db-pool': new THREE.Vector3(4.5, 4.8, 5.4),
  'postgres-db': new THREE.Vector3(4.6, 4.2, 5.6),
  prometheus: new THREE.Vector3(4.4, 4.2, 5.4),
  grafana: new THREE.Vector3(0.4, 3.2, 5.8),
};

export function createLabSceneEngine(
  container: HTMLElement,
  simRef: { current: SimulationState },
  callbacks: LabSceneCallbacks
) {
  // Detect software WebGL strictly from renderer string
  const isSoftwareGl = (() => {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  })();

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    callbacks.onContextLost(true);
    callbacks.onReady();
    return {
      focusNode: () => {},
      focusForModule: () => {},
      resetCamera: () => {},
      dispose: () => {},
    };
  }
  renderer.setSize(width, height);
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060b16);
  scene.fog = new THREE.FogExp2(0x060b16, 0.015);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.2, 160);
  camera.position.copy(OVERVIEW_CAM_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(OVERVIEW_TARGET);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.5;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minPolarAngle = 0.2;

  // 3-Point Studio Lighting Rig (warm key + cool hemi + rim)
  const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0b1120, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.0);
  keyLight.position.set(14, 22, 16);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 55;
  keyLight.shadow.camera.left = -18;
  keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 18;
  keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x8b5cf6, 0.95);
  rimLight.position.set(-16, 12, -16);
  scene.add(rimLight);

  // Procedural Textures & Ground Plane
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const floorTex = createLabFloorTexture(maxAniso);
  const shadowTex = createContactShadowTexture();
  const metalRoughTex = createBrushedMetalRoughnessTexture();
  const grafanaScreenTex = createGrafanaScreenTexture(maxAniso);

  const floorGeo = new THREE.PlaneGeometry(110, 110);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.78,
    metalness: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  // Build all 12 composite 3D Infrastructure Objects
  const shared = createSharedMaterials(metalRoughTex, isSoftwareGl);

  const nodePositions: Record<InfraNodeId, THREE.Vector3> = {
    'http-gateway': new THREE.Vector3(0, 0, 9.5),
    'keycloak-1': new THREE.Vector3(-4.8, 0, 2.6),
    'keycloak-2': new THREE.Vector3(0, 0, -1.6),
    'keycloak-3': new THREE.Vector3(4.8, 0, 2.6),
    'cluster-network': new THREE.Vector3(0, 0, 2.6),
    'jvm-memory': new THREE.Vector3(-9.8, 0, -2.5),
    'gc-engine': new THREE.Vector3(-9.8, 0, 3.8),
    'distributed-cache': new THREE.Vector3(5.8, 0, -4.5),
    'db-pool': new THREE.Vector3(0, 0, -6.8),
    'postgres-db': new THREE.Vector3(0, 0, -11.6),
    prometheus: new THREE.Vector3(-6.4, 0, -8.5),
    grafana: new THREE.Vector3(7.4, 0, -9.0),
  };

  const rigs: Record<InfraNodeId, NodeRig> = {
    'http-gateway': buildHttpGateway(nodePositions['http-gateway'], shared, shadowTex),
    'keycloak-1': buildKeycloakPod('keycloak-1', nodePositions['keycloak-1'], shared, shadowTex),
    'keycloak-2': buildKeycloakPod('keycloak-2', nodePositions['keycloak-2'], shared, shadowTex),
    'keycloak-3': buildKeycloakPod('keycloak-3', nodePositions['keycloak-3'], shared, shadowTex),
    'cluster-network': buildClusterNetwork(nodePositions['cluster-network'], shared, shadowTex),
    'jvm-memory': buildJvmMemory(nodePositions['jvm-memory'], shared, shadowTex),
    'gc-engine': buildGcEngine(nodePositions['gc-engine'], shared, shadowTex),
    'distributed-cache': buildDistributedCache(nodePositions['distributed-cache'], shared, shadowTex),
    'db-pool': buildDbPool(nodePositions['db-pool'], shared, shadowTex),
    'postgres-db': buildPostgresDb(nodePositions['postgres-db'], shared, shadowTex),
    prometheus: buildPrometheus(nodePositions.prometheus, shared, shadowTex),
    grafana: buildGrafana(nodePositions.grafana, shared, shadowTex, grafanaScreenTex),
  };

  const hitboxes: THREE.Object3D[] = [];
  (Object.values(rigs) as NodeRig[]).forEach((rig) => {
    scene.add(rig.group);
    hitboxes.push(rig.hitbox);
  });

  // Curved Network Conduits
  const conduits: ConduitSpec[] = [];
  function addConduit(
    id: string,
    pts: THREE.Vector3[],
    color: number,
    kind: ConduitSpec['kind'],
    targetPod?: ConduitSpec['targetPod']
  ) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.045, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.2,
      transparent: true,
      opacity: 0.65,
    });
    const mesh = new THREE.Mesh(tubeGeo, tubeMat);
    scene.add(mesh);
    conduits.push({ id, curve, kind, targetPod, mesh, material: tubeMat });
  }

  const p = nodePositions;
  // HTTP Gateway -> Keycloak Pods
  addConduit('gw-kc1', [p['http-gateway'].clone().setY(1.1), new THREE.Vector3(-2.6, 0.65, 6.2), p['keycloak-1'].clone().setY(1.1)], 0x38bdf8, 'http', 'keycloak-1');
  addConduit('gw-kc2', [p['http-gateway'].clone().setY(1.1), new THREE.Vector3(0, 0.85, 5.2), p['keycloak-2'].clone().setY(1.1)], 0x38bdf8, 'http', 'keycloak-2');
  addConduit('gw-kc3', [p['http-gateway'].clone().setY(1.1), new THREE.Vector3(2.6, 0.65, 6.2), p['keycloak-3'].clone().setY(1.1)], 0x38bdf8, 'http', 'keycloak-3');

  // Cluster mesh links
  addConduit('cl-kc1', [p['cluster-network'].clone().setY(1.15), p['keycloak-1'].clone().setY(1.15)], 0x8b5cf6, 'cluster', 'keycloak-1');
  addConduit('cl-kc2', [p['cluster-network'].clone().setY(1.15), p['keycloak-2'].clone().setY(1.15)], 0x8b5cf6, 'cluster', 'keycloak-2');
  addConduit('cl-kc3', [p['cluster-network'].clone().setY(1.15), p['keycloak-3'].clone().setY(1.15)], 0x8b5cf6, 'cluster', 'keycloak-3');

  // JVM & GC links
  addConduit('kc1-jvm', [p['keycloak-1'].clone().setY(1.0), new THREE.Vector3(-7.4, 0.8, 0.2), p['jvm-memory'].clone().setY(1.2)], 0x3b82f6, 'jvm');
  addConduit('jvm-gc', [p['jvm-memory'].clone().setY(0.9), new THREE.Vector3(-9.8, 0.8, 0.6), p['gc-engine'].clone().setY(0.9)], 0xf59e0b, 'jvm');

  // Cache HIT & MISS paths
  addConduit('kc2-cache', [p['keycloak-2'].clone().setY(1.0), new THREE.Vector3(2.9, 1.1, -3.2), p['distributed-cache'].clone().setY(1.1)], 0x10b981, 'cache-hit');
  addConduit('cache-pool', [p['distributed-cache'].clone().setY(0.9), new THREE.Vector3(3.1, 0.75, -5.8), p['db-pool'].clone().setY(0.75)], 0xf59e0b, 'cache-miss');
  addConduit('kc2-pool', [p['keycloak-2'].clone().setY(0.75), new THREE.Vector3(0, 0.75, -4.2), p['db-pool'].clone().setY(0.75)], 0x06b6d4, 'db');
  addConduit('pool-pg', [p['db-pool'].clone().setY(0.7), p['postgres-db'].clone().setY(1.1)], 0x6366f1, 'db');

  // Prometheus & Grafana monitoring paths
  addConduit('prom-kc1', [p.prometheus.clone().setY(1.6), new THREE.Vector3(-5.8, 2.2, -3.0), p['keycloak-1'].clone().setY(2.6)], 0xf97316, 'scrape', 'keycloak-1');
  addConduit('prom-kc2', [p.prometheus.clone().setY(1.6), new THREE.Vector3(-3.2, 2.5, -5.0), p['keycloak-2'].clone().setY(2.6)], 0xf97316, 'scrape', 'keycloak-2');
  addConduit('prom-kc3', [p.prometheus.clone().setY(1.6), new THREE.Vector3(-1.0, 2.8, -2.5), p['keycloak-3'].clone().setY(2.6)], 0xf97316, 'scrape', 'keycloak-3');
  addConduit('prom-graf', [p.prometheus.clone().setY(1.4), new THREE.Vector3(0.5, 2.4, -9.2), p.grafana.clone().setY(1.4)], 0xa855f7, 'grafana');

  // Instanced Traffic Particles (96 particles across conduits)
  const particleCount = 96;
  const particleGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  particlesMesh.frustumCulled = false;
  scene.add(particlesMesh);

  const particles: ParticleUnit[] = [];
  for (let i = 0; i < particleCount; i++) {
    particles.push({
      conduitIdx: i % conduits.length,
      t: Math.random(),
      speed: 0.25 + (i % 5) * 0.05,
      isError: i % 7 === 0,
    });
  }

  // Hero Login Flow Orb (Lesson 01)
  const loginOrb = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  );
  loginOrb.visible = false;
  scene.add(loginOrb);

  // Camera Transition State
  let selectedNodeId: InfraNodeId | null = null;
  let hoveredNodeId: InfraNodeId | null = null;
  let cameraAnimating = false;
  const targetCamPos = new THREE.Vector3().copy(OVERVIEW_CAM_POS);
  const targetLookAt = new THREE.Vector3().copy(OVERVIEW_TARGET);

  controls.addEventListener('start', () => {
    // User grabbed camera — cancel scripted glide immediately
    cameraAnimating = false;
  });

  function focusNode(nodeId: InfraNodeId | null) {
    selectedNodeId = nodeId;
    if (!nodeId) {
      targetCamPos.copy(OVERVIEW_CAM_POS);
      targetLookAt.copy(OVERVIEW_TARGET);
      cameraAnimating = true;
      return;
    }
    const base = nodePositions[nodeId];
    const offset = CAMERA_FOCUS_OFFSETS[nodeId];
    targetLookAt.set(base.x, 1.2, base.z);
    targetCamPos.set(base.x + offset.x, offset.y, base.z + offset.z);
    cameraAnimating = true;
  }

  function resetCamera() {
    selectedNodeId = null;
    targetCamPos.copy(OVERVIEW_CAM_POS);
    targetLookAt.copy(OVERVIEW_TARGET);
    cameraAnimating = true;
  }

  function focusForModule(moduleId: ModuleId) {
    if (moduleId === 'overview' || moduleId === 'lesson-12-troubleshooting') {
      resetCamera();
      return;
    }
    const moduleNodeMap: Partial<Record<ModuleId, InfraNodeId>> = {
      'lesson-01-architecture': 'http-gateway',
      'lesson-02-availability': 'cluster-network',
      'lesson-03-http-volume': 'http-gateway',
      'lesson-04-http-latency': 'http-gateway',
      'lesson-05-http-5xx': 'http-gateway',
      'lesson-06-jvm-memory': 'jvm-memory',
      'lesson-07-gc-pause': 'gc-engine',
      'lesson-08-gc-overhead': 'gc-engine',
      'lesson-09-db-pool': 'db-pool',
      'lesson-10-cluster-health': 'cluster-network',
      'lesson-11-cache-performance': 'distributed-cache',
      'lesson-13-promql-playground': 'prometheus',
    };
    const target = moduleNodeMap[moduleId];
    if (target) focusNode(target);
    else resetCamera();
  }

  // Keyboard WASD + Q/E navigation
  const keysPressed: Record<string, boolean> = {};
  const onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    keysPressed[e.code] = true;
    if (e.code === 'KeyR') resetCamera();
    if (e.code === 'Escape') {
      focusNode(null);
      callbacks.onSelectNode(null);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    keysPressed[e.code] = false;
  };
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Pointer Raycasting (Layer 1 hitboxes only, throttled hover)
  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const pointerNdc = new THREE.Vector2();
  let pointerDownPos = { x: 0, y: 0 };
  let lastHoverCheck = 0;

  function updatePointer(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - pointerDownPos.x;
    const dy = e.clientY - pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return; // Dragged camera, not a click

    updatePointer(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.nodeId as InfraNodeId;
      focusNode(id);
      callbacks.onSelectNode(id);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastHoverCheck < 50) return;
    lastHoverCheck = now;

    updatePointer(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(hitboxes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.nodeId as InfraNodeId;
      hoveredNodeId = id;
      renderer.domElement.style.cursor = 'pointer';
      callbacks.onHoverNode({ nodeId: id, x: e.clientX, y: e.clientY });
    } else if (hoveredNodeId !== null) {
      hoveredNodeId = null;
      renderer.domElement.style.cursor = 'grab';
      callbacks.onHoverNode(null);
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost(true);
  };
  const onContextRestored = () => {
    callbacks.onContextLost(false);
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  callbacks.onReady();

  // Dynamic visual state updaters (Zero allocations!)
  let smoothedHeapFill = 0.52;
  let lastGcTriggerSeen = 0;
  let gcFlashTimer = 0;

  function updateVisualTelemetry(dt: number, elapsed: number) {
    const s = simRef.current;

    if (s.gcTriggerId !== lastGcTriggerSeen) {
      lastGcTriggerSeen = s.gcTriggerId;
      gcFlashTimer = 0.9;
    }
    if (gcFlashTimer > 0) gcFlashTimer = Math.max(0, gcFlashTimer - dt);

    // 1. Keycloak pods status colors
    (['keycloak-1', 'keycloak-2', 'keycloak-3'] as const).forEach((podId) => {
      const rig = rigs[podId];
      const isUp = s.nodesUp[podId];
      const statusColor = !isUp
        ? 0xef4444
        : s.error5xxPct > 2 || s.p95Ms > 1200
          ? 0xf59e0b
          : 0x10b981;
      rig.statusMaterials.forEach((m) => {
        m.color.setHex(statusColor);
        m.emissive.setHex(statusColor);
      });
    });

    // 2. JVM Memory tank level
    const jvmRig = rigs['jvm-memory'];
    if (jvmRig.heapFillMesh && jvmRig.heapFillMaterial) {
      const targetScale = THREE.MathUtils.clamp(s.heapUtilizationPct / 100, 0.08, 0.99);
      smoothedHeapFill = THREE.MathUtils.damp(smoothedHeapFill, targetScale, 5.5, dt);
      jvmRig.heapFillMesh.scale.y = smoothedHeapFill;
      const heapHex =
        s.heapUtilizationPct >= 88 ? 0xef4444 : s.heapUtilizationPct >= 75 ? 0xf59e0b : 0x3b82f6;
      jvmRig.heapFillMaterial.color.setHex(heapHex);
      jvmRig.heapFillMaterial.emissive.setHex(heapHex);
    }

    // 3. GC Engine arm, 36 instanced objects & CPU ring
    const gcRig = rigs['gc-engine'];
    if (gcRig.gcArm) {
      const sweepSpeed = 1.2 + (s.gcAllocationRateMbPerSec / 120) * 2.5 + (gcFlashTimer > 0 ? 4 : 0);
      gcRig.gcArm.position.z = Math.sin(elapsed * sweepSpeed) * 0.85;
    }
    if (gcRig.gcSweepBeam) {
      const beamMat = gcRig.gcSweepBeam.material as THREE.MeshBasicMaterial;
      beamMat.opacity = gcFlashTimer > 0 ? 0.52 : s.gcOverheadPct > 10 ? 0.28 : 0.1;
    }
    if (gcRig.gcCpuRingGc) {
      const gcFrac = THREE.MathUtils.clamp(s.gcOverheadPct / 100, 0.03, 0.65);
      gcRig.gcCpuRingGc.scale.set(1, 1, 1);
      gcRig.gcCpuRingGc.rotation.z = elapsed * 0.8;
      const gcRingMat = gcRig.gcCpuRingGc.material as THREE.MeshStandardMaterial;
      const ringColor = gcFrac > 0.1 ? 0xef4444 : 0xf59e0b;
      gcRingMat.color.setHex(ringColor);
      gcRingMat.emissive.setHex(ringColor);
    }
    if (gcRig.gcObjectsInstanced) {
      const totalVisible = Math.min(36, s.gcObjectsActive + s.gcObjectsUnused);
      for (let i = 0; i < 36; i++) {
        const col = i % 6;
        const row = Math.floor(i / 6);
        if (i < totalVisible) {
          const isUnused = i >= s.gcObjectsActive;
          _vec3A.set(-0.88 + col * 0.35, 0.38, -0.88 + row * 0.35);
          _quat.identity();
          const sc = isUnused && gcFlashTimer > 0 ? Math.max(0.1, gcFlashTimer) : 1;
          _scale.set(sc, sc, sc);
          _mat4.compose(_vec3A, _quat, _scale);
          gcRig.gcObjectsInstanced.setMatrixAt(i, _mat4);
          _color.setHex(isUnused ? 0xf59e0b : 0x38bdf8);
          gcRig.gcObjectsInstanced.setColorAt(i, _color);
        } else {
          _vec3A.set(0, -10, 0);
          _quat.identity();
          _scale.set(0.001, 0.001, 0.001);
          _mat4.compose(_vec3A, _quat, _scale);
          gcRig.gcObjectsInstanced.setMatrixAt(i, _mat4);
        }
      }
      gcRig.gcObjectsInstanced.instanceMatrix.needsUpdate = true;
      if (gcRig.gcObjectsInstanced.instanceColor) {
        gcRig.gcObjectsInstanced.instanceColor.needsUpdate = true;
      }
    }

    // 4. Database Connection Pool: 100 instanced pins + Awaiting queue
    const dbRig = rigs['db-pool'];
    if (dbRig.poolPinsInstanced) {
      const activeCount = s.dbActiveCount;
      const exhausted = s.dbAvailableCount === 0;
      for (let i = 0; i < 100; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const isActive = i < activeCount;
        _vec3A.set(-1.12 + col * 0.25, 0, -1.12 + row * 0.25);
        _quat.identity();
        const heightScale = isActive ? 1.15 : 0.48;
        _scale.set(1, heightScale, 1);
        _mat4.compose(_vec3A, _quat, _scale);
        dbRig.poolPinsInstanced.setMatrixAt(i, _mat4);
        _color.setHex(exhausted ? 0xef4444 : isActive ? 0x3b82f6 : 0x10b981);
        dbRig.poolPinsInstanced.setColorAt(i, _color);
      }
      dbRig.poolPinsInstanced.instanceMatrix.needsUpdate = true;
      if (dbRig.poolPinsInstanced.instanceColor) {
        dbRig.poolPinsInstanced.instanceColor.needsUpdate = true;
      }
    }
    if (dbRig.poolAwaitingInstanced) {
      const waitingVisible = Math.min(40, s.dbAwaitingCount);
      for (let i = 0; i < 40; i++) {
        if (i < waitingVisible) {
          const x = -1.1 + (i % 10) * 0.24;
          const y = 0.45 + Math.floor(i / 10) * 0.24;
          _vec3A.set(x, y + Math.sin(elapsed * 4 + i) * 0.03, 1.55);
          _quat.identity();
          _scale.set(1, 1, 1);
          _mat4.compose(_vec3A, _quat, _scale);
          dbRig.poolAwaitingInstanced.setMatrixAt(i, _mat4);
        } else {
          _vec3A.set(0, -10, 0);
          _quat.identity();
          _scale.set(0.001, 0.001, 0.001);
          _mat4.compose(_vec3A, _quat, _scale);
          dbRig.poolAwaitingInstanced.setMatrixAt(i, _mat4);
        }
      }
      dbRig.poolAwaitingInstanced.instanceMatrix.needsUpdate = true;
    }

    // 5. Spinners & Prometheus dish + Selection Rings
    (Object.values(rigs) as NodeRig[]).forEach((rig) => {
      if (rig.spinner) {
        rig.spinner.rotation.y += dt * 0.9;
        rig.spinner.position.y =
          rig.id === 'http-gateway'
            ? 1.2 + Math.sin(elapsed * 2) * 0.08
            : rig.id === 'distributed-cache'
              ? 1.45 + Math.sin(elapsed * 2.2) * 0.07
              : 1.68 + Math.sin(elapsed * 1.8) * 0.06;
      }
      if (rig.radarDish) {
        rig.radarDish.rotation.y += dt * 0.7;
      }
      const isSelected = rig.id === selectedNodeId;
      const isHovered = rig.id === hoveredNodeId;
      const ringMat = rig.selectionRing.material as THREE.MeshBasicMaterial;
      const targetOpacity = isSelected ? 0.92 : isHovered ? 0.55 : 0;
      ringMat.opacity = THREE.MathUtils.damp(ringMat.opacity, targetOpacity, 10, dt);
      ringMat.color.setHex(isSelected ? 0x38bdf8 : 0xa855f7);
    });

    // 6. Conduit visibility for downed pods & particle streams
    for (let c = 0; c < conduits.length; c++) {
      const cond = conduits[c];
      const podDown = cond.targetPod ? !s.nodesUp[cond.targetPod] : false;
      cond.material.opacity = podDown ? 0.14 : 0.65;
      cond.material.emissiveIntensity = podDown ? 0.08 : 0.45;
    }

    const reqRatio = THREE.MathUtils.clamp(s.reqPerSec / 450, 0.15, 2.8);
    const delaySlowdown = THREE.MathUtils.clamp(140 / Math.max(40, s.processingDelayMs), 0.25, 1.5);
    const errFraction = s.error5xxPct / 100;
    const hitFraction = s.cacheHitRatePct / 100;

    for (let i = 0; i < particleCount; i++) {
      const pUnit = particles[i];
      const cond = conduits[pUnit.conduitIdx];
      const podDown = cond.targetPod ? !s.nodesUp[cond.targetPod] : false;

      if (podDown || (cond.kind === 'http' && s.reqPerSec === 0)) {
        _vec3A.set(0, -15, 0);
        _quat.identity();
        _scale.set(0.001, 0.001, 0.001);
        _mat4.compose(_vec3A, _quat, _scale);
        particlesMesh.setMatrixAt(i, _mat4);
        continue;
      }

      let vel = pUnit.speed;
      if (cond.kind === 'http') vel *= reqRatio * delaySlowdown;
      else if (cond.kind === 'cache-miss') vel *= Math.max(0.25, 1.2 - hitFraction);
      else if (cond.kind === 'cache-hit') vel *= Math.max(0.3, hitFraction * 1.3);

      pUnit.t = (pUnit.t + dt * vel) % 1;
      cond.curve.getPointAt(pUnit.t, _vec3A);
      _quat.identity();
      _scale.set(1, 1, 1);
      _mat4.compose(_vec3A, _quat, _scale);
      particlesMesh.setMatrixAt(i, _mat4);

      if (cond.kind === 'http') {
        const isRed = (i % 20) / 20 < errFraction;
        _color.setHex(isRed ? 0xef4444 : 0x10b981);
      } else if (cond.kind === 'cache-hit') {
        _color.setHex(0x10b981);
      } else if (cond.kind === 'cache-miss') {
        _color.setHex(0xf59e0b);
      } else if (cond.kind === 'scrape') {
        _color.setHex(0xf97316);
      } else if (cond.kind === 'cluster') {
        _color.setHex(0x8b5cf6);
      } else if (cond.kind === 'db') {
        _color.setHex(s.dbAwaitingCount > 0 ? 0xef4444 : 0x38bdf8);
      } else {
        _color.setHex(0xa855f7);
      }
      particlesMesh.setColorAt(i, _color);
    }
    particlesMesh.instanceMatrix.needsUpdate = true;
    if (particlesMesh.instanceColor) {
      particlesMesh.instanceColor.needsUpdate = true;
    }

    // 7. Hero Login Flow Orb (Lesson 01)
    if (s.loginFlowStage > 0) {
      loginOrb.visible = true;
      const stageTargets: Record<number, THREE.Vector3> = {
        1: _vec3B.set(0, 1.5, 13.0),
        2: nodePositions['http-gateway'].clone().setY(1.4),
        3: nodePositions['keycloak-2'].clone().setY(1.6),
        4: nodePositions['postgres-db'].clone().setY(1.8),
        5: nodePositions['http-gateway'].clone().setY(2.2),
      };
      const dest = stageTargets[s.loginFlowStage] ?? nodePositions['http-gateway'];
      loginOrb.position.lerp(dest, 1 - Math.exp(-9 * dt));
    } else {
      loginOrb.visible = false;
      loginOrb.position.set(0, 1.5, 13.0);
    }
  }

  function updateNavigation(dt: number) {
    // WASD pan + Q/E yaw
    const moveSpeed = 12 * dt;
    let moved = false;
    camera.getWorldDirection(_vec3A);
    _vec3A.y = 0;
    if (_vec3A.lengthSq() > 0.0001) _vec3A.normalize();
    _vec3B.crossVectors(_vec3A, _upVec).normalize();

    _vec3C.set(0, 0, 0);
    if (keysPressed['KeyW'] || keysPressed['ArrowUp']) {
      _vec3C.addScaledVector(_vec3A, moveSpeed);
      moved = true;
    }
    if (keysPressed['KeyS'] || keysPressed['ArrowDown']) {
      _vec3C.addScaledVector(_vec3A, -moveSpeed);
      moved = true;
    }
    if (keysPressed['KeyA'] || keysPressed['ArrowLeft']) {
      _vec3C.addScaledVector(_vec3B, -moveSpeed);
      moved = true;
    }
    if (keysPressed['KeyD'] || keysPressed['ArrowRight']) {
      _vec3C.addScaledVector(_vec3B, moveSpeed);
      moved = true;
    }

    if (moved) {
      cameraAnimating = false;
      camera.position.add(_vec3C);
      controls.target.add(_vec3C);
    }

    // Q / E rotate camera around orbit target
    const yawDir = (keysPressed['KeyE'] ? 1 : 0) - (keysPressed['KeyQ'] ? 1 : 0);
    if (yawDir !== 0) {
      cameraAnimating = false;
      _vec3A.subVectors(camera.position, controls.target);
      _vec3A.applyAxisAngle(_upVec, yawDir * 1.4 * dt);
      camera.position.copy(controls.target).add(_vec3A);
    }

    if (cameraAnimating) {
      const lambda = 6.0;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, lambda, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, lambda, dt);

      if (camera.position.distanceTo(targetCamPos) < 0.06 && controls.target.distanceTo(targetLookAt) < 0.06) {
        cameraAnimating = false;
      }
    }
    controls.update();
  }

  // Main Animation Loop (with mandatory Software-WebGL pacing via afterDraw)
  let frameId = 0;
  let disposed = false;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.elapsedTime;

    updateNavigation(dt);
    updateVisualTelemetry(dt, elapsed);
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  if (isSoftwareGl) {
    frameId = window.setTimeout(tick, 16);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  function dispose() {
    disposed = true;
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);

    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('resize', onResize);

    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    renderer.domElement.removeEventListener('pointermove', onPointerMove);
    renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
    renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

    controls.dispose();
    envTex.dispose();
    floorTex.dispose();
    shadowTex.dispose();
    metalRoughTex.dispose();
    grafanaScreenTex.dispose();

    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose();
      }
    });

    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  }

  return {
    focusNode,
    focusForModule,
    resetCamera,
    dispose,
  };
}
