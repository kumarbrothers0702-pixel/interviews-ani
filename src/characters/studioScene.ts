import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { dampCharacterYaw, moveCharacterToward, updateCharacterRig } from './animator';
import { createModularCharacter } from './builder';
import {
  WheelbarrowProp,
  createBrickPalletProp,
  createBrickWallProp,
  createBucketAndConeProp,
  createBuildingFrameProp,
  createCementBagsProp,
  createPresentationBoardProp,
  createSandPileProp,
  createScaffoldingProp,
  createSitCrateProp,
  createWheelbarrowProp,
} from './props';
import {
  ASSET_PALETTE,
  CHARACTER_PRESETS,
  CharacterAction,
  CharacterPresetId,
  ModularCharacterRig,
} from './types';

export type StudioViewMode = 'workyard' | 'character' | 'showcase';

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const r = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(r)) return true;
    }
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(String(gl.getParameter(gl.RENDERER) ?? ''));
  } catch {
    return false;
  }
}

type WorkerATask = 'to_pallet' | 'to_wall' | 'lay' | 'think' | 'to_crate' | 'sit';
type WorkerBTask = 'shovel' | 'grab_barrow' | 'push_to_frame' | 'unload' | 'push_back';

const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _forward = new THREE.Vector3();

const BARROW_HOME = { x: 1.35, z: 0.72 };
const SAND_POS = { x: 2.55, z: 1.85 };
const FRAME_POS = { x: 2.8, z: -2.4 };
const WALL_Z = -0.45;
const CRATE_POS = { x: -0.2, z: -1.6 };

/**
 * Dedicated interactive Three.js controller with a rich dark studio stage:
 * - Autonomous pure-code construction workyard with exact facing & zero teleporting
 * - Single-character turnaround & live WASD/Click-to-Move sandbox across all 8 presets & 13 actions
 * - Full modular asset library showcase displaying every character grounded in static poses
 */
