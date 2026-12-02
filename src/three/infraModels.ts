import * as THREE from 'three';
import { InfraNodeId } from '../types/lab';

export interface NodeRig {
  id: InfraNodeId;
  group: THREE.Group;
  hitbox: THREE.Mesh;
  statusMaterials: THREE.MeshStandardMaterial[];
  selectionRing: THREE.Mesh;
  basePosition: THREE.Vector3;
  // Optional animated subparts
  spinner?: THREE.Object3D;
  heapFillMesh?: THREE.Mesh;
  heapFillMaterial?: THREE.MeshStandardMaterial;
  gcArm?: THREE.Object3D;
  gcSweepBeam?: THREE.Mesh;
  gcObjectsInstanced?: THREE.InstancedMesh;
  gcCpuRingApp?: THREE.Mesh;
  gcCpuRingGc?: THREE.Mesh;
  poolPinsInstanced?: THREE.InstancedMesh;
  poolAwaitingInstanced?: THREE.InstancedMesh;
  radarDish?: THREE.Object3D;
  clusterLinks?: THREE.Mesh[];
}

export interface SharedMaterials {
  darkChassis: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  trimBlue: THREE.MeshStandardMaterial;
  trimPurple: THREE.MeshStandardMaterial;
  glassTank: THREE.MeshPhysicalMaterial;
  selectionRing: THREE.MeshBasicMaterial;
  hitboxMat: THREE.MeshBasicMaterial;
}

export function createSharedMaterials(
  metalRoughnessTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): SharedMaterials {
  return {
    darkChassis: new THREE.MeshStandardMaterial({
      color: 0x111a2e,
      roughness: 0.72,
      metalness: 0.28,
    }),
    brushedSteel: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.25,
      metalness: 0.88,
      roughnessMap: metalRoughnessTex,
    }),
    trimBlue: new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.42,
      metalness: 0.62,
    }),
    trimPurple: new THREE.MeshStandardMaterial({
      color: 0x2e1f5e,
      roughness: 0.45,
      metalness: 0.55,
    }),
    glassTank: new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      metalness: 0.05,
      roughness: 0.1,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.34 : 0.85,
      ior: 1.5,
      thickness: 0.8,
      clearcoat: 1.0,
      depthWrite: false,
    }),
    selectionRing: new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    }),
    hitboxMat: new THREE.MeshBasicMaterial({
      visible: false,
    }),
  };
}

function addContactShadow(
  group: THREE.Group,
  shadowTex: THREE.CanvasTexture,
  width: number,
  depth: number
) {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.012;
  group.add(plane);
}

function addSelectionRing(group: THREE.Group, radius: number, baseMat: THREE.MeshBasicMaterial): THREE.Mesh {
  const ringMat = baseMat.clone();
  const ring = new THREE.Mesh(new THREE.RingGeometry(radius, radius + 0.16, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.028;
  group.add(ring);
  return ring;
}

function createHitbox(id: InfraNodeId, w: number, h: number, d: number, mat: THREE.MeshBasicMaterial): THREE.Mesh {
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  box.position.y = h / 2;
  box.layers.set(1);
  box.userData.nodeId = id;
  return box;
}

function makeStatusMat(hex: number, emissiveIntensity = 0.75): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity,
    roughness: 0.25,
    metalness: 0.2,
  });
}

