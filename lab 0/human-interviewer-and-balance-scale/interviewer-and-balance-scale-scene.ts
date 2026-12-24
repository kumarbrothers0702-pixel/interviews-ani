import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ALL_COINS,
  CameraPreset,
  CoinId,
  CoinLocation,
  InterviewerMood,
  ScaleOutcome,
} from './types';
import {
  createBlueprintBoardTexture,
  createBookSpineTexture,
  createBrandLogoTexture,
  createCitySkylineTexture,
  createCoinEdgeBumpTexture,
  createCoinFaceTexture,
  createCoinTrayTexture,
  createContactShadowTexture,
  createCyanRingGlowTexture,
  createExecutiveWalnutTextures,
  createLeatherChairTexture,
  createPageEdgeTexture,
} from './room-and-coin-textures';

export interface SceneCallbacks {
  onMoveCoin: (coinId: CoinId, destination: CoinLocation) => void;
  onSelectCoin: (coinId: CoinId | null) => void;
  onHoverActivity: (active: boolean, focusWorldX?: number) => void;
  onWeighAnimationComplete: (outcome: ScaleOutcome) => void;
  onCoinSound: (onMetal: boolean) => void;
  onSettleSound: (balanced: boolean) => void;
}

const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.94);
const _hitPoint = new THREE.Vector3();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _arcStart = new THREE.Vector3();
const _arcMid = new THREE.Vector3();
const _arcEnd = new THREE.Vector3();

const TRAY_TOP_Y = 0.068;
const TRAY_Z = 1.06;
const TRAY_SPACING = 0.42;
const COIN_RADIUS = 0.16;
const COIN_THICKNESS = 0.048;

const SCALE_CENTER_X = 0.18;
const SCALE_CENTER_Z = -0.26;
const SCALE_BEAM_Y = 1.18;
const BEAM_HALF_SPAN = 1.16;
const HANGER_DROP = 0.65;
const PAN_INNER_RADIUS = 0.45;
const PAN_RIM_RADIUS = 0.52;
const PAN_DROP_RADIUS = 0.78;

const MAX_TILT_RAD = THREE.MathUtils.degToRad(13.0);

function getTableSlotPos(coinId: CoinId, out: THREE.Vector3): THREE.Vector3 {
  const index = coinId - 1;
  const x = (index - 4) * TRAY_SPACING;
  return out.set(x, TRAY_TOP_Y + COIN_THICKNESS * 0.5, TRAY_Z);
}

const PAN_OFFSETS: ReadonlyArray<{ x: number; z: number; layer: number }> = [
  { x: 0, z: 0, layer: 0 },
  { x: -0.29, z: 0, layer: 0 },
  { x: 0.29, z: 0, layer: 0 },
  { x: 0, z: -0.27, layer: 0 },
  { x: 0, z: 0.27, layer: 0 },
  { x: -0.17, z: -0.14, layer: 1 },
  { x: 0.17, z: -0.14, layer: 1 },
  { x: -0.17, z: 0.15, layer: 1 },
  { x: 0.17, z: 0.15, layer: 1 },
];

function getPanCoinOffset(indexInPan: number, count: number): { x: number; z: number; layer: number } {
  if (count === 1) return { x: 0, z: 0, layer: 0 };
  if (count === 2) {
    return indexInPan === 0 ? { x: -0.185, z: 0.02, layer: 0 } : { x: 0.185, z: -0.02, layer: 0 };
  }
  if (count === 3) {
    const angle = (indexInPan / 3) * Math.PI * 2 - Math.PI / 2;
    return { x: Math.cos(angle) * 0.20, z: Math.sin(angle) * 0.20, layer: 0 };
  }
  if (count === 4) {
    const coords = [
      { x: -0.175, z: -0.175, layer: 0 },
      { x: 0.175, z: -0.175, layer: 0 },
      { x: -0.175, z: 0.175, layer: 0 },
      { x: 0.175, z: 0.175, layer: 0 },
    ];
    return coords[indexInPan] ?? PAN_OFFSETS[indexInPan];
  }
  return PAN_OFFSETS[indexInPan % PAN_OFFSETS.length];
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) return true;
    const ext = probe.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
    const gpu = String(probe.getParameter(param));
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

interface CoinMeshEntry {
  id: CoinId;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  haloMesh: THREE.Mesh;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  location: CoinLocation;
  slotIndex: number;
  slotCount: number;
  isHovered: boolean;
  isSelected: boolean;
  liftProgress: number;
}

interface StickmanRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  mouth: THREE.Mesh;
  leftArmPivot: THREE.Group;
  leftForearmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  penGroup: THREE.Group;
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  room: {
    pos: new THREE.Vector3(0.08, 2.08, 5.12),
    target: new THREE.Vector3(-0.08, 0.72, -0.25),
  },
  table: {
    pos: new THREE.Vector3(0.14, 2.75, 3.35),
    target: new THREE.Vector3(0.12, 0.34, 0.32),
  },
};