export class ModularCharacterStudioController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private resizeObserver: ResizeObserver;
  private softwareGl = false;

  private modeGroup = new THREE.Group();
  private modeDisposables: Array<{ dispose: () => void }> = [];
  private activeRigs: ModularCharacterRig[] = [];
  private floorMesh!: THREE.Mesh;

  private viewMode: StudioViewMode = 'workyard';
  private activePreset: CharacterPresetId = 'worker-orange';
  private activeAction: CharacterAction = 'idle';
  private autoWork = true;
  private moveMarker: THREE.Mesh | null = null;
  private moveTarget: { x: number; z: number } | null = null;

  // Workyard state machine
  private workerA: ModularCharacterRig | null = null;
  private workerB: ModularCharacterRig | null = null;
  private wheelbarrow: WheelbarrowProp | null = null;
  private placedBricks: THREE.Mesh[] = [];
  private placedCount = 6;
  private wATask: WorkerATask = 'to_pallet';
  private wATimer = 0;
  private wBTask: WorkerBTask = 'shovel';
  private wBTimer = 0;

  // Single character sandbox state
  private heroRig: ModularCharacterRig | null = null;
  private heroWheelbarrow: WheelbarrowProp | null = null;
  private heroWall: THREE.Group | null = null;
  private heroSand: THREE.Group | null = null;
  private heroCrate: THREE.Group | null = null;
  private heroBoard: THREE.Group | null = null;
  private keys = new Set<string>();
  private patrolAngle = 0;

  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private lastMs = performance.now();
  private elapsedSec = 0;
  private disposed = false;
  private onStatusChange?: (status: string) => void;
  private lastStatus = '';

  constructor(container: HTMLElement, onStatusChange?: (status: string) => void) {
    this.container = container;
    this.onStatusChange = onStatusChange;

    const probe = document.createElement('canvas');
    const probeGl = probe.getContext('webgl2') || probe.getContext('webgl');
    this.softwareGl = probeGl ? detectSoftwareGl(probeGl) : false;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.softwareGl,
      alpha: false,
      powerPreference: this.softwareGl ? 'low-power' : 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.softwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.softwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(w, h, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    // Rich dark studio backdrop matching the reference library cards
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0E1624');
    this.scene.fog = new THREE.Fog('#0E1624', 17, 38);
    this.scene.add(this.modeGroup);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 80);
    this.camera.position.set(0.4, 4.3, 9.2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.75, 0.1);
    this.controls.enableDamping = !this.softwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 22;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.addEventListener('start', this.cancelCamLerp);
    this.controls.update();

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      const room = new RoomEnvironment();
      this.envTarget = this.pmrem.fromScene(room, 0.04);
      this.scene.environment = this.envTarget.texture;
      room.dispose();
    } catch {
      this.envTarget = null;
    }

    // Vibrant dramatic 3-point lighting rig for dark studio backdrop
    const hemi = new THREE.HemisphereLight('#DCEAFE', '#1E293B', 0.92);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF1D6', 2.45);
    key.position.set(6.5, 10.5, 7.2);
    key.castShadow = !this.softwareGl;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    const d = 8.5;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#60A5FA', 0.95);
    fill.position.set(-7.0, 4.5, 3.0);
    this.scene.add(fill);

    const rim = new THREE.DirectionalLight('#FBBF24', 0.85);
    rim.position.set(0, 6.2, -8.5);
    this.scene.add(rim);

    // Rich dark charcoal studio pad with subtle amber accent ring
    const floorGeo = new THREE.CylinderGeometry(9.4, 9.75, 0.28, 56);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#1E2634',
      roughness: 0.72,
      metalness: 0.14,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.position.y = -0.14;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    const rimRingGeo = new THREE.TorusGeometry(9.42, 0.055, 8, 72);
    rimRingGeo.rotateX(Math.PI / 2);
    const rimRingMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#B45309',
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.28,
    });
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.position.y = 0.005;
    this.scene.add(rimRing);

    const grid = new THREE.GridHelper(16, 16, '#334155', '#263144');
    grid.position.y = 0.004;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    this.scene.add(grid);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.buildWorkyard();
    this.scheduleNextTick();
  }

  private cancelCamLerp = (): void => {
    this.camGoalPos = null;
    this.camGoalTarget = null;
  };

  private emitStatus(msg: string): void {
    if (msg !== this.lastStatus) {
      this.lastStatus = msg;
      this.onStatusChange?.(msg);
    }
  }

  private clearMode(): void {
    while (this.modeGroup.children.length > 0) {
      this.modeGroup.remove(this.modeGroup.children[0]);
    }
    this.activeRigs.forEach((r) => r.dispose());
    this.activeRigs = [];
    this.modeDisposables.forEach((d) => d.dispose());
    this.modeDisposables = [];

    this.workerA = null;
    this.workerB = null;
    this.wheelbarrow = null;
    this.placedBricks = [];
    this.heroRig = null;
    this.heroWheelbarrow = null;
    this.heroWall = null;
    this.heroSand = null;
    this.heroCrate = null;
    this.heroBoard = null;
    this.moveMarker = null;
    this.moveTarget = null;
  }

  private setCamSmooth(pos: THREE.Vector3, target: THREE.Vector3): void {
    if (this.softwareGl) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
    } else {
      this.camGoalPos = pos.clone();
      this.camGoalTarget = target.clone();
    }
  }

  private buildWorkyard(): void {
    this.clearMode();
    this.viewMode = 'workyard';
    this.emitStatus('Auto Workyard: Pure-code workers pick, carry, lay bricks, shovel & push wheelbarrow');

    const building = createBuildingFrameProp(this.modeDisposables);
    building.position.set(FRAME_POS.x, 0, FRAME_POS.z);
    this.modeGroup.add(building);

    const scaffold = createScaffoldingProp(this.modeDisposables);
    scaffold.position.set(-2.6, 0, -2.2);
    this.modeGroup.add(scaffold);

    const pallet = createBrickPalletProp(this.modeDisposables);
    pallet.position.set(-3.1, 0, 1.4);
    this.modeGroup.add(pallet);

    const bags = createCementBagsProp(this.modeDisposables);
    bags.position.set(-1.35, 0, 2.35);
    this.modeGroup.add(bags);

    const bucketCone = createBucketAndConeProp(this.modeDisposables);
    bucketCone.position.set(0.35, 0, 2.65);
    this.modeGroup.add(bucketCone);

    const sand = createSandPileProp(this.modeDisposables);
    sand.position.set(SAND_POS.x, 0, SAND_POS.z);
    this.modeGroup.add(sand);

    const crate = createSitCrateProp(this.modeDisposables);
    crate.position.set(CRATE_POS.x, 0, CRATE_POS.z);
    this.modeGroup.add(crate);

    // Dynamic growing brick wall placed brick-by-brick by Worker A
    const brickGeo = new THREE.BoxGeometry(0.32, 0.15, 0.19);
    const brickMat = new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.brickTerracotta, roughness: 0.66 });
    const brickMatAlt = new THREE.MeshStandardMaterial({ color: '#CC5528', roughness: 0.68 });
    this.modeDisposables.push(brickGeo, brickMat, brickMatAlt);

    const wallCols = 6;
    const wallRows = 5;
    for (let r = 0; r < wallRows; r++) {
      for (let c = 0; c < wallCols; c++) {
        const b = new THREE.Mesh(brickGeo, (r + c) % 2 === 0 ? brickMat : brickMatAlt);
        const stagger = r % 2 === 1 ? 0.10 : 0;
        b.position.set(-0.85 + c * 0.34 + stagger, 0.075 + r * 0.165, WALL_Z);
        b.castShadow = true;
        b.receiveShadow = true;
        b.visible = r * wallCols + c < 6;
        this.modeGroup.add(b);
        this.placedBricks.push(b);
      }
    }
    this.placedCount = 6;

    // Articulated Workers
    this.workerA = createModularCharacter('worker-orange', { scale: 1.1 });
    this.workerA.root.position.set(-2.25, 0, 0.9);
    this.workerA.root.rotation.y = Math.atan2(-3.1 - -2.25, 1.4 - 0.9);
    this.modeGroup.add(this.workerA.root);
    this.activeRigs.push(this.workerA);

    this.workerB = createModularCharacter('worker-blue', { scale: 1.1 });
    this.workerB.root.position.set(1.55, 0, 1.55);
    this.workerB.root.rotation.y = Math.atan2(SAND_POS.x - 1.55, SAND_POS.z - 1.55);
    this.modeGroup.add(this.workerB.root);
    this.activeRigs.push(this.workerB);

    this.wheelbarrow = createWheelbarrowProp(this.modeDisposables);
    this.wheelbarrow.group.position.set(BARROW_HOME.x, 0, BARROW_HOME.z);
    this.wheelbarrow.group.rotation.y = Math.atan2(FRAME_POS.x - BARROW_HOME.x, FRAME_POS.z - BARROW_HOME.z);
    this.modeGroup.add(this.wheelbarrow.group);

    this.wATask = 'to_pallet';
    this.wATimer = 0;
    this.wBTask = 'shovel';
    this.wBTimer = 0;

    this.setCamSmooth(new THREE.Vector3(0.4, 4.3, 9.2), new THREE.Vector3(0, 0.75, 0.1));
  }

  private buildCharacterSandbox(): void {
    this.clearMode();
    this.viewMode = 'character';
    this.patrolAngle = 0;

    this.heroRig = createModularCharacter(this.activePreset, { scale: 1.45 });
    this.heroRig.root.position.set(0, 0, 0);
    this.modeGroup.add(this.heroRig.root);
    this.activeRigs.push(this.heroRig);

    // Glowing amber pedestal ring under character
    const ringGeo = new THREE.RingGeometry(0.58, 0.72, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.78 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.012;
    this.modeGroup.add(ring);
    this.modeDisposables.push(ringGeo, ringMat);

    // Click-to-move marker
    const mGeo = new THREE.RingGeometry(0.18, 0.28, 24);
    mGeo.rotateX(-Math.PI / 2);
    const mMat = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
    this.moveMarker = new THREE.Mesh(mGeo, mMat);
    this.moveMarker.position.y = 0.018;
    this.moveMarker.visible = false;
    this.modeGroup.add(this.moveMarker);
    this.modeDisposables.push(mGeo, mMat);

    // Contextual props toggled per action
    const heroWheelbarrow = createWheelbarrowProp(this.modeDisposables);
    heroWheelbarrow.group.scale.setScalar(1.25);
    heroWheelbarrow.group.position.set(0, 0, 1.38);
    this.heroRig.root.add(heroWheelbarrow.group);
    this.heroWheelbarrow = heroWheelbarrow;

    const heroWall = createBrickWallProp(this.modeDisposables, { cols: 4, rows: 3 });
    heroWall.position.set(0, 0, 1.05);
    this.heroRig.root.add(heroWall);
    this.heroWall = heroWall;

    const heroSand = createSandPileProp(this.modeDisposables);
    heroSand.position.set(0, 0, 1.35);
    this.heroRig.root.add(heroSand);
    this.heroSand = heroSand;

    const heroCrate = createSitCrateProp(this.modeDisposables);
    heroCrate.scale.setScalar(1.28);
    heroCrate.position.set(0, 0, -0.06);
    this.heroRig.root.add(heroCrate);
    this.heroCrate = heroCrate;

    const heroBoard = createPresentationBoardProp(this.modeDisposables);
    heroBoard.position.set(-1.35, 0, -0.15);
    heroBoard.rotation.y = 0.25;
    this.modeGroup.add(heroBoard);
    this.heroBoard = heroBoard;

    this.syncHeroProps();
    this.emitStatus('Click floor or use WASD / Arrow keys to move around');
    this.setCamSmooth(new THREE.Vector3(0, 2.5, 5.4), new THREE.Vector3(0, 0.95, 0));
  }

  private syncHeroProps(): void {
    if (this.heroWheelbarrow) this.heroWheelbarrow.group.visible = this.activeAction === 'push_wheelbarrow';
    if (this.heroWall) this.heroWall.visible = this.activeAction === 'lay_bricks';
    if (this.heroSand) this.heroSand.visible = this.activeAction === 'shovel';
    if (this.heroCrate) this.heroCrate.visible = this.activeAction === 'sit';
    if (this.heroBoard) this.heroBoard.visible = this.activeAction === 'present';
  }

  private buildShowcase(): void {
    this.clearMode();
    this.viewMode = 'showcase';
    this.emitStatus('Complete Asset Library: All 8 modular characters (grounded) + all construction props');

    const discGeo = new THREE.CylinderGeometry(0.48, 0.54, 0.08, 24);
    const discMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.35, metalness: 0.55 });
    const discRingGeo = new THREE.TorusGeometry(0.50, 0.018, 6, 28);
    discRingGeo.rotateX(Math.PI / 2);
    const discRingMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.45 });
    this.modeDisposables.push(discGeo, discMat, discRingGeo, discRingMat);

    // Safe stationary showcase poses (never walking in place on tiny pedestals!)
    const showcasePoses: CharacterAction[] = [
      'carry_brick',
      'lay_bricks',
      'present',
      'idle',
      'wave',
      'carry_heavy',
      'think',
      'idle',
    ];

    CHARACTER_PRESETS.forEach((p, idx) => {
      const x = -5.0 + idx * 1.43;
      const z = -1.6;
      const disc = new THREE.Mesh(discGeo, discMat);
      disc.position.set(x, 0.04, z);
      disc.receiveShadow = true;
      const dRing = new THREE.Mesh(discRingGeo, discRingMat);
      dRing.position.set(x, 0.082, z);
      this.modeGroup.add(disc, dRing);

      const rig = createModularCharacter(p.id, { scale: 1.0 });
      rig.root.position.set(x, 0.08, z);
      rig.currentAction = showcasePoses[idx] ?? 'idle';
      this.modeGroup.add(rig.root);
      this.activeRigs.push(rig);
    });

    const propsRow: Array<{ obj: THREE.Object3D; x: number; z: number; s?: number }> = [
      { obj: createBrickWallProp(this.modeDisposables), x: -5.1, z: 1.65 },
      { obj: createBrickPalletProp(this.modeDisposables), x: -3.0, z: 1.65 },
      { obj: createCementBagsProp(this.modeDisposables), x: -1.35, z: 1.65 },
      { obj: createWheelbarrowProp(this.modeDisposables).group, x: 0.15, z: 1.65 },
      { obj: createBucketAndConeProp(this.modeDisposables), x: 1.55, z: 1.65 },
      { obj: createScaffoldingProp(this.modeDisposables), x: 3.1, z: 1.55, s: 0.85 },
      { obj: createBuildingFrameProp(this.modeDisposables), x: 5.5, z: 1.55, s: 0.72 },
    ];
    propsRow.forEach(({ obj, x, z, s }) => {
      obj.position.set(x, 0, z);
      if (s) obj.scale.setScalar(s);
      this.modeGroup.add(obj);
    });

    this.setCamSmooth(new THREE.Vector3(0, 4.9, 11.4), new THREE.Vector3(0, 0.75, 0.2));
  }

  public setViewMode(mode: StudioViewMode): void {
    if (this.viewMode === mode) return;
    if (mode === 'workyard') this.buildWorkyard();
    else if (mode === 'character') this.buildCharacterSandbox();
    else this.buildShowcase();
  }

  public setCharacterPreset(presetId: CharacterPresetId): void {
    this.activePreset = presetId;
    if (this.viewMode === 'character') {
      const prevPos = this.heroRig?.root.position.clone();
      const prevYaw = this.heroRig?.root.rotation.y ?? 0;
      this.buildCharacterSandbox();
      if (this.heroRig && prevPos) {
        this.heroRig.root.position.copy(prevPos);
        this.heroRig.root.rotation.y = prevYaw;
      }
    }
  }

  public setAction(action: CharacterAction): void {
    this.activeAction = action;
    this.syncHeroProps();
  }

  public setAutoWork(enabled: boolean): void {
    this.autoWork = enabled;
  }

  public setTurnaroundAngle(angleRad: number): void {
    if (this.viewMode !== 'character') return;
    const dist = 5.4;
    const target = this.heroRig ? this.heroRig.root.position : new THREE.Vector3();
    this.setCamSmooth(
      new THREE.Vector3(target.x + Math.sin(angleRad) * dist, 2.35, target.z + Math.cos(angleRad) * dist),
      new THREE.Vector3(target.x, 0.95, target.z),
    );
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.viewMode !== 'character' || !this.heroRig) return;
    if (e.button !== 0) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((e.clientY - rect.height) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_ndc, this.camera);
    const hits = _raycaster.intersectObject(this.floorMesh);
    if (hits.length > 0) {
      const p = hits[0].point;
      const dist = Math.hypot(p.x, p.z);
      const clampedR = Math.min(dist, 7.6);
      const tx = dist > 0.01 ? (p.x / dist) * clampedR : 0;
      const tz = dist > 0.01 ? (p.z / dist) * clampedR : 0;
      this.moveTarget = { x: tx, z: tz };
      if (this.moveMarker) {
        this.moveMarker.position.set(tx, 0.018, tz);
        this.moveMarker.visible = true;
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
      this.keys.add(k);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  private stepWorkyard(dt: number, t: number): void {
    if (!this.workerA || !this.workerB || !this.wheelbarrow) return;

    // Paused: stand firmly planted in calm idle pose — never walk in place!
    if (!this.autoWork) {
      updateCharacterRig(this.workerA, 'idle', t, dt, { staticPose: true });
      updateCharacterRig(this.workerB, 'idle', t, dt, { staticPose: true });
      return;
    }

    // ── Worker A autonomous brick loop ────────────────────────────────────────
    this.wATimer += dt;
    switch (this.wATask) {
      case 'to_pallet': {
        updateCharacterRig(this.workerA, 'walk', t, dt);
        if (moveCharacterToward(this.workerA, -2.35, 1.15, dt, 1.45)) {
          this.wATask = 'to_wall';
          this.wATimer = 0;
        }
        break;
      }
      case 'to_wall': {
        updateCharacterRig(this.workerA, 'carry_brick', t, dt);
        const col = this.placedCount % 6;
        const tx = -0.85 + col * 0.34;
        if (moveCharacterToward(this.workerA, tx, 0.25, dt, 1.18)) {
          this.wATask = 'lay';
          this.wATimer = 0;
        }
        break;
      }
      case 'lay': {
        dampCharacterYaw(this.workerA, Math.PI, dt, 10);
        updateCharacterRig(this.workerA, 'lay_bricks', t, dt);
        if (this.wATimer > 1.75) {
          if (this.placedCount >= this.placedBricks.length) {
            this.placedBricks.forEach((b, i) => { b.visible = i < 6; });
            this.placedCount = 6;
          } else {
            this.placedBricks[this.placedCount].visible = true;
            this.placedCount += 1;
          }
          this.wATimer = 0;
          this.wATask = this.placedCount % 4 === 0 ? 'think' : 'to_pallet';
        }
        break;
      }
      case 'think': {
        dampCharacterYaw(this.workerA, 0, dt, 8);
        updateCharacterRig(this.workerA, 'think', t, dt);
        if (this.wATimer > 2.1) {
          this.wATask = 'to_crate';
          this.wATimer = 0;
        }
        break;
      }
      case 'to_crate': {
        updateCharacterRig(this.workerA, 'walk', t, dt);
        if (moveCharacterToward(this.workerA, CRATE_POS.x, CRATE_POS.z + 0.16, dt, 1.35)) {
          this.wATask = 'sit';
          this.wATimer = 0;
        }
        break;
      }
      case 'sit': {
        dampCharacterYaw(this.workerA, 0, dt, 10);
        updateCharacterRig(this.workerA, 'sit', t, dt);
        if (this.wATimer > 2.3) {
          this.wATask = 'to_pallet';
          this.wATimer = 0;
        }
        break;
      }
    }

    // ── Worker B autonomous shovel → walk to handles → push → unload → back ───
    this.wBTimer += dt;
    switch (this.wBTask) {
      case 'shovel': {
        const sandYaw = Math.atan2(
          SAND_POS.x - this.workerB.root.position.x,
          SAND_POS.z - this.workerB.root.position.z,
        );
        dampCharacterYaw(this.workerB, sandYaw, dt, 9);
        updateCharacterRig(this.workerB, 'shovel', t, dt);
        if (this.wBTimer > 2.5) {
          this.wBTask = 'grab_barrow';
          this.wBTimer = 0;
        }
        break;
      }
      case 'grab_barrow': {
        const bYaw = this.wheelbarrow.group.rotation.y;
        const handleX = this.wheelbarrow.group.position.x - Math.sin(bYaw) * 1.15;
        const handleZ = this.wheelbarrow.group.position.z - Math.cos(bYaw) * 1.15;
        updateCharacterRig(this.workerB, 'walk', t, dt);
        if (moveCharacterToward(this.workerB, handleX, handleZ, dt, 1.35, 0.12)) {
          this.wBTask = 'push_to_frame';
          this.wBTimer = 0;
        }
        break;
      }
      case 'push_to_frame': {
        updateCharacterRig(this.workerB, 'push_wheelbarrow', t, dt);
        const arrived = moveCharacterToward(this.workerB, 2.15, -0.55, dt, 1.12);
        this.wheelbarrow.wheel.rotation.x += dt * 7.2;
        const yaw = this.workerB.root.rotation.y;
        this.wheelbarrow.group.position.set(
          this.workerB.root.position.x + Math.sin(yaw) * 1.15,
          0,
          this.workerB.root.position.z + Math.cos(yaw) * 1.15,
        );
        this.wheelbarrow.group.rotation.y = yaw;
        if (arrived) {
          this.wBTask = 'unload';
          this.wBTimer = 0;
        }
        break;
      }
      case 'unload': {
        const frameYaw = Math.atan2(
          FRAME_POS.x - this.workerB.root.position.x,
          FRAME_POS.z - this.workerB.root.position.z,
        );
        dampCharacterYaw(this.workerB, frameYaw, dt, 8);
        updateCharacterRig(this.workerB, 'idle', t, dt, { staticPose: true });
        if (this.wBTimer > 1.2) {
          this.wBTask = 'push_back';
          this.wBTimer = 0;
        }
        break;
      }
      case 'push_back': {
        updateCharacterRig(this.workerB, 'push_wheelbarrow', t, dt);
        const arrived = moveCharacterToward(this.workerB, BARROW_HOME.x, BARROW_HOME.z + 0.85, dt, 1.12);
        this.wheelbarrow.wheel.rotation.x += dt * 7.2;
        const yaw = this.workerB.root.rotation.y;
        this.wheelbarrow.group.position.set(
          this.workerB.root.position.x + Math.sin(yaw) * 1.15,
          0,
          this.workerB.root.position.z + Math.cos(yaw) * 1.15,
        );
        this.wheelbarrow.group.rotation.y = yaw;
        if (arrived) {
          this.wBTask = 'shovel';
          this.wBTimer = 0;
        }
        break;
      }
    }

    this.emitStatus(
      `Worker A: ${this.wATask.replace('_', ' ')} (${this.placedCount}/${this.placedBricks.length} bricks) · Worker B: ${this.wBTask.replace('_', ' ')}`,
    );
  }

  private stepCharacterSandbox(dt: number, t: number): void {
    if (!this.heroRig) return;

    let moveX = 0;
    let moveZ = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) moveZ -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) moveZ += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) moveX -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) moveX += 1;

    let isMoving = false;
    const isRunning = this.keys.has('shift') || this.activeAction === 'run';

    if (moveX !== 0 || moveZ !== 0) {
      this.moveTarget = null;
      if (this.moveMarker) this.moveMarker.visible = false;
      _forward.set(moveX, 0, moveZ).normalize();
      const spd = isRunning ? 3.2 : 1.9;
      this.heroRig.root.position.x = THREE.MathUtils.clamp(this.heroRig.root.position.x + _forward.x * spd * dt, -7.2, 7.2);
      this.heroRig.root.position.z = THREE.MathUtils.clamp(this.heroRig.root.position.z + _forward.z * spd * dt, -7.2, 7.2);
      dampCharacterYaw(this.heroRig, Math.atan2(_forward.x, _forward.z), dt, 12);
      isMoving = true;
    } else if (this.moveTarget) {
      const arrived = moveCharacterToward(this.heroRig, this.moveTarget.x, this.moveTarget.z, dt, isRunning ? 3.2 : 1.9);
      if (arrived) {
        this.moveTarget = null;
        if (this.moveMarker) this.moveMarker.visible = false;
      } else {
        isMoving = true;
      }
    } else if (
      this.activeAction === 'walk' ||
      this.activeAction === 'run' ||
      this.activeAction === 'push_wheelbarrow'
    ) {
      // Real floor locomotion along a smooth ring so feet never walk in place!
      const radius = 1.85;
      const angularSpd = this.activeAction === 'run' ? 1.55 : 0.85;
      this.patrolAngle += dt * angularSpd;
      const nx = Math.sin(this.patrolAngle) * radius;
      const nz = Math.cos(this.patrolAngle) * radius;
      moveCharacterToward(this.heroRig, nx, nz, dt, this.activeAction === 'run' ? 3.2 : 1.8, 0.02);
      isMoving = true;
    }

    const effectiveAction: CharacterAction = isMoving
      ? (this.activeAction === 'carry_brick' || this.activeAction === 'carry_heavy' || this.activeAction === 'push_wheelbarrow'
          ? this.activeAction
          : isRunning ? 'run' : 'walk')
      : this.activeAction;

    updateCharacterRig(this.heroRig, effectiveAction, t, dt, {
      staticPose: !isMoving && (effectiveAction === 'carry_brick' || effectiveAction === 'carry_heavy'),
    });

    if (this.heroWheelbarrow && effectiveAction === 'push_wheelbarrow') {
      this.heroWheelbarrow.wheel.rotation.x += dt * 7.5;
    }
  }

  private afterDraw(fn: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function' && typeof gl.clientWaitSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        if (!sync) {
          this.timerId = window.setTimeout(fn, 80);
          return;
        }
        const st = gl.clientWaitSync(sync, 0, 0);
        if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED || st === gl.WAIT_FAILED) {
          gl.deleteSync(sync);
          this.timerId = window.setTimeout(fn, 80);
        } else {
          this.timerId = window.setTimeout(poll, 16);
        }
      };
      this.timerId = window.setTimeout(poll, 16);
    } else {
      this.timerId = window.setTimeout(fn, 90);
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.softwareGl) this.afterDraw(this.tick);
    else this.rafId = window.requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - this.lastMs) * 0.001));
    this.lastMs = now;
    this.elapsedSec += dt;

    if (this.camGoalPos && this.camGoalTarget) {
      this.camera.position.lerp(this.camGoalPos, 0.12);
      this.controls.target.lerp(this.camGoalTarget, 0.12);
      if (this.camera.position.distanceTo(this.camGoalPos) < 0.025) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    if (this.viewMode === 'workyard') {
      this.stepWorkyard(dt, this.elapsedSec);
    } else if (this.viewMode === 'character') {
      this.stepCharacterSandbox(dt, this.elapsedSec);
    } else {
      // Showcase pedestals use grounded static poses so nothing moonwalks in place
      this.activeRigs.forEach((rig) => {
        updateCharacterRig(rig, rig.currentAction, this.elapsedSec, dt, { staticPose: true });
      });
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    if (this.timerId !== null) window.clearTimeout(this.timerId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.controls.removeEventListener('start', this.cancelCamLerp);
    this.controls.dispose();
    this.clearMode();
    if (this.envTarget) this.envTarget.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