// 1. HTTP Traffic Gateway (Extruded beveled arch + pylons)
export function buildHttpGateway(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 4.4, 3.2);

  // Base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 2.0), shared.darkChassis);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Beveled portal arch
  const archShape = new THREE.Shape();
  archShape.moveTo(-1.3, 0);
  archShape.lineTo(-1.3, 2.2);
  archShape.lineTo(1.3, 2.2);
  archShape.lineTo(1.3, 0);
  archShape.lineTo(0.85, 0);
  archShape.lineTo(0.85, 1.7);
  archShape.lineTo(-0.85, 1.7);
  archShape.lineTo(-0.85, 0);
  archShape.closePath();

  const archGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.7,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  archGeo.translate(0, 0.24, -0.35);
  const arch = new THREE.Mesh(archGeo, shared.brushedSteel);
  arch.castShadow = true;
  arch.receiveShadow = true;
  group.add(arch);

  // Central load-balancer core floating inside portal
  const statusMat = makeStatusMat(0x38bdf8, 0.85);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), statusMat);
  core.position.y = 1.2;
  core.castShadow = true;
  group.add(core);

  // Side antenna fins
  const finGeo = new THREE.BoxGeometry(0.14, 0.9, 0.45);
  [-1.42, 1.42].forEach((x) => {
    const fin = new THREE.Mesh(finGeo, shared.trimBlue);
    fin.position.set(x, 1.4, 0);
    fin.castShadow = true;
    group.add(fin);
  });

  // Top beacon strip
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.24), statusMat);
  topBar.position.set(0, 2.55, 0);
  group.add(topBar);

  const selectionRing = addSelectionRing(group, 2.1, shared.selectionRing);
  const hitbox = createHitbox('http-gateway', 3.4, 2.8, 2.2, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'http-gateway',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    spinner: core,
  };
}

// 2. Keycloak Server Pod (1, 2, 3) - Multi-blade rack chassis
export function buildKeycloakPod(
  id: 'keycloak-1' | 'keycloak-2' | 'keycloak-3',
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.0, 3.0);

  // Plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 2.1), shared.darkChassis);
  plinth.position.y = 0.1;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main rack frame
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.55, 1.75), shared.darkChassis);
  body.position.y = 1.475;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Brushed metal side pillars
  const pillarGeo = new THREE.BoxGeometry(0.18, 2.65, 1.85);
  [-0.86, 0.86].forEach((x) => {
    const pillar = new THREE.Mesh(pillarGeo, shared.brushedSteel);
    pillar.position.set(x, 1.5, 0);
    pillar.castShadow = true;
    group.add(pillar);
  });

  // 4 server blade slots
  const bladeGeo = new THREE.BoxGeometry(1.4, 0.32, 1.82);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(bladeGeo, shared.trimBlue);
    blade.position.set(0, 0.68 + i * 0.52, 0.02);
    group.add(blade);
  }

  // Front status LED strip & top beacon dome
  const statusMat = makeStatusMat(0x10b981, 0.9);
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.06), statusMat);
  frontStrip.position.set(0, 2.6, 0.9);
  group.add(frontStrip);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.58, 0.22, 6), shared.brushedSteel);
  cap.position.y = 2.86;
  group.add(cap);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), statusMat);
  dome.position.y = 3.04;
  group.add(dome);

  const selectionRing = addSelectionRing(group, 1.6, shared.selectionRing);
  const hitbox = createHitbox(id, 2.3, 3.3, 2.3, shared.hitboxMat);
  group.add(hitbox);

  return {
    id,
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
  };
}

// 3. Cluster Communication Network Hub
export function buildClusterNetwork(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.2, 3.2);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.45, 0.22, 6), shared.darkChassis);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 6), shared.brushedSteel);
  column.position.y = 0.78;
  column.castShadow = true;
  group.add(column);

  const statusMat = makeStatusMat(0x8b5cf6, 0.85);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 12, 36), statusMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.15;
  group.add(ring);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), statusMat);
  crystal.position.y = 1.68;
  crystal.castShadow = true;
  group.add(crystal);

  // 3 transceiver arms
  const clusterLinks: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 1.1), shared.trimPurple);
    arm.position.set(Math.sin(angle) * 0.65, 1.15, Math.cos(angle) * 0.65);
    arm.rotation.y = angle;
    group.add(arm);
    clusterLinks.push(arm);
  }

  const selectionRing = addSelectionRing(group, 1.7, shared.selectionRing);
  const hitbox = createHitbox('cluster-network', 2.6, 2.3, 2.6, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'cluster-network',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    spinner: crystal,
    clusterLinks,
  };
}