export class InterviewSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private disposables: Array<{ dispose: () => void }> = [];

  private beamPivot!: THREE.Group;
  private leftHangerPivot!: THREE.Group;
  private rightHangerPivot!: THREE.Group;
  private leftPanFloorAnchor!: THREE.Object3D;
  private rightPanFloorAnchor!: THREE.Object3D;
  private leftPanDropRing!: THREE.Mesh;
  private rightPanDropRing!: THREE.Mesh;
  private tableDropZone!: THREE.Mesh;
  private fulcrumGlowMat!: THREE.MeshStandardMaterial;
  private arcBeads: THREE.Mesh[] = [];
  private arcCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  );
  private blueprintMesh!: THREE.Mesh;

  private stickman!: StickmanRig;
  private coins: Map<CoinId, CoinMeshEntry> = new Map();
  private interactiveMeshes: THREE.Object3D[] = [];
  private matHitMesh!: THREE.Mesh;

  // Physics & animation state
  private beamAngle = 0;
  private beamVelocity = 0;
  private targetBeamAngle = 0;
  private weighingActive = false;
  private weighingElapsed = 0;
  private weighingDuration = 1.95;
  private pendingOutcome: ScaleOutcome = 'balanced';
  private settleSoundPlayed = false;

  private mood: InterviewerMood = 'idle';
  private interactiveEnabled = false;
  private selectedCoinId: CoinId | null = null;
  private hoveredCoinId: CoinId | null = null;
  private draggingCoinId: CoinId | null = null;
  private pointerDownCoinId: CoinId | null = null;
  private pointerDownScreen = { x: 0, y: 0 };
  private dragMoved = false;
  private hoveredDropZone: CoinLocation | null = null;
  private lastLookTargetX = 0;
  private blinkTimer = 3.0;
  private blinkProgress = 0;
  private animTime = 0;

  // Camera transition
  private cameraTransitioning = false;
  private camGoalPos = CAMERA_PRESETS.room.pos.clone();
  private camGoalTarget = CAMERA_PRESETS.room.target.clone();

  private frameId = 0;
  private disposed = false;
  private lastFrameMs = 0;
  private lastMoveRaycastMs = 0;
  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09101B');
    this.scene.fog = new THREE.Fog('#09101B', 10.5, 22);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    this.camera.position.copy(CAMERA_PRESETS.room.pos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.05);
    this.scene.environment = envTarget.texture;
    this.scene.environmentIntensity = 0.62;
    this.disposables.push(envTarget);
    pmrem.dispose();

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(CAMERA_PRESETS.room.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.7;
    this.controls.maxDistance = 6.9;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(26);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(78);
    this.controls.minAzimuthAngle = THREE.MathUtils.degToRad(-24);
    this.controls.maxAzimuthAngle = THREE.MathUtils.degToRad(24);
    this.controls.addEventListener('start', () => {
      this.cameraTransitioning = false;
    });
    this.controls.update();

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    this.buildLighting();
    this.buildNocturnalStudioRoom(maxAniso);
    this.buildExecutiveDeskAndProps(maxAniso);
    this.buildOrnateBalanceScale();
    this.buildDetailedInterviewer(maxAniso);
    this.buildCoins(maxAniso);
    this.buildArcIndicator();
    this.buildDropZones();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastFrameMs = performance.now();
    this.tick();
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private buildLighting(): void {
    // Rich warm-ceiling vs cool-nocturnal hemisphere contrast
    const hemi = new THREE.HemisphereLight('#6D94C4', '#4A2F1C', 0.85);
    hemi.position.set(0, 7, 0);
    this.scene.add(hemi);

    // Warm overhead amber key light (casting crisp shadows across coins & scale)
    const key = new THREE.DirectionalLight('#FFD196', 2.25);
    key.position.set(2.4, 5.8, 3.8);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 1.0;
    key.shadow.camera.far = 16;
    key.shadow.camera.left = -4.5;
    key.shadow.camera.right = 4.5;
    key.shadow.camera.top = 4.5;
    key.shadow.camera.bottom = -4.5;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    key.shadow.radius = 3;
    this.scene.add(key);

    // Cool blue night-window rim/fill from behind-left
    const coolFill = new THREE.DirectionalLight('#64B5F6', 0.95);
    coolFill.position.set(-4.6, 3.4, 2.2);
    this.scene.add(coolFill);

    // Subtle rim backlight catching interviewer shoulders & brass beam edges
    const rim = new THREE.DirectionalLight('#FFE0B2', 0.85);
    rim.position.set(1.2, 4.4, -4.4);
    this.scene.add(rim);

    // Cyan under-glow pool beneath the balance scale plinth
    const scaleCyanGlow = new THREE.PointLight('#38BDF8', 2.8, 4.2, 2);
    scaleCyanGlow.position.set(SCALE_CENTER_X, 0.34, SCALE_CENTER_Z + 0.15);
    this.scene.add(scaleCyanGlow);

    // Warm amber glow near bookshelf on left
    const shelfAmber = new THREE.PointLight('#FFB74D', 1.8, 4.5, 2);
    shelfAmber.position.set(-3.3, 1.4, -2.5);
    this.scene.add(shelfAmber);

    // Cool cyan glow from desktop geometric core on right
    const coreCyan = new THREE.PointLight('#38BDF8', 1.8, 3.6, 2);
    coreCyan.position.set(2.55, 0.95, -0.35);
    this.scene.add(coreCyan);
  }

  private buildNocturnalStudioRoom(maxAniso: number): void {
    const darkWallMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#141B26', roughness: 0.86, metalness: 0.08 }),
    );
    const woodTrimMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#2B1B12', roughness: 0.62, metalness: 0.08 }),
    );
    const floorMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#0C1119', roughness: 0.78 }),
    );

    const floor = new THREE.Mesh(this.track(new THREE.PlaneGeometry(24, 24)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.6;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Back wall sections framing the nocturnal city skyline window
    const wallRight = new THREE.Mesh(this.track(new THREE.BoxGeometry(5.6, 8.2, 0.25)), darkWallMat);
    wallRight.position.set(3.2, 2.3, -3.55);
    this.scene.add(wallRight);

    const wallLeft = new THREE.Mesh(this.track(new THREE.BoxGeometry(4.2, 8.2, 0.25)), darkWallMat);
    wallLeft.position.set(-4.6, 2.3, -3.55);
    this.scene.add(wallLeft);

    const headerBeam = new THREE.Mesh(this.track(new THREE.BoxGeometry(16, 1.3, 0.5)), darkWallMat);
    headerBeam.position.set(0, 4.15, -3.35);
    this.scene.add(headerBeam);

    // Recessed warm amber architectural ceiling light panels
    const panelEmissive = this.track(
      new THREE.MeshBasicMaterial({ color: '#FFD492' }),
    );
    [-1.4, 0.85, 2.85].forEach((px) => {
      const strip = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.15, 0.08, 0.48)), panelEmissive);
      strip.position.set(px, 3.48, -2.15);
      this.scene.add(strip);
    });

    // Side walls
    const sideL = new THREE.Mesh(this.track(new THREE.PlaneGeometry(14, 9)), darkWallMat);
    sideL.rotation.y = Math.PI / 2;
    sideL.position.set(-6.4, 2.5, 1.5);
    this.scene.add(sideL);

    const sideR = new THREE.Mesh(this.track(new THREE.PlaneGeometry(14, 9)), darkWallMat);
    sideR.rotation.y = -Math.PI / 2;
    sideR.position.set(6.4, 2.5, 1.5);
    this.scene.add(sideR);

    // Tall panoramic city skyline window behind interviewer
    const skylineTex = this.track(createCitySkylineTexture(maxAniso));
    const skyline = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(5.6, 5.2)),
      this.track(new THREE.MeshBasicMaterial({ map: skylineTex })),
    );
    skyline.position.set(-0.65, 1.75, -3.85);
    this.scene.add(skyline);

    // Dark steel mullions across window
    const mullionMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#101620', roughness: 0.4, metalness: 0.72 }),
    );
    [-2.5, -0.65, 0.45].forEach((mx) => {
      const vBar = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.11, 5.4, 0.14)), mullionMat);
      vBar.position.set(mx, 1.75, -3.52);
      this.scene.add(vBar);
    });

    // Left illuminated walnut bookcase with books & metallic collector sculpture
    const shelfGroup = new THREE.Group();
    shelfGroup.position.set(-3.35, -0.1, -2.85);
    shelfGroup.rotation.y = 0.25;
    this.scene.add(shelfGroup);

    const shelfBack = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.75, 4.2, 0.08)), woodTrimMat);
    shelfBack.position.set(0, 1.2, -0.22);
    shelfGroup.add(shelfBack);

    const shelfGlowMat = this.track(new THREE.MeshBasicMaterial({ color: '#FFBC6B' }));
    [0.55, 1.32, 2.15, 2.95].forEach((sy, idx) => {
      const plank = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.72, 0.07, 0.46)), woodTrimMat);
      plank.position.set(0, sy, 0);
      shelfGroup.add(plank);

      if (idx < 3) {
        const strip = new THREE.Mesh(this.track(new THREE.BoxGeometry(1.56, 0.02, 0.04)), shelfGlowMat);
        strip.position.set(0, sy + 0.7, -0.16);
        shelfGroup.add(strip);
      }
    });

    // Populate shelf books
    const bookColors = ['#6F2A22', '#263954', '#5A412A', '#3B4A38', '#4E314A', '#2D323A'];
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.08 + (i % 3) * 0.02, 0.44 + (i % 2) * 0.08, 0.28)),
        this.track(new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.75 })),
      );
      b.position.set(-0.66 + i * 0.12, 2.42, 0.02);
      shelfGroup.add(b);
    }
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(0.1, 0.42, 0.26)),
        this.track(new THREE.MeshStandardMaterial({ color: bookColors[(i + 2) % bookColors.length], roughness: 0.75 })),
      );
      b.position.set(-0.62 + i * 0.14, 0.80, 0.04);
      shelfGroup.add(b);
    }

    // Small sculpted metallic collector helmet/bust prop on middle shelf (warm crimson & gold)
    const bustGroup = new THREE.Group();
    bustGroup.position.set(0.32, 1.66, 0.04);
    shelfGroup.add(bustGroup);
    const bustRed = this.track(new THREE.MeshStandardMaterial({ color: '#8F2420', metalness: 0.82, roughness: 0.24 }));
    const bustGold = this.track(new THREE.MeshStandardMaterial({ color: '#E0AE42', metalness: 0.92, roughness: 0.22 }));
    const bustHead = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.20, 20, 16)), bustRed);
    bustHead.scale.set(0.86, 1.12, 0.94);
    bustGroup.add(bustHead);
    const visor = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.21, 0.23, 0.08)), bustGold);
    visor.position.set(0, 0.0, 0.15);
    bustGroup.add(visor);
    const eyeGlow = this.track(new THREE.MeshBasicMaterial({ color: '#D8F5FF' }));
    const eL = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 0.018, 0.02)), eyeGlow);
    eL.position.set(-0.05, 0.03, 0.195);
    bustGroup.add(eL);
    const eR = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 0.018, 0.02)), eyeGlow);
    eR.position.set(0.05, 0.03, 0.195);
    bustGroup.add(eR);

    // Floating holographic cyan blueprint board on right-rear wall
    const bpTex = this.track(createBlueprintBoardTexture(maxAniso));
    const bpGroup = new THREE.Group();
    bpGroup.position.set(1.98, 2.02, -2.92);
    bpGroup.rotation.y = -0.24;
    this.scene.add(bpGroup);

    const bpMesh = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(1.42, 1.78)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: bpTex,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
        }),
      ),
    );
    bpGroup.add(bpMesh);
    this.blueprintMesh = bpMesh;

    // Subtle botanical indoor plant leaves framing upper-left & bottom-left edge
    const leafMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#244A2B', roughness: 0.62, side: THREE.DoubleSide }),
    );
    const addFoliageCluster = (cx: number, cy: number, cz: number, scale: number) => {
      const cluster = new THREE.Group();
      cluster.position.set(cx, cy, cz);
      for (let i = 0; i < 6; i++) {
        const leaf = new THREE.Mesh(
          this.track(new THREE.ConeGeometry(0.11 * scale, 0.42 * scale, 5)),
          leafMat,
        );
        leaf.scale.set(1.0, 1.0, 0.18);
        const a = (i / 6) * Math.PI * 1.4 - 0.5;
        leaf.position.set(Math.cos(a) * 0.22 * scale, Math.sin(a) * 0.15 * scale, i * 0.04);
        leaf.rotation.set(0.35 + (i % 2) * 0.2, a * 0.4, -0.7 + i * 0.28);
        cluster.add(leaf);
      }
      this.scene.add(cluster);
    };
    addFoliageCluster(-2.45, 3.05, -2.55, 0.95);
    addFoliageCluster(-2.95, 0.18, 2.05, 1.15);
  }

  private buildExecutiveDeskAndProps(maxAniso: number): void {
    const wood = createExecutiveWalnutTextures(maxAniso);
    this.track(wood.map);
    this.track(wood.roughnessMap);
    this.track(wood.bumpMap);

    const deskTopMat = this.track(
      new THREE.MeshPhysicalMaterial({
        map: wood.map,
        roughnessMap: wood.roughnessMap,
        bumpMap: wood.bumpMap,
        bumpScale: 0.008,
        roughness: 0.48,
        metalness: 0.06,
        clearcoat: 0.28,
        clearcoatRoughness: 0.32,
      }),
    );

    const deskGroup = new THREE.Group();
    this.scene.add(deskGroup);

    // Massive executive walnut slab
    const slab = new THREE.Mesh(this.track(new THREE.BoxGeometry(7.2, 0.18, 3.35)), deskTopMat);
    slab.position.set(0, -0.09, 0.22);
    slab.receiveShadow = true;
    slab.castShadow = true;
    deskGroup.add(slab);

    // Brushed metallic front edge molding strip
    const trimMetal = this.track(
      new THREE.MeshStandardMaterial({ color: '#455162', metalness: 0.85, roughness: 0.34 }),
    );
    const frontTrim = new THREE.Mesh(this.track(new THREE.BoxGeometry(7.22, 0.04, 0.04)), trimMetal);
    frontTrim.position.set(0, -0.03, 1.895);
    deskGroup.add(frontTrim);

    // Foreground machined gunmetal coin tray (9 recessed wells)
    const trayTex = this.track(createCoinTrayTexture(maxAniso));
    const trayFrameMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#27313D', metalness: 0.78, roughness: 0.34 }),
    );
    const trayTopMat = this.track(
      new THREE.MeshStandardMaterial({ map: trayTex, metalness: 0.55, roughness: 0.42 }),
    );

    const trayMesh = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(4.36, TRAY_TOP_Y, 0.74)),
      [trayFrameMat, trayFrameMat, trayTopMat, trayFrameMat, trayFrameMat, trayFrameMat],
    );
    trayMesh.position.set(0, TRAY_TOP_Y * 0.5, TRAY_Z);
    trayMesh.castShadow = true;
    trayMesh.receiveShadow = true;
    deskGroup.add(trayMesh);
    this.matHitMesh = trayMesh;
    this.interactiveMeshes.push(trayMesh);

    // Invisible wide desk surface hit target for easy "drop back to table"
    const deskDropHit = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(6.8, 0.02, 2.8)),
      this.track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    deskDropHit.position.set(0, 0.01, 0.45);
    deskGroup.add(deskDropHit);
    this.interactiveMeshes.push(deskDropHit);

    // Soft bevel rim bars framing the coin tray
    const frontBar = new THREE.Mesh(this.track(new THREE.BoxGeometry(4.42, 0.048, 0.055)), trimMetal);
    frontBar.position.set(0, 0.024, TRAY_Z + 0.375);
    deskGroup.add(frontBar);

    const backBar = new THREE.Mesh(this.track(new THREE.BoxGeometry(4.42, 0.048, 0.055)), trimMetal);
    backBar.position.set(0, 0.024, TRAY_Z - 0.375);
    deskGroup.add(backBar);

    // RIGHT-SIDE HARDCOVER BOOKS STACK: "Algorithms" & "Problem Solving" & "Interview Prep"
    const bookGroup = new THREE.Group();
    bookGroup.position.set(2.42, 0, 0.04);
    bookGroup.rotation.y = -0.32;
    deskGroup.add(bookGroup);

    const pageTex = this.track(createPageEdgeTexture(maxAniso));
    const pageMat = this.track(new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.92 }));

    const buildBook = (
      title: string,
      colorHex: string,
      accentHex: string,
      w: number,
      h: number,
      d: number,
      yBottom: number,
      rotY: number,
    ) => {
      const spineTex = this.track(createBookSpineTexture(title, colorHex, accentHex, maxAniso));
      const coverMat = this.track(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.68 }));
      const spineMat = this.track(new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.56 }));

      const b = new THREE.Mesh(
        this.track(new THREE.BoxGeometry(w, h, d)),
        [pageMat, pageMat, coverMat, coverMat, spineMat, coverMat],
      );
      b.position.y = yBottom + h * 0.5;
      b.rotation.y = rotY;
      b.castShadow = true;
      b.receiveShadow = true;
      bookGroup.add(b);
      return yBottom + h;
    };

    let stackY = 0;
    stackY = buildBook('Interview Prep', '#3E2B1E', '#573D2B', 1.28, 0.14, 0.88, stackY, 0.08);
    stackY = buildBook('Problem Solving', '#1B385C', '#284E7D', 1.24, 0.18, 0.84, stackY, -0.04);
    stackY = buildBook('Algorithms', '#7B2D24', '#A24032', 1.18, 0.21, 0.80, stackY, 0.03);

    // Sleek glowing cyan geometric core sculpture perched atop the book stack
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0.06, stackY + 0.02, -0.08);
    coreGroup.rotation.y = 0.12;
    bookGroup.add(coreGroup);

    const standMat = this.track(new THREE.MeshStandardMaterial({ color: '#141921', roughness: 0.35, metalness: 0.82 }));
    const standBase = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 24)), standMat);
    standBase.position.y = 0.03;
    coreGroup.add(standBase);

    const standArm = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.06, 0.22, 0.06)), standMat);
    standArm.position.set(0, 0.14, -0.06);
    coreGroup.add(standArm);

    const housing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.21, 0.038, 14, 36)),
      standMat,
    );
    housing.position.set(0, 0.30, 0);
    coreGroup.add(housing);

    const glowingRing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.155, 0.026, 12, 32)),
      this.track(new THREE.MeshBasicMaterial({ color: '#7CE8FF' })),
    );
    glowingRing.position.set(0, 0.30, 0.01);
    coreGroup.add(glowingRing);

    const innerTri = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.04, 0.115, 3)),
      this.track(new THREE.MeshBasicMaterial({ color: '#E0F7FF', side: THREE.DoubleSide })),
    );
    innerTri.rotation.z = -Math.PI / 2;
    innerTri.position.set(0, 0.30, 0.02);
    coreGroup.add(innerTri);

    // Subtle desk mat contact shadow under coin tray
    const shadowTex = this.track(createContactShadowTexture());
    const trayShadow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.85, 1.05)),
      this.track(new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.65, depthWrite: false })),
    );
    trayShadow.rotation.x = -Math.PI / 2;
    trayShadow.position.set(0, 0.005, TRAY_Z);
    deskGroup.add(trayShadow);
  }

  private buildOrnateBalanceScale(): void {
    const scaleRoot = new THREE.Group();
    scaleRoot.position.set(SCALE_CENTER_X, 0, SCALE_CENTER_Z);
    this.scene.add(scaleRoot);

    const plinthMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: '#19212D',
        roughness: 0.36,
        metalness: 0.64,
        clearcoat: 0.4,
      }),
    );
    const goldBrassMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: '#E6B64B',
        metalness: 0.94,
        roughness: 0.20,
        clearcoat: 0.35,
      }),
    );
    const darkBrassMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#8A6320', metalness: 0.90, roughness: 0.32 }),
    );
    const panFeltMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#1F242C', roughness: 0.92 }),
    );

    // Concentric glowing cyan LED rings flush under the balance scale plinth!
    const ringTex = this.track(createCyanRingGlowTexture());
    const baseGlow = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(2.6, 1.4)),
      this.track(
        new THREE.MeshBasicMaterial({
          map: ringTex,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    baseGlow.rotation.x = -Math.PI / 2;
    baseGlow.position.y = 0.012;
    scaleRoot.add(baseGlow);

    // Stepped oval-ish beveled dark plinth
    const plinthLower = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.95, 1.04, 0.075, 48)),
      plinthMat,
    );
    plinthLower.scale.set(1.22, 1, 0.66);
    plinthLower.position.y = 0.038;
    plinthLower.castShadow = true;
    plinthLower.receiveShadow = true;
    scaleRoot.add(plinthLower);

    // Crisp glowing cyan bezel ring inset around upper plinth
    const cyanRingMat = this.track(new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
    const plinthRing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.84, 0.014, 10, 56)),
      cyanRingMat,
    );
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.scale.set(1.22, 0.66, 1);
    plinthRing.position.y = 0.078;
    scaleRoot.add(plinthRing);

    const innerCyanRing = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.38, 0.015, 10, 48)),
      cyanRingMat,
    );
    innerCyanRing.rotation.x = Math.PI / 2;
    innerCyanRing.position.y = 0.088;
    scaleRoot.add(innerCyanRing);

    // Stepped gold collar base
    const basePoints = [
      new THREE.Vector2(0.34, 0.0),
      new THREE.Vector2(0.34, 0.04),
      new THREE.Vector2(0.28, 0.09),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.11, 0.22),
      new THREE.Vector2(0.08, 0.34),
      new THREE.Vector2(0.105, 0.44),
      new THREE.Vector2(0.068, 0.54),
      new THREE.Vector2(0.056, 0.88),
      new THREE.Vector2(0.092, 0.96),
      new THREE.Vector2(0.072, 1.05),
      new THREE.Vector2(0.048, 1.12),
    ];
    const pillar = new THREE.Mesh(this.track(new THREE.LatheGeometry(basePoints, 36)), goldBrassMat);
    pillar.position.y = 0.08;
    pillar.castShadow = true;
    scaleRoot.add(pillar);

    // Central beam pivot assembly
    this.beamPivot = new THREE.Group();
    this.beamPivot.position.set(0, SCALE_BEAM_Y, 0);
    scaleRoot.add(this.beamPivot);

    // Ornate sculpted arched beam using ExtrudeGeometry
    const beamShape = new THREE.Shape();
    beamShape.moveTo(-BEAM_HALF_SPAN - 0.10, 0.01);
    beamShape.quadraticCurveTo(-BEAM_HALF_SPAN, 0.11, -BEAM_HALF_SPAN + 0.12, 0.06);
    beamShape.lineTo(-0.28, 0.095);
    beamShape.quadraticCurveTo(0, 0.18, 0.28, 0.095);
    beamShape.lineTo(BEAM_HALF_SPAN - 0.12, 0.06);
    beamShape.quadraticCurveTo(BEAM_HALF_SPAN, 0.11, BEAM_HALF_SPAN + 0.10, 0.01);
    beamShape.lineTo(BEAM_HALF_SPAN + 0.06, -0.04);
    beamShape.lineTo(0.24, -0.045);
    beamShape.quadraticCurveTo(0, -0.10, -0.24, -0.045);
    beamShape.lineTo(-BEAM_HALF_SPAN - 0.06, -0.04);
    beamShape.closePath();

    const beamGeo = this.track(
      new THREE.ExtrudeGeometry(beamShape, {
        depth: 0.062,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.012,
        bevelSegments: 3,
      }),
    );
    beamGeo.translate(0, 0, -0.031);
    const beamMesh = new THREE.Mesh(beamGeo, goldBrassMat);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    this.beamPivot.add(beamMesh);

    // Central fulcrum ring housing with glowing cyan precision jewel!
    const fulcrumRing = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.11, 0.11, 0.14, 28)),
      plinthMat,
    );
    fulcrumRing.rotation.x = Math.PI / 2;
    this.beamPivot.add(fulcrumRing);

    this.fulcrumGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: '#7CE8FF',
        emissive: '#38BDF8',
        emissiveIntensity: 1.65,
        roughness: 0.15,
      }),
    );
    const fulcrumJewel = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.056, 20, 16)),
      this.fulcrumGlowMat,
    );
    fulcrumJewel.position.z = 0.058;
    this.beamPivot.add(fulcrumJewel);

    // Top ornamental spire finial above fulcrum
    const finial = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.044, 0.24, 16)),
      goldBrassMat,
    );
    finial.position.y = 0.24;
    this.beamPivot.add(finial);
    const finialOrb = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.045, 16, 12)),
      goldBrassMat,
    );
    finialOrb.position.y = 0.36;
    this.beamPivot.add(finialOrb);

    // Subtle pointer triangle below fulcrum
    const pointer = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.022, 0.24, 12)),
      goldBrassMat,
    );
    pointer.rotation.z = Math.PI;
    pointer.position.set(0, -0.22, 0.048);
    this.beamPivot.add(pointer);

    // Build hanger with real interlocking 3D golden chain links!
    const linkGeo = this.track(new THREE.TorusGeometry(0.018, 0.0055, 6, 12));
    const buildHanger = (sideX: number, label: 'left' | 'right') => {
      const hangerPivot = new THREE.Group();
      hangerPivot.position.set(sideX, -0.02, 0);
      this.beamPivot.add(hangerPivot);

      const hook = new THREE.Mesh(
        this.track(new THREE.TorusGeometry(0.044, 0.012, 10, 20)),
        goldBrassMat,
      );
      hangerPivot.add(hook);

      const chainAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
      chainAngles.forEach((ang) => {
        const start = new THREE.Vector3(0, -0.04, 0);
        const end = new THREE.Vector3(
          Math.cos(ang) * (PAN_RIM_RADIUS - 0.02),
          -HANGER_DROP + 0.032,
          Math.sin(ang) * (PAN_RIM_RADIUS - 0.02),
        );
        const delta = end.clone().sub(start);
        const linksCount = 15;
        for (let i = 0; i < linksCount; i++) {
          const frac = (i + 0.5) / linksCount;
          const link = new THREE.Mesh(linkGeo, i % 2 === 0 ? goldBrassMat : darkBrassMat);
          link.position.copy(start).addScaledVector(delta, frac);
          link.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
          if (i % 2 === 1) {
            link.rotateY(Math.PI / 2);
          }
          link.castShadow = true;
          hangerPivot.add(link);
        }

        const lug = new THREE.Mesh(this.track(new THREE.SphereGeometry(0.022, 10, 8)), goldBrassMat);
        lug.position.copy(end);
        hangerPivot.add(lug);
      });

      // Polished dished gold weighing pan
      const panPts = [
        new THREE.Vector2(0.0, -0.048),
        new THREE.Vector2(0.32, -0.048),
        new THREE.Vector2(PAN_INNER_RADIUS, -0.018),
        new THREE.Vector2(PAN_RIM_RADIUS, 0.036),
        new THREE.Vector2(PAN_RIM_RADIUS + 0.024, 0.036),
        new THREE.Vector2(PAN_INNER_RADIUS + 0.018, -0.035),
        new THREE.Vector2(0.30, -0.068),
        new THREE.Vector2(0.0, -0.068),
      ];
      const panMesh = new THREE.Mesh(this.track(new THREE.LatheGeometry(panPts, 48)), goldBrassMat);
      panMesh.position.y = -HANGER_DROP;
      panMesh.castShadow = true;
      panMesh.receiveShadow = true;
      hangerPivot.add(panMesh);

      // Subtle dark slate liner inside pan for coin readability
      const liner = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(0.41, 0.37, 0.012, 40)),
        panFeltMat,
      );
      liner.position.y = -HANGER_DROP - 0.034;
      liner.receiveShadow = true;
      hangerPivot.add(liner);

      const floorAnchor = new THREE.Object3D();
      floorAnchor.position.set(0, -HANGER_DROP - 0.024, 0);
      hangerPivot.add(floorAnchor);

      const hitCyl = new THREE.Mesh(
        this.track(new THREE.CylinderGeometry(PAN_RIM_RADIUS + 0.18, PAN_RIM_RADIUS + 0.18, 0.6, 24)),
        this.track(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hitCyl.position.y = -HANGER_DROP + 0.18;
      hitCyl.userData = { dropZone: label };
      hangerPivot.add(hitCyl);
      this.interactiveMeshes.push(hitCyl);

      const dropRing = new THREE.Mesh(
        this.track(new THREE.RingGeometry(PAN_RIM_RADIUS + 0.04, PAN_RIM_RADIUS + 0.12, 48)),
        this.track(
          new THREE.MeshBasicMaterial({
            color: '#38BDF8',
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      dropRing.rotation.x = -Math.PI / 2;
      dropRing.position.y = -HANGER_DROP + 0.04;
      hangerPivot.add(dropRing);

      return { hangerPivot, floorAnchor, dropRing };
    };

    const left = buildHanger(-BEAM_HALF_SPAN, 'left');
    this.leftHangerPivot = left.hangerPivot;
    this.leftPanFloorAnchor = left.floorAnchor;
    this.leftPanDropRing = left.dropRing;

    const right = buildHanger(BEAM_HALF_SPAN, 'right');
    this.rightHangerPivot = right.hangerPivot;
    this.rightPanFloorAnchor = right.floorAnchor;
    this.rightPanDropRing = right.dropRing;
  }

  private buildDetailedInterviewer(maxAniso: number): void {
    // Positioned left-rear behind the executive desk, angled warmly toward the scale & candidate
    const root = new THREE.Group();
    root.position.set(-1.82, -0.04, -1.04);
    root.rotation.y = 0.44;
    this.scene.add(root);

    // Tufted cognac leather executive swivel chair behind interviewer
    const chairTex = this.track(createLeatherChairTexture(maxAniso));
    const chairMat = this.track(
      new THREE.MeshStandardMaterial({ map: chairTex, roughness: 0.56, metalness: 0.06 }),
    );
    const chairBack = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.18, 1.48, 0.22)),
      chairMat,
    );
    chairBack.position.set(0, 1.05, -0.34);
    chairBack.rotation.x = -0.08;
    chairBack.castShadow = true;
    root.add(chairBack);

    const chairHeadrest = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.59, 0.59, 0.22, 24, 1, false, 0, Math.PI)),
      chairMat,
    );
    chairHeadrest.rotation.z = Math.PI / 2;
    chairHeadrest.rotation.y = Math.PI / 2;
    chairHeadrest.scale.set(1, 1, 0.46);
    chairHeadrest.position.set(0, 1.74, -0.39);
    root.add(chairHeadrest);

    const vestMat = this.track(new THREE.MeshStandardMaterial({ color: '#1F242D', roughness: 0.80 }));
    const shirtMat = this.track(new THREE.MeshStandardMaterial({ color: '#F4F6FA', roughness: 0.62 }));
    const porcelainMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: '#F2F5F9',
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.25,
      }),
    );
    const charcoalMat = this.track(
      new THREE.MeshStandardMaterial({ color: '#161B23', roughness: 0.42, metalness: 0.35 }),
    );
    const tieMat = this.track(new THREE.MeshStandardMaterial({ color: '#1D293A', roughness: 0.58 }));
    const cyanPinMat = this.track(new THREE.MeshBasicMaterial({ color: '#38BDF8' }));

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.22, 0);
    root.add(torsoGroup);

    // Waistcoat / vested tailored torso
    const vestBody = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.28, 0.25, 0.82, 22)),
      vestMat,
    );
    vestBody.scale.set(1.18, 1, 0.68);
    vestBody.position.y = 0.46;
    vestBody.castShadow = true;
    torsoGroup.add(vestBody);

    // White dress shirt V neck & slim dark tie
    const shirtV = new THREE.Mesh(
      this.track(new THREE.ConeGeometry(0.16, 0.48, 3)),
      shirtMat,
    );
    shirtV.rotateZ(Math.PI);
    shirtV.scale.set(1.0, 1.0, 0.28);
    shirtV.position.set(0, 0.68, 0.17);
    torsoGroup.add(shirtV);

    const tie = new THREE.Mesh(this.track(new THREE.BoxGeometry(0.056, 0.38, 0.03)), tieMat);
    tie.position.set(0, 0.62, 0.195);
    torsoGroup.add(tie);
    const tieKnot = new THREE.Mesh(this.track(new THREE.OctahedronGeometry(0.04)), tieMat);
    tieKnot.position.set(0, 0.82, 0.195);
    torsoGroup.add(tieKnot);

    // Glowing cyan "P" lapel pin on vest
    const lapelPin = new THREE.Mesh(
      this.track(new THREE.RingGeometry(0.02, 0.036, 16)),
      cyanPinMat,
    );
    lapelPin.position.set(0.125, 0.62, 0.20);
    torsoGroup.add(lapelPin);

    // Crisp shoulder yoke
    const shoulders = new THREE.Mesh(
      this.track(new THREE.CapsuleGeometry(0.08, 0.56, 8, 16)),
      shirtMat,
    );
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.86, 0);
    shoulders.castShadow = true;
    torsoGroup.add(shoulders);

    // Head group with headphones, glasses, expressive blinking eyes, and smiling/speaking mouth
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.98, 0.02);
    torsoGroup.add(headGroup);

    const neck = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.058, 0.062, 0.18, 16)),
      porcelainMat,
    );
    neck.position.y = 0.08;
    headGroup.add(neck);

    const headSphere = new THREE.Mesh(
      this.track(new THREE.SphereGeometry(0.35, 36, 28)),
      porcelainMat,
    );
    headSphere.scale.set(1.02, 1.0, 0.96);
    headSphere.position.y = 0.44;
    headSphere.castShadow = true;
    headGroup.add(headSphere);

    // Pro studio headphones (matte charcoal headband + padded earcups)
    const headband = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.365, 0.042, 12, 32, Math.PI * 1.05)),
      charcoalMat,
    );
    headband.position.set(0, 0.45, 0);
    headband.rotation.z = -0.025;
    headGroup.add(headband);

    const earCupGeo = this.track(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 22));
    const leftCup = new THREE.Mesh(earCupGeo, charcoalMat);
    leftCup.rotation.z = Math.PI / 2;
    leftCup.position.set(-0.36, 0.44, 0.02);
    headGroup.add(leftCup);

    const rightCup = new THREE.Mesh(earCupGeo, charcoalMat);
    rightCup.rotation.z = Math.PI / 2;
    rightCup.position.set(0.36, 0.44, 0.02);
    headGroup.add(rightCup);

    // Stylish round black glasses frames
    const rimGeo = this.track(new THREE.TorusGeometry(0.088, 0.015, 10, 28));
    const leftRim = new THREE.Mesh(rimGeo, charcoalMat);
    leftRim.position.set(-0.112, 0.47, 0.325);
    headGroup.add(leftRim);

    const rightRim = new THREE.Mesh(rimGeo, charcoalMat);
    rightRim.position.set(0.112, 0.47, 0.325);
    headGroup.add(rightRim);

    const bridge = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.06, 0.018, 0.018)),
      charcoalMat,
    );
    bridge.position.set(0, 0.48, 0.33);
    headGroup.add(bridge);

    // Expressive dark eyes (animated blinking)
    const eyeGeo = this.track(new THREE.SphereGeometry(0.036, 16, 12));
    const leftEye = new THREE.Mesh(eyeGeo, charcoalMat);
    leftEye.position.set(-0.112, 0.47, 0.315);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, charcoalMat);
    rightEye.position.set(0.112, 0.47, 0.315);
    headGroup.add(rightEye);

    // Friendly eyebrows
    const browGeo = this.track(new THREE.BoxGeometry(0.09, 0.016, 0.016));
    const leftBrow = new THREE.Mesh(browGeo, charcoalMat);
    leftBrow.position.set(-0.112, 0.59, 0.315);
    leftBrow.rotation.z = 0.08;
    headGroup.add(leftBrow);

    const rightBrow = new THREE.Mesh(browGeo, charcoalMat);
    rightBrow.position.set(0.112, 0.59, 0.315);
    rightBrow.rotation.z = -0.08;
    headGroup.add(rightBrow);

    // Friendly curved smile / speaking mouth
    const mouth = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(0.072, 0.016, 8, 18, Math.PI)),
      charcoalMat,
    );
    mouth.rotation.z = Math.PI;
    mouth.position.set(0, 0.31, 0.325);
    headGroup.add(mouth);

    // Articulated white stickman arms
    const makeArm = (side: -1 | 1) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(side * 0.38, 0.84, 0.0);
      torsoGroup.add(armPivot);

      const upper = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.048, 0.34, 8, 12)),
        shirtMat,
      );
      upper.position.y = -0.20;
      upper.castShadow = true;
      armPivot.add(upper);

      const elbowJoint = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.052, 12, 10)),
        porcelainMat,
      );
      elbowJoint.position.y = -0.40;
      armPivot.add(elbowJoint);

      const forearmPivot = new THREE.Group();
      forearmPivot.position.set(0, -0.40, 0);
      armPivot.add(forearmPivot);

      const forearm = new THREE.Mesh(
        this.track(new THREE.CapsuleGeometry(0.042, 0.32, 8, 12)),
        porcelainMat,
      );
      forearm.position.y = -0.18;
      forearm.castShadow = true;
      forearmPivot.add(forearm);

      const hand = new THREE.Mesh(
        this.track(new THREE.SphereGeometry(0.062, 14, 12)),
        porcelainMat,
      );
      hand.scale.set(0.95, 1.15, 0.72);
      hand.position.y = -0.38;
      forearmPivot.add(hand);

      return { armPivot, forearmPivot };
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    const penGroup = new THREE.Group();
    penGroup.position.set(0, -0.39, 0.05);
    penGroup.rotation.x = Math.PI / 2.2;
    const penBarrel = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.012, 0.008, 0.22, 10)),
      this.track(new THREE.MeshStandardMaterial({ color: '#E0AE42', metalness: 0.9, roughness: 0.22 })),
    );
    penGroup.add(penBarrel);
    rightArm.forearmPivot.add(penGroup);

    // Tablet/laptop with glowing amber "P" emblem on desk directly before interviewer
    const tabletGroup = new THREE.Group();
    tabletGroup.position.set(-1.55, 0.02, -0.42);
    tabletGroup.rotation.y = 0.44;
    this.scene.add(tabletGroup);

    const woodPad = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(1.12, 0.04, 0.62)),
      this.track(new THREE.MeshStandardMaterial({ color: '#3E2719', roughness: 0.65 })),
    );
    tabletGroup.add(woodPad);

    const tabletLogoTex = this.track(createBrandLogoTexture('#141A23', '#F59E0B', maxAniso));
    const tabletBody = new THREE.Mesh(
      this.track(new THREE.BoxGeometry(0.68, 0.44, 0.036)),
      [
        charcoalMat,
        charcoalMat,
        charcoalMat,
        charcoalMat,
        this.track(new THREE.MeshBasicMaterial({ map: tabletLogoTex })),
        charcoalMat,
      ],
    );
    tabletBody.position.set(0.08, 0.23, 0.06);
    tabletBody.rotation.x = -0.22;
    tabletBody.castShadow = true;
    tabletGroup.add(tabletBody);

    // Matte black ceramic coffee mug with amber "P" logo
    const mugTex = this.track(createBrandLogoTexture('#171B22', '#F59E0B', maxAniso));
    const mugBody = new THREE.Mesh(
      this.track(new THREE.CylinderGeometry(0.11, 0.105, 0.22, 24)),
      this.track(new THREE.MeshStandardMaterial({ map: mugTex, roughness: 0.42 })),
    );
    mugBody.position.set(-0.34, 0.13, 0.08);
    mugBody.rotation.y = -0.5;
    mugBody.castShadow = true;
    tabletGroup.add(mugBody);

    this.stickman = {
      root,
      torsoGroup,
      headGroup,
      leftEye,
      rightEye,
      mouth,
      leftArmPivot: leftArm.armPivot,
      leftForearmPivot: leftArm.forearmPivot,
      rightArmPivot: rightArm.armPivot,
      rightForearmPivot: rightArm.forearmPivot,
      penGroup,
    };
  }

  private buildCoins(maxAniso: number): void {
    const edgeBump = this.track(createCoinEdgeBumpTexture(maxAniso));
    const edgeMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: '#E6AF38',
        metalness: 0.94,
        roughness: 0.22,
        bumpMap: edgeBump,
        bumpScale: 0.012,
      }),
    );

    const coinGeo = this.track(new THREE.CylinderGeometry(COIN_RADIUS, COIN_RADIUS, COIN_THICKNESS, 42));
    const haloGeo = this.track(new THREE.RingGeometry(COIN_RADIUS + 0.018, COIN_RADIUS + 0.085, 36));
    const shadowTex = this.track(createContactShadowTexture());
    const shadowGeo = this.track(new THREE.PlaneGeometry(COIN_RADIUS * 2.5, COIN_RADIUS * 2.5));

    ALL_COINS.forEach((id) => {
      const group = new THREE.Group();
      const startPos = getTableSlotPos(id, new THREE.Vector3());
      group.position.copy(startPos);
      this.scene.add(group);

      const faceTex = this.track(createCoinFaceTexture(id, maxAniso));
      const faceMat = this.track(
        new THREE.MeshPhysicalMaterial({
          map: faceTex,
          metalness: 0.88,
          roughness: 0.20,
          clearcoat: 0.35,
          clearcoatRoughness: 0.22,
        }),
      );

      const coinMesh = new THREE.Mesh(coinGeo, [edgeMat, faceMat, faceMat]);
      coinMesh.castShadow = true;
      coinMesh.receiveShadow = true;
      coinMesh.userData = { coinId: id };
      group.add(coinMesh);

      const hitMesh = new THREE.Mesh(
        this.track(
          new THREE.CylinderGeometry(COIN_RADIUS + 0.035, COIN_RADIUS + 0.035, COIN_THICKNESS + 0.1, 20),
        ),
        this.track(new THREE.MeshBasicMaterial({ visible: false })),
      );
      hitMesh.userData = { coinId: id };
      group.add(hitMesh);
      this.interactiveMeshes.push(hitMesh);

      // Glowing cyan ring halo beneath hovered / selected coin
      const haloMesh = new THREE.Mesh(
        haloGeo,
        this.track(
          new THREE.MeshBasicMaterial({
            color: '#5ED6FF',
            transparent: true,
            opacity: 0,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = -COIN_THICKNESS * 0.44;
      group.add(haloMesh);

      const cShadow = new THREE.Mesh(
        shadowGeo,
        this.track(
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            opacity: 0.48,
            depthWrite: false,
          }),
        ),
      );
      cShadow.rotation.x = -Math.PI / 2;
      cShadow.position.y = -COIN_THICKNESS * 0.48;
      group.add(cShadow);

      this.coins.set(id, {
        id,
        group,
        hitMesh,
        haloMesh,
        currentPos: startPos.clone(),
        targetPos: startPos.clone(),
        location: 'table',
        slotIndex: id - 1,
        slotCount: 9,
        isHovered: false,
        isSelected: false,
        liftProgress: 0,
      });
    });
  }

  private buildArcIndicator(): void {
    const beadGeo = this.track(new THREE.SphereGeometry(0.022, 10, 8));
    const beadMat = this.track(
      new THREE.MeshBasicMaterial({ color: '#7CE8FF', transparent: true, opacity: 0.9 }),
    );
    for (let i = 0; i < 12; i++) {
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.visible = false;
      this.scene.add(bead);
      this.arcBeads.push(bead);
    }
  }

  private buildDropZones(): void {
    this.tableDropZone = new THREE.Mesh(
      this.track(new THREE.PlaneGeometry(4.2, 0.62)),
      this.track(
        new THREE.MeshBasicMaterial({
          color: '#38BDF8',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    this.tableDropZone.rotation.x = -Math.PI / 2;
    this.tableDropZone.position.set(0, TRAY_TOP_Y + 0.008, TRAY_Z);
    this.scene.add(this.tableDropZone);
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private updatePointerNDC(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private getDropZoneFromWorldPoint(pt: THREE.Vector3): CoinLocation {
    this.leftPanFloorAnchor.getWorldPosition(_vecA);
    this.rightPanFloorAnchor.getWorldPosition(_vecB);

    if (Math.hypot(pt.x - _vecA.x, pt.z - _vecA.z) < PAN_DROP_RADIUS) return 'left';
    if (Math.hypot(pt.x - _vecB.x, pt.z - _vecB.z) < PAN_DROP_RADIUS) return 'right';
    return 'table';
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.interactiveEnabled || this.weighingActive) return;

    this.updatePointerNDC(event);
    _raycaster.setFromCamera(_pointer, this.camera);
    const hits = _raycaster.intersectObjects(this.interactiveMeshes, false);

    if (hits.length > 0) {
      const coinId = hits[0].object.userData.coinId as CoinId | undefined;
      if (coinId) {
        this.pointerDownCoinId = coinId;
        this.pointerDownScreen = { x: event.clientX, y: event.clientY };
        this.dragMoved = false;
        this.controls.enabled = false;
        this.callbacks.onHoverActivity(true, hits[0].point.x);
        return;
      }

      if (this.selectedCoinId !== null) {
        const dropZone = hits[0].object.userData.dropZone as CoinLocation | undefined;
        if (dropZone === 'left' || dropZone === 'right') {
          this.callbacks.onMoveCoin(this.selectedCoinId, dropZone);
          this.callbacks.onCoinSound(true);
          this.callbacks.onSelectCoin(null);
          return;
        }
        this.callbacks.onMoveCoin(this.selectedCoinId, 'table');
        this.callbacks.onCoinSound(false);
        this.callbacks.onSelectCoin(null);
      }
    }
  };

  private onPointerMove = (event: PointerEvent): void => {
    const now = performance.now();
    this.updatePointerNDC(event);

    if (this.pointerDownCoinId !== null && this.interactiveEnabled && !this.weighingActive) {
      const dist = Math.hypot(
        event.clientX - this.pointerDownScreen.x,
        event.clientY - this.pointerDownScreen.y,
      );
      if (dist > 6 && this.draggingCoinId === null) {
        this.draggingCoinId = this.pointerDownCoinId;
        this.dragMoved = true;
        this.callbacks.onSelectCoin(this.draggingCoinId);
        this.callbacks.onCoinSound(false);
        this.renderer.domElement.style.cursor = 'grabbing';
      }

      if (this.draggingCoinId !== null) {
        _raycaster.setFromCamera(_pointer, this.camera);
        if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          _hitPoint.x = THREE.MathUtils.clamp(_hitPoint.x, -2.0, 2.2);
          _hitPoint.z = THREE.MathUtils.clamp(_hitPoint.z, -1.0, 1.35);
          const entry = this.coins.get(this.draggingCoinId);
          if (entry) {
            entry.targetPos.set(_hitPoint.x, 0.90, _hitPoint.z);
            this.lastLookTargetX = _hitPoint.x;
            this.hoveredDropZone = this.getDropZoneFromWorldPoint(_hitPoint);
          }
        }
        return;
      }
    }

    if (now - this.lastMoveRaycastMs < 45) return;
    this.lastMoveRaycastMs = now;

    if (!this.interactiveEnabled || this.weighingActive) {
      this.setHoveredCoin(null);
      this.hoveredDropZone = null;
      this.renderer.domElement.style.cursor = 'default';
      return;
    }

    _raycaster.setFromCamera(_pointer, this.camera);
    const hits = _raycaster.intersectObjects(this.interactiveMeshes, false);

    if (hits.length > 0) {
      const coinId = hits[0].object.userData.coinId as CoinId | undefined;
      if (coinId) {
        this.setHoveredCoin(coinId);
        this.hoveredDropZone = null;
        this.renderer.domElement.style.cursor = 'grab';
        this.lastLookTargetX = hits[0].point.x;
        return;
      }
      const zone = hits[0].object.userData.dropZone as CoinLocation | undefined;
      if (this.selectedCoinId !== null && zone) {
        this.setHoveredCoin(null);
        this.hoveredDropZone = zone;
        this.renderer.domElement.style.cursor = 'pointer';
        return;
      }
    }

    this.setHoveredCoin(null);
    this.hoveredDropZone = null;
    this.renderer.domElement.style.cursor = this.selectedCoinId !== null ? 'crosshair' : 'default';
  };

  private onPointerUp = (): void => {
    this.controls.enabled = true;

    if (this.draggingCoinId !== null) {
      const coinId = this.draggingCoinId;
      const zone = this.hoveredDropZone ?? 'table';
      this.draggingCoinId = null;
      this.pointerDownCoinId = null;
      this.hoveredDropZone = null;
      this.renderer.domElement.style.cursor = 'default';

      this.callbacks.onMoveCoin(coinId, zone);
      this.callbacks.onCoinSound(zone !== 'table');
      this.callbacks.onSelectCoin(null);
      this.callbacks.onHoverActivity(false);
      return;
    }

    if (this.pointerDownCoinId !== null && !this.dragMoved) {
      const clickedCoin = this.pointerDownCoinId;
      this.pointerDownCoinId = null;
      const nextSelection = this.selectedCoinId === clickedCoin ? null : clickedCoin;
      this.callbacks.onSelectCoin(nextSelection);
      if (nextSelection !== null) {
        this.callbacks.onCoinSound(false);
      }
      this.callbacks.onHoverActivity(false);
      return;
    }

    this.pointerDownCoinId = null;
  };

  private setHoveredCoin(coinId: CoinId | null): void {
    if (this.hoveredCoinId === coinId) return;
    if (this.hoveredCoinId !== null) {
      const prev = this.coins.get(this.hoveredCoinId);
      if (prev) prev.isHovered = false;
    }
    this.hoveredCoinId = coinId;
    if (coinId !== null) {
      const next = this.coins.get(coinId);
      if (next) next.isHovered = true;
    }
  }

  public setInteractiveEnabled(enabled: boolean): void {
    this.interactiveEnabled = enabled;
    if (!enabled) {
      this.draggingCoinId = null;
      this.pointerDownCoinId = null;
      this.hoveredDropZone = null;
      this.setHoveredCoin(null);
    }
  }

  public setSelectedCoin(coinId: CoinId | null): void {
    this.selectedCoinId = coinId;
    this.coins.forEach((entry) => {
      entry.isSelected = entry.id === coinId;
    });
  }

  public setCoinLocations(locations: Record<CoinId, CoinLocation>): void {
    const leftCoins = ALL_COINS.filter((c) => locations[c] === 'left');
    const rightCoins = ALL_COINS.filter((c) => locations[c] === 'right');

    ALL_COINS.forEach((id) => {
      const entry = this.coins.get(id);
      if (!entry) return;
      const loc = locations[id];
      entry.location = loc;
      if (loc === 'left') {
        entry.slotIndex = leftCoins.indexOf(id);
        entry.slotCount = leftCoins.length;
      } else if (loc === 'right') {
        entry.slotIndex = rightCoins.indexOf(id);
        entry.slotCount = rightCoins.length;
      } else {
        entry.slotIndex = id - 1;
        entry.slotCount = 9;
      }
    });
  }

  public resetScaleLevel(): void {
    this.weighingActive = false;
    this.targetBeamAngle = 0;
  }

  public triggerWeighing(outcome: ScaleOutcome): void {
    this.pendingOutcome = outcome;
    this.weighingActive = true;
    this.weighingElapsed = 0;
    this.settleSoundPlayed = false;

    if (outcome === 'left_lighter') {
      this.targetBeamAngle = -MAX_TILT_RAD;
    } else if (outcome === 'right_lighter') {
      this.targetBeamAngle = MAX_TILT_RAD;
    } else {
      this.targetBeamAngle = 0;
      this.beamVelocity = 0.55;
    }
  }

  public setMood(mood: InterviewerMood): void {
    this.mood = mood;
  }

  public setElapsedSeconds(_seconds: number): void {
    // Wall clock in the dark studio is replaced by the sleek live HUD red timer plaque
  }

  public setCameraPreset(preset: CameraPreset): void {
    const goal = CAMERA_PRESETS[preset];
    this.camGoalPos.copy(goal.pos);
    this.camGoalTarget.copy(goal.target);
    this.cameraTransitioning = true;
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private updateBeamPhysics(dt: number): void {
    const stiffness = this.pendingOutcome === 'balanced' ? 28 : 22;
    const damping = this.pendingOutcome === 'balanced' ? 4.4 : 4.2;

    const displacement = this.targetBeamAngle - this.beamAngle;
    const accel = stiffness * displacement - damping * this.beamVelocity;
    this.beamVelocity += accel * dt;
    this.beamAngle += this.beamVelocity * dt;
    this.beamAngle = THREE.MathUtils.clamp(this.beamAngle, -MAX_TILT_RAD * 1.22, MAX_TILT_RAD * 1.22);

    this.beamPivot.rotation.z = this.beamAngle;
    this.leftHangerPivot.rotation.z = -this.beamAngle;
    this.rightHangerPivot.rotation.z = -this.beamAngle;

    this.fulcrumGlowMat.emissiveIntensity = this.weighingActive
      ? 2.2 + Math.sin(this.animTime * 9) * 0.6
      : 1.55;

    if (this.weighingActive) {
      this.weighingElapsed += dt;
      if (!this.settleSoundPlayed && this.weighingElapsed >= 1.1) {
        this.settleSoundPlayed = true;
        this.callbacks.onSettleSound(this.pendingOutcome === 'balanced');
      }
      if (this.weighingElapsed >= this.weighingDuration) {
        this.weighingActive = false;
        this.callbacks.onWeighAnimationComplete(this.pendingOutcome);
      }
    }
  }

  private updateCoinsAndArc(dt: number): void {
    this.leftPanFloorAnchor.getWorldPosition(_vecA);
    this.rightPanFloorAnchor.getWorldPosition(_vecB);

    this.coins.forEach((entry) => {
      if (this.draggingCoinId !== entry.id) {
        if (entry.location === 'left') {
          const off = getPanCoinOffset(entry.slotIndex, entry.slotCount);
          entry.targetPos.set(
            _vecA.x + off.x,
            _vecA.y + COIN_THICKNESS * 0.5 + off.layer * (COIN_THICKNESS + 0.002),
            _vecA.z + off.z,
          );
        } else if (entry.location === 'right') {
          const off = getPanCoinOffset(entry.slotIndex, entry.slotCount);
          entry.targetPos.set(
            _vecB.x + off.x,
            _vecB.y + COIN_THICKNESS * 0.5 + off.layer * (COIN_THICKNESS + 0.002),
            _vecB.z + off.z,
          );
        } else {
          getTableSlotPos(entry.id, entry.targetPos);
        }
      }

      const desiredLift = entry.isSelected ? 0.075 : entry.isHovered ? 0.036 : 0;
      entry.liftProgress = THREE.MathUtils.damp(entry.liftProgress, desiredLift, 16, dt);

      const lambda = entry.location !== 'table' && this.draggingCoinId !== entry.id ? 26 : 16;
      entry.currentPos.x = THREE.MathUtils.damp(entry.currentPos.x, entry.targetPos.x, lambda, dt);
      entry.currentPos.y = THREE.MathUtils.damp(
        entry.currentPos.y,
        entry.targetPos.y + (this.draggingCoinId === entry.id ? 0 : entry.liftProgress),
        lambda,
        dt,
      );
      entry.currentPos.z = THREE.MathUtils.damp(entry.currentPos.z, entry.targetPos.z, lambda, dt);
      entry.group.position.copy(entry.currentPos);

      const haloMat = entry.haloMesh.material as THREE.MeshBasicMaterial;
      const targetOpacity = entry.isSelected ? 0.95 : entry.isHovered ? 0.58 : 0;
      haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, targetOpacity, 14, dt);
    });

    // Drop zone glowing rings
    const showHints = this.draggingCoinId !== null || this.selectedCoinId !== null;
    (this.leftPanDropRing.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
      (this.leftPanDropRing.material as THREE.MeshBasicMaterial).opacity,
      showHints ? (this.hoveredDropZone === 'left' ? 0.95 : 0.35) : 0,
      14,
      dt,
    );
    (this.rightPanDropRing.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
      (this.rightPanDropRing.material as THREE.MeshBasicMaterial).opacity,
      showHints ? (this.hoveredDropZone === 'right' ? 0.95 : 0.35) : 0,
      14,
      dt,
    );
    (this.tableDropZone.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
      (this.tableDropZone.material as THREE.MeshBasicMaterial).opacity,
      this.draggingCoinId !== null && this.hoveredDropZone === 'table' ? 0.12 : 0,
      14,
      dt,
    );

    // Animated dashed cyan 3D arc guiding selected/hovered coin placement
    const activeArcCoin = this.selectedCoinId ?? null;
    const showArc =
      activeArcCoin !== null &&
      this.hoveredDropZone !== null &&
      (this.hoveredDropZone === 'left' || this.hoveredDropZone === 'right');

    if (showArc && activeArcCoin !== null) {
      const coinEntry = this.coins.get(activeArcCoin);
      if (coinEntry) {
        _arcStart.copy(coinEntry.currentPos);
        _arcEnd.copy(this.hoveredDropZone === 'left' ? _vecA : _vecB);
        _arcEnd.y += 0.1;
        _arcMid.lerpVectors(_arcStart, _arcEnd, 0.5);
        _arcMid.y = Math.max(_arcStart.y, _arcEnd.y) + 0.58;
        this.arcCurve.v0.copy(_arcStart);
        this.arcCurve.v1.copy(_arcMid);
        this.arcCurve.v2.copy(_arcEnd);

        this.arcBeads.forEach((bead, i) => {
          bead.visible = true;
          const t = ((i / this.arcBeads.length) + this.animTime * 0.55) % 1;
          this.arcCurve.getPoint(t, bead.position);
          const s = 0.7 + Math.sin(t * Math.PI) * 0.5;
          bead.scale.setScalar(s);
        });
      }
    } else {
      this.arcBeads.forEach((bead) => {
        bead.visible = false;
      });
    }
  }

  private updateStickman(dt: number): void {
    const t = this.animTime;
    const s = this.stickman;

    s.torsoGroup.position.y = 0.22 + Math.sin(t * 1.45) * 0.015;

    // Gentle floating holographic blueprint board drift
    this.blueprintMesh.position.y = Math.sin(t * 0.9) * 0.03;

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkProgress += dt * 7.5;
      const blinkScale = Math.max(0.08, Math.abs(Math.cos(Math.min(Math.PI, this.blinkProgress))));
      s.leftEye.scale.y = blinkScale;
      s.rightEye.scale.y = blinkScale;
      if (this.blinkProgress >= Math.PI) {
        this.blinkProgress = 0;
        this.blinkTimer = 2.6 + Math.random() * 2.8;
      }
    } else {
      s.leftEye.scale.y = 1;
      s.rightEye.scale.y = 1;
    }

    let headPitch = 0.04;
    let headYaw = 0.08;
    let headRoll = 0;
    let torsoPitch = 0;
    let leftArmX = -0.35;
    let leftArmZ = 0.14;
    let leftForeX = -0.78;
    let rightArmX = -0.82;
    let rightArmZ = -0.32;
    let rightForeX = -0.85;
    let mouthScaleY = 1;
    let penVisible = false;

    if (this.mood === 'speaking') {
      headPitch = 0.05 + Math.sin(t * 4.2) * 0.04;
      headYaw = 0.12 + Math.sin(t * 1.9) * 0.06;
      mouthScaleY = 1.0 + Math.abs(Math.sin(t * 11.5)) * 1.65;
      rightArmX = -0.95 + Math.sin(t * 2.8) * 0.1;
      rightArmZ = -0.45;
      rightForeX = -0.92 + Math.cos(t * 2.8) * 0.12;
      leftArmX = -0.45;
      leftForeX = -0.92;
    } else if (this.mood === 'observing') {
      torsoPitch = 0.08;
      headPitch = 0.20;
      headYaw = 0.18 + THREE.MathUtils.clamp(this.lastLookTargetX * 0.12, -0.18, 0.26);
      rightArmX = -0.58;
      rightArmZ = -0.22;
      rightForeX = -0.94;
      leftArmX = -0.52;
      leftForeX = -0.94;
    } else if (this.mood === 'thinking') {
      headRoll = 0.08;
      headPitch = 0.06 + Math.sin(t * 1.2) * 0.02;
      rightArmX = -1.24;
      rightArmZ = 0.18;
      rightForeX = -1.32;
    } else if (this.mood === 'nodding') {
      headPitch = 0.05 + Math.sin(t * 8.2) * 0.16;
      mouthScaleY = 1.2;
    } else if (this.mood === 'writing') {
      torsoPitch = 0.12;
      headPitch = 0.34;
      headYaw = -0.05;
      rightArmX = -0.68 + Math.sin(t * 7.5) * 0.04;
      rightArmZ = -0.18;
      rightForeX = -0.86 + Math.cos(t * 9.5) * 0.06;
      penVisible = true;
    } else {
      // Friendly presenting idle pose matching reference screenshot
      headYaw = 0.10 + Math.sin(t * 0.65) * 0.04;
      headPitch = 0.04 + Math.sin(t * 0.9) * 0.02;
      rightArmX = -0.84;
      rightArmZ = -0.38;
      rightForeX = -0.82;
    }

    s.torsoGroup.rotation.x = THREE.MathUtils.damp(s.torsoGroup.rotation.x, torsoPitch, 5, dt);
    s.headGroup.rotation.x = THREE.MathUtils.damp(s.headGroup.rotation.x, headPitch, 7, dt);
    s.headGroup.rotation.y = THREE.MathUtils.damp(s.headGroup.rotation.y, headYaw, 6, dt);
    s.headGroup.rotation.z = THREE.MathUtils.damp(s.headGroup.rotation.z, headRoll, 6, dt);

    s.leftArmPivot.rotation.x = THREE.MathUtils.damp(s.leftArmPivot.rotation.x, leftArmX, 7, dt);
    s.leftArmPivot.rotation.z = THREE.MathUtils.damp(s.leftArmPivot.rotation.z, leftArmZ, 7, dt);
    s.leftForearmPivot.rotation.x = THREE.MathUtils.damp(s.leftForearmPivot.rotation.x, leftForeX, 7, dt);

    s.rightArmPivot.rotation.x = THREE.MathUtils.damp(s.rightArmPivot.rotation.x, rightArmX, 7, dt);
    s.rightArmPivot.rotation.z = THREE.MathUtils.damp(s.rightArmPivot.rotation.z, rightArmZ, 7, dt);
    s.rightForearmPivot.rotation.x = THREE.MathUtils.damp(s.rightForearmPivot.rotation.x, rightForeX, 7, dt);

    s.mouth.scale.y = THREE.MathUtils.damp(s.mouth.scale.y, mouthScaleY, 16, dt);
    s.penGroup.visible = penVisible;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;
    this.animTime += dt;

    if (this.cameraTransitioning) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camGoalPos.x, 6, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camGoalPos.y, 6, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camGoalPos.z, 6, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.camGoalTarget.x, 6, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.camGoalTarget.y, 6, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.camGoalTarget.z, 6, dt);
      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.01 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.01
      ) {
        this.cameraTransitioning = false;
      }
    }

    this.controls.update();
    this.updateBeamPhysics(dt);
    this.updateCoinsAndArc(dt);
    this.updateStickman(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.controls.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
