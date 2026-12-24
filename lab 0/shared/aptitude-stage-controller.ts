import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ENGINE_REGISTRY, SimulationEngineInstance } from '../animations';
import { AptitudeQuestion, RenderQuality, SimulationTheme, SolvedQuestionData } from './types';

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer)) {
        return true;
      }
    }
    const base = String(gl.getParameter(gl.RENDERER) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(base);
  } catch {
    return false;
  }
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 3.65, 7.6);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0.85, 0);

/**
 * Reusable WebGL Three.js host for the Aptitude Visualization Studio.
 * Mounts one active SimulationEngineInstance at a time and disposes outgoing
 * geometries, materials, and textures cleanly on question switches.
 */
export class AptitudeStageController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmrem: THREE.PMREMGenerator;
  private envTarget: THREE.WebGLRenderTarget | null = null;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private resizeObserver: ResizeObserver;

  private activeEngine: SimulationEngineInstance | null = null;
  private activeQuestionId: string | null = null;
  private currentProgress = 0;
  private currentSolved: SolvedQuestionData | null = null;
  private quality: RenderQuality = 'balanced';
  private softwareGl = false;

  private rafId: number | null = null;
  private timerId: number | null = null;
  private disposed = false;
  private contextLost = false;
  private startMs = performance.now();
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;

  constructor(container: HTMLElement, initialQuality: RenderQuality = 'balanced') {
    this.container = container;
    this.quality = initialQuality;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    this.softwareGl = probeGl ? detectSoftwareGl(probeGl) : false;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.softwareGl,
      alpha: false,
      powerPreference: this.softwareGl ? 'low-power' : 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#E8ECF2');
    this.scene.fog = new THREE.Fog('#E8ECF2', 16, 36);

    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    this.camera.position.copy(DEFAULT_CAMERA_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_CAMERA_TARGET);
    this.controls.enableDamping = !this.softwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.8;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.addEventListener('start', this.cancelCameraLerp);
    this.controls.update();

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      const roomEnv = new RoomEnvironment();
      this.envTarget = this.pmrem.fromScene(roomEnv, 0.04);
      this.scene.environment = this.envTarget.texture;
      roomEnv.dispose();
    } catch {
      this.envTarget = null;
    }

    // 3-point + hemisphere studio diorama lighting rig
    this.hemiLight = new THREE.HemisphereLight('#F0F6FF', '#C8BFA8', 1.0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF7E8', 2.05);
    this.keyLight.position.set(5.6, 8.8, 6.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    const frustum = 6.2;
    this.keyLight.shadow.camera.left = -frustum;
    this.keyLight.shadow.camera.right = frustum;
    this.keyLight.shadow.camera.top = frustum;
    this.keyLight.shadow.camera.bottom = -frustum;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight('#CFE0FA', 0.72);
    this.fillLight.position.set(-5.8, 4.4, 3.2);
    this.scene.add(this.fillLight);

    this.rimLight = new THREE.DirectionalLight('#FFFFFF', 0.45);
    this.rimLight.position.set(-1.5, 5.2, -6.4);
    this.scene.add(this.rimLight);

    this.applyQualitySettings();

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.scheduleNextTick();
  }

  private cancelCameraLerp = (): void => {
    this.cameraGoalPos = null;
    this.cameraGoalTarget = null;
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.scheduleNextTick();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderFrame();
  }

  private applyQualitySettings(): void {
    const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    let dpr = 1;
    let enableShadows = false;

    if (this.softwareGl) {
      dpr = 1;
      enableShadows = false;
    } else if (this.quality === 'performance') {
      dpr = 1;
      enableShadows = false;
    } else if (this.quality === 'balanced') {
      dpr = Math.min(rawDpr, 1.5);
      enableShadows = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
    } else {
      dpr = Math.min(rawDpr, 2);
      enableShadows = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
    }

    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = enableShadows;
    this.keyLight.castShadow = enableShadows;
    if (this.keyLight.shadow.map) {
      this.keyLight.shadow.map.dispose();
      this.keyLight.shadow.map = null;
    }
    this.handleResize();
  }

  public setQuality(quality: RenderQuality): void {
    if (this.quality === quality) return;
    this.quality = quality;
    this.applyQualitySettings();
  }

  public isSoftwareGl(): boolean {
    return this.softwareGl;
  }

  public loadQuestion(
    question: AptitudeQuestion,
    solved: SolvedQuestionData,
    theme: SimulationTheme,
  ): void {
    if (this.disposed) return;
    this.currentSolved = solved;

    // Update topic-specific environment lighting & background
    this.scene.background = new THREE.Color(theme.backgroundHex);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(theme.fogHex);
    } else {
      this.scene.fog = new THREE.Fog(theme.fogHex, 16, 36);
    }
    this.keyLight.color.set(theme.keyColor);
    this.keyLight.intensity = theme.keyIntensity;
    this.hemiLight.color.set(theme.hemiSky);
    this.hemiLight.groundColor.set(theme.hemiGround);
    this.hemiLight.intensity = theme.hemiIntensity;

    // Subtle tinted fill light to tie every topic's diorama atmosphere together
    this.fillLight.color.set(theme.accentHex).lerp(new THREE.Color('#E2ECF9'), 0.78);

    // Mount new engine if question changed
    if (this.activeQuestionId !== question.id) {
      this.disposeActiveEngine();
      const factory = ENGINE_REGISTRY[question.sceneFamily];
      const engine = factory(question, solved);
      this.scene.add(engine.group);
      this.activeEngine = engine;
      this.activeQuestionId = question.id;

      // Reset camera gently to default diorama view for the new topic
      this.camera.position.copy(DEFAULT_CAMERA_POS);
      this.controls.target.copy(DEFAULT_CAMERA_TARGET);
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.controls.update();
    }

    const elapsedSec = (performance.now() - this.startMs) * 0.001;
    this.activeEngine?.update(this.currentProgress, elapsedSec, solved);
    this.renderFrame();
  }

  public updateState(progress: number, solved: SolvedQuestionData): void {
    if (this.disposed) return;
    this.currentProgress = Math.max(0, Math.min(1, progress));
    this.currentSolved = solved;
    if (this.activeEngine) {
      const elapsedSec = (performance.now() - this.startMs) * 0.001;
      this.activeEngine.update(this.currentProgress, elapsedSec, solved);
    }
  }

  public resetCamera(): void {
    if (this.disposed) return;
    if (this.softwareGl) {
      this.camera.position.copy(DEFAULT_CAMERA_POS);
      this.controls.target.copy(DEFAULT_CAMERA_TARGET);
      this.controls.update();
      this.renderFrame();
    } else {
      this.cameraGoalPos = DEFAULT_CAMERA_POS.clone();
      this.cameraGoalTarget = DEFAULT_CAMERA_TARGET.clone();
    }
  }

  private disposeActiveEngine(): void {
    if (this.activeEngine) {
      this.scene.remove(this.activeEngine.group);
      this.activeEngine.dispose();
      this.activeEngine = null;
    }
    this.activeQuestionId = null;
  }

  private renderFrame(): void {
    if (this.disposed || this.contextLost) return;
    this.renderer.render(this.scene, this.camera);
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
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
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
    if (this.softwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.rafId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    if (this.cameraGoalPos && this.cameraGoalTarget) {
      this.camera.position.lerp(this.cameraGoalPos, 0.14);
      this.controls.target.lerp(this.cameraGoalTarget, 0.14);
      if (
        this.camera.position.distanceTo(this.cameraGoalPos) < 0.02 &&
        this.controls.target.distanceTo(this.cameraGoalTarget) < 0.02
      ) {
        this.camera.position.copy(this.cameraGoalPos);
        this.controls.target.copy(this.cameraGoalTarget);
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    }

    if (this.activeEngine && this.currentSolved) {
      const elapsedSec = (performance.now() - this.startMs) * 0.001;
      this.activeEngine.update(this.currentProgress, elapsedSec, this.currentSolved);
    }

    this.controls.update();
    this.renderFrame();
    this.scheduleNextTick();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }

    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.cancelCameraLerp);
    this.controls.dispose();

    this.disposeActiveEngine();

    if (this.envTarget) {
      this.envTarget.dispose();
      this.envTarget = null;
    }
    this.pmrem.dispose();

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