// 4. JVM Memory Tank (Transparent vessel + dynamic fill level)
export function buildJvmMemory(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.0, 3.0);

  // Base pedestal + Non-heap collar
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.38, 0.25, 24), shared.darkChassis);
  plinth.position.y = 0.125;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const nonHeapCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.02, 0.36, 24),
    shared.trimPurple
  );
  nonHeapCollar.position.y = 0.43;
  group.add(nonHeapCollar);

  // Inner Heap Liquid Core (scaled dynamically on Y!)
  const heapFillMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x2563eb,
    emissiveIntensity: 0.65,
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const maxLiquidHeight = 2.2;
  const liquidGeo = new THREE.CylinderGeometry(0.88, 0.88, maxLiquidHeight, 24);
  liquidGeo.translate(0, maxLiquidHeight / 2, 0); // pivot at bottom
  const heapFillMesh = new THREE.Mesh(liquidGeo, heapFillMat);
  heapFillMesh.position.y = 0.64;
  heapFillMesh.scale.y = 0.52;
  group.add(heapFillMesh);

  // Outer transparent glass tank
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 2.35, 24), shared.glassTank);
  glass.position.y = 1.8;
  glass.renderOrder = 2;
  group.add(glass);

  // Top metallic cap & warning ring
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.2, 24), shared.brushedSteel);
  topCap.position.y = 3.04;
  topCap.castShadow = true;
  group.add(topCap);

  // 85% threshold marker ring
  const thresholdRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.07, 0.025, 8, 32),
    makeStatusMat(0xf59e0b, 0.7)
  );
  thresholdRing.rotation.x = Math.PI / 2;
  thresholdRing.position.y = 0.64 + maxLiquidHeight * 0.85;
  group.add(thresholdRing);

  const selectionRing = addSelectionRing(group, 1.65, shared.selectionRing);
  const hitbox = createHitbox('jvm-memory', 2.4, 3.3, 2.4, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'jvm-memory',
    group,
    hitbox,
    statusMaterials: [heapFillMat],
    selectionRing,
    basePosition: pos.clone(),
    heapFillMesh,
    heapFillMaterial: heapFillMat,
  };
}

// 5. Garbage Collection Engine + Instanced Heap Objects + CPU Ring
export function buildGcEngine(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.4, 3.4);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.24, 2.7), shared.darkChassis);
  deck.position.y = 0.12;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Gantry pillars
  const pillarGeo = new THREE.BoxGeometry(0.22, 2.2, 0.22);
  [
    [-1.1, -1.1],
    [1.1, -1.1],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(pillarGeo, shared.brushedSteel);
    p.position.set(x, 1.32, z);
    p.castShadow = true;
    group.add(p);
  });

  const crossbar = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 0.3), shared.brushedSteel);
  crossbar.position.set(0, 2.45, -1.1);
  group.add(crossbar);

  // Articulated GC Robot sweeping arm
  const gcArm = new THREE.Group();
  gcArm.position.set(0, 2.32, 0);
  const armBeam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.28), shared.trimBlue);
  gcArm.add(armBeam);

  const statusMat = makeStatusMat(0xf59e0b, 0.85);
  const scannerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.28, 8), statusMat);
  scannerHead.position.y = -0.2;
  gcArm.add(scannerHead);

  const gcSweepBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.95, 1.7, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  gcSweepBeam.position.y = -1.1;
  gcArm.add(gcSweepBeam);
  group.add(gcArm);

  // 36 instanced heap object cubes sitting on deck
  const objGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const objMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.3,
  });
  const gcObjectsInstanced = new THREE.InstancedMesh(objGeo, objMat, 36);
  gcObjectsInstanced.frustumCulled = false;
  group.add(gcObjectsInstanced);

  // Dual-sector CPU allocation indicator ring at top (App Work vs GC Work)
  const gcCpuRingApp = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.07, 10, 32),
    makeStatusMat(0x10b981, 0.65)
  );
  gcCpuRingApp.rotation.x = Math.PI / 2;
  gcCpuRingApp.position.set(0, 2.8, 0);
  group.add(gcCpuRingApp);

  const gcCpuRingGc = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.09, 10, 24, Math.PI * 0.2),
    statusMat
  );
  gcCpuRingGc.rotation.x = Math.PI / 2;
  gcCpuRingGc.position.set(0, 2.82, 0);
  group.add(gcCpuRingGc);

  const selectionRing = addSelectionRing(group, 2.0, shared.selectionRing);
  const hitbox = createHitbox('gc-engine', 2.9, 3.0, 2.9, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'gc-engine',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    gcArm,
    gcSweepBeam,
    gcObjectsInstanced,
    gcCpuRingApp,
    gcCpuRingGc,
  };
}

// 6. Distributed Cache Vault
export function buildDistributedCache(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 2.8, 2.8);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.24, 8), shared.darkChassis);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Two split path fins: HIT (green) & MISS (amber)
  const hitFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.8), makeStatusMat(0x10b981, 0.55));
  hitFin.position.set(-0.68, 0.95, 0);
  group.add(hitFin);

  const missFin = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.8), makeStatusMat(0xf59e0b, 0.55));
  missFin.position.set(0.68, 0.95, 0);
  group.add(missFin);

  const statusMat = makeStatusMat(0x10b981, 0.8);
  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), statusMat);
  prism.position.y = 1.45;
  prism.castShadow = true;
  group.add(prism);

  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.16, 8), shared.brushedSteel);
  crown.position.y = 2.25;
  group.add(crown);

  const selectionRing = addSelectionRing(group, 1.6, shared.selectionRing);
  const hitbox = createHitbox('distributed-cache', 2.4, 2.6, 2.4, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'distributed-cache',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    spinner: prism,
  };
}

// 7. Database Connection Pool (100 instanced connection pins + awaiting queue)
export function buildDbPool(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.6, 3.6);

  // Manifold base
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.3, 3.0), shared.darkChassis);
  deck.position.y = 0.15;
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, 2.7), shared.brushedSteel);
  bezel.position.y = 0.34;
  group.add(bezel);

  // 100 instanced connection slots (10 x 10 grid)
  const pinGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.55, 10);
  pinGeo.translate(0, 0.275, 0);
  const pinMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.4,
  });
  const poolPinsInstanced = new THREE.InstancedMesh(pinGeo, pinMat, 100);
  poolPinsInstanced.position.set(0, 0.4, 0);
  poolPinsInstanced.frustumCulled = false;
  group.add(poolPinsInstanced);

  // Up to 40 awaiting request blocks stacking at front edge when exhausted
  const waitGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const waitMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });
  const poolAwaitingInstanced = new THREE.InstancedMesh(waitGeo, waitMat, 40);
  poolAwaitingInstanced.frustumCulled = false;
  group.add(poolAwaitingInstanced);

  const statusMat = makeStatusMat(0x06b6d4, 0.8);
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.16), statusMat);
  headerBar.position.set(0, 1.35, -1.25);
  group.add(headerBar);

  const selectionRing = addSelectionRing(group, 2.3, shared.selectionRing);
  const hitbox = createHitbox('db-pool', 3.2, 2.0, 3.2, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'db-pool',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    poolPinsInstanced,
    poolAwaitingInstanced,
  };
}

// 8. PostgreSQL Database (LatheGeometry stepped storage vault)
export function buildPostgresDb(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.2, 3.2);

  const points = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(1.32, 0),
    new THREE.Vector2(1.32, 0.35),
    new THREE.Vector2(1.18, 0.42),
    new THREE.Vector2(1.18, 2.2),
    new THREE.Vector2(1.3, 2.35),
    new THREE.Vector2(1.3, 2.65),
    new THREE.Vector2(0, 2.65),
  ];
  const vaultGeo = new THREE.LatheGeometry(points, 32);
  const vault = new THREE.Mesh(vaultGeo, shared.darkChassis);
  vault.castShadow = true;
  vault.receiveShadow = true;
  group.add(vault);

  // 3 metallic platter rings
  const statusMat = makeStatusMat(0x6366f1, 0.85);
  [0.75, 1.35, 1.95].forEach((y) => {
    const platter = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.14, 32), shared.brushedSteel);
    platter.position.y = y;
    group.add(platter);

    const glow = new THREE.Mesh(new THREE.TorusGeometry(1.26, 0.025, 8, 36), statusMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.y = y;
    group.add(glow);
  });

  const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.08, 12, 32), statusMat);
  capRing.rotation.x = Math.PI / 2;
  capRing.position.y = 2.68;
  group.add(capRing);

  const selectionRing = addSelectionRing(group, 1.8, shared.selectionRing);
  const hitbox = createHitbox('postgres-db', 2.8, 2.9, 2.8, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'postgres-db',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
  };
}

// 9. Prometheus Monitoring Server (Scraper tower + rotating radar dish)
export function buildPrometheus(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.0, 3.0);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 0.3, 8), shared.darkChassis);
  base.position.y = 0.15;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 1.55, 8), shared.trimPurple);
  body.position.y = 1.075;
  body.castShadow = true;
  group.add(body);

  const statusMat = makeStatusMat(0xf97316, 0.9);
  const coreBand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.16, 8), statusMat);
  coreBand.position.y = 1.35;
  group.add(coreBand);

  // Rotating scraper dish mount
  const dishPivot = new THREE.Group();
  dishPivot.position.set(0, 2.25, 0);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.65, 12), shared.brushedSteel);
  mast.position.y = -0.15;
  dishPivot.add(mast);

  const dishPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.4, 0.08),
    new THREE.Vector2(0.8, 0.28),
    new THREE.Vector2(0.85, 0.34),
  ];
  const dish = new THREE.Mesh(
    new THREE.LatheGeometry(dishPoints, 24),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.85,
      side: THREE.DoubleSide,
    })
  );
  dish.rotation.x = Math.PI / 3;
  dish.position.y = 0.25;
  dishPivot.add(dish);

  const emitter = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), statusMat);
  emitter.position.set(0, 0.48, 0.45);
  dishPivot.add(emitter);
  group.add(dishPivot);

  const selectionRing = addSelectionRing(group, 1.75, shared.selectionRing);
  const hitbox = createHitbox('prometheus', 2.6, 3.1, 2.6, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'prometheus',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
    radarDish: dishPivot,
  };
}

// 10. Grafana Monitoring Console (Angled multi-screen telemetry desk)
export function buildGrafana(
  pos: THREE.Vector3,
  shared: SharedMaterials,
  shadowTex: THREE.CanvasTexture,
  screenTex: THREE.CanvasTexture
): NodeRig {
  const group = new THREE.Group();
  group.position.copy(pos);
  addContactShadow(group, shadowTex, 3.6, 2.6);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.22, 1.6), shared.darkChassis);
  plinth.position.y = 0.11;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.25, 0.35), shared.brushedSteel);
  stand.position.set(0, 0.82, -0.2);
  stand.castShadow = true;
  group.add(stand);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.75, 0.14), shared.brushedSteel);
  frame.position.set(0, 1.65, 0);
  frame.rotation.x = -0.14;
  frame.castShadow = true;
  group.add(frame);

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.1,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.56), screenMat);
  screen.position.set(0, 1.65, 0.08);
  screen.rotation.x = -0.14;
  group.add(screen);

  const statusMat = makeStatusMat(0xa855f7, 0.85);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.12), statusMat);
  bar.position.set(0, 0.26, 0.65);
  group.add(bar);

  const selectionRing = addSelectionRing(group, 2.1, shared.selectionRing);
  const hitbox = createHitbox('grafana', 3.2, 2.7, 2.0, shared.hitboxMat);
  group.add(hitbox);

  return {
    id: 'grafana',
    group,
    hitbox,
    statusMaterials: [statusMat],
    selectionRing,
    basePosition: pos.clone(),
  };
}
