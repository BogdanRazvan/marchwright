/**
 * Close-up turntable for one unit, used by the character library: the unit's battle model on a
 * stone pedestal under studio lighting, slowly turning, draggable to rotate, with buttons to
 * play its animations.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  type AnimationAction,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { look3d, type Clips, type Look3D } from '../art/look3d';
import type { UnitDef } from '../core';
import { createUnitModel, preloadBodies, type UnitModel } from './models';
import { createAura, type Aura } from './aura';

export type ViewerClip = keyof Clips;

export class UnitViewer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera: PerspectiveCamera;
  private readonly turntable = new Group();
  private model: UnitModel | null = null;
  private look: Look3D | null = null;
  /** The one-shot clip playing, if any. */
  private shot: AnimationAction | null = null;
  private aura: Aura | null = null;
  private base: AnimationAction | null = null;
  private raf = 0;
  private last = performance.now();
  private spin = 0.35;
  private dragX: number | null = null;
  private idleSince = 0;
  private readonly ring: Mesh;
  private disposed = false;
  private readonly resize: ResizeObserver;

  constructor(private readonly host: HTMLElement) {
    const r = new WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    r.outputColorSpace = SRGBColorSpace;
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.domElement.style.display = 'block';
    r.domElement.style.width = '100%';
    r.domElement.style.height = '100%';
    r.domElement.style.cursor = 'grab';
    host.appendChild(r.domElement);
    this.renderer = r;

    this.camera = new PerspectiveCamera(30, 1, 0.05, 50);
    this.camera.position.set(0, 1.35, 4.7);
    this.camera.lookAt(0, 0.6, 0);

    const s = this.scene;
    const pmrem = new PMREMGenerator(r);
    s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    // One hard key and little fill, as in battle, so the ink bands read (spec 0017).
    s.environmentIntensity = 0.14;
    pmrem.dispose();
    s.add(new HemisphereLight(0xffe6c4, 0x2a1d14, 0.35));
    const key = new DirectionalLight(0xfff0dc, 2.6);
    key.position.set(-2, 4, 3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -1.5;
    key.shadow.camera.right = 1.5;
    key.shadow.camera.top = 2;
    key.shadow.camera.bottom = -1;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    s.add(key);
    const rim = new DirectionalLight(0x9fc2ff, 0.7);
    rim.position.set(2.5, 2.5, -3);
    s.add(rim);
    const warm = new DirectionalLight(0xff9a55, 0.35);
    warm.position.set(3, 1, 2);
    s.add(warm);

    // Pedestal: a dark stone drum with a glowing rarity ring at its rim.
    const stone = new MeshStandardMaterial({ color: 0x3a3029, roughness: 0.85, metalness: 0.05 });
    const ped = new Mesh(new CylinderGeometry(0.78, 0.86, 0.16, 48), stone);
    ped.position.y = -0.08;
    ped.receiveShadow = true;
    s.add(ped);
    const top = new Mesh(
      new CircleGeometry(0.74, 48),
      new MeshStandardMaterial({ color: 0x5a4a3c, roughness: 0.7, metalness: 0.1 }),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.002;
    top.receiveShadow = true;
    s.add(top);
    this.ring = new Mesh(
      new CylinderGeometry(0.8, 0.8, 0.02, 64, 1, true),
      new MeshBasicMaterial({
        color: 0xd8b26a,
        transparent: true,
        opacity: 0.7,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.ring.position.y = 0.0;
    s.add(this.ring);
    s.add(this.turntable);

    const el = r.domElement;
    el.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    this.raf = requestAnimationFrame(this.frame);
  }

  /** Show a unit (loads its body if needed). */
  async show(def: UnitDef): Promise<void> {
    const look = look3d(def);
    // All bodies: gear may be borrowed from any of them.
    await preloadBodies();
    if (this.disposed) return;
    this.clearModel();
    const m = createUnitModel(look);
    // Fit the model to the pedestal: bosses and high rarities are larger in battle.
    const fit = 1.25 / m.height;
    m.root.scale.multiplyScalar(fit);
    // A paper puppet is shown side-on, facing right (spec 0020).
    if (m.puppet) {
      m.root.rotation.y = Math.PI / 2;
      this.turntable.rotation.y = 0;
    }
    this.turntable.add(m.root);
    this.model = m;
    this.look = look;
    this.aura = createAura(look, 1.25);
    if (this.aura) this.scene.add(this.aura.group);
    (this.ring.material as MeshBasicMaterial).color.set(new Color(look.stars > 1 ? look.color : '#d8b26a'));
    this.base = this.playLoop(look.clips.idle);
  }

  /** Play one animation, then return to idle. */
  play(clip: ViewerClip): void {
    // A clip that starts binds the bare clip pose, not the figure's posture.
    this.model?.unpose();
    const m = this.model;
    const look = this.look;
    if (!m || !look) return;
    const name = look.clips[clip];
    // Any clip but a death puts a fallen horse back on its feet (a death can be cut short).
    if (clip !== 'death') m.mount?.revive();
    if (clip === 'idle' || clip === 'run') {
      // A rider's run is its seated idle; the horse gallops.
      m.mount?.gait(clip === 'run' ? 2.2 : 0);
      this.base = this.playLoop(name);
      return;
    }
    if (clip === 'death') m.mount?.die();
    if (clip === 'hit' || clip === 'hitHeavy') m.mount?.flinch(1);
    const c = m.clips.get(name);
    if (!c) return;
    const a = m.mixer.clipAction(c);
    a.reset();
    a.setLoop(LoopOnce, 1);
    a.clampWhenFinished = clip === 'death';
    a.fadeIn(0.15).play();
    this.base?.fadeOut(0.15);
    this.shot = a;
    m.mixer.addEventListener('finished', this.onFinished);
  }

  private readonly onFinished = (e: { action: AnimationAction }): void => {
    const m = this.model;
    const look = this.look;
    // The horse's own one-shots (a flinch) finish on the same mixer: not ours.
    if (!m || !look || e.action !== this.shot) return;
    m.mixer.removeEventListener('finished', this.onFinished);
    if (e.action.getClip().name === look.clips.death) {
      window.setTimeout(() => {
        if (this.model !== m) return;
        m.mount?.revive();
        e.action.fadeOut(0.3);
        this.base = this.playLoop(look.clips.idle);
      }, 900);
      return;
    }
    e.action.fadeOut(0.2);
    this.base?.reset().fadeIn(0.2).play();
  };

  private playLoop(name: string): AnimationAction | null {
    const m = this.model;
    if (!m) return null;
    m.unpose();
    const c = m.clips.get(name);
    if (!c) return null;
    const a = m.mixer.clipAction(c);
    a.setLoop(LoopRepeat, Infinity);
    a.reset().fadeIn(0.2).play();
    if (this.base && this.base !== a) this.base.fadeOut(0.2);
    return a;
  }

  private clearModel(): void {
    if (!this.model) return;
    this.model.mixer.stopAllAction();
    this.aura?.dispose();
    this.aura = null;
    this.turntable.remove(this.model.root);
    // Materials are not disposed: that would free their compiled shaders (shared by every model of
    // the same kind) and force a recompile on the next one. They hold no GPU memory of their own.
    this.model = null;
    this.base = null;
  }

  private readonly onDown = (e: PointerEvent): void => {
    this.dragX = e.clientX;
    this.renderer.domElement.style.cursor = 'grabbing';
  };
  private readonly onMove = (e: PointerEvent): void => {
    if (this.dragX === null) return;
    this.turntable.rotation.y += (e.clientX - this.dragX) * 0.012;
    this.dragX = e.clientX;
    this.idleSince = performance.now();
  };
  private readonly onUp = (): void => {
    this.dragX = null;
    this.renderer.domElement.style.cursor = 'grab';
  };

  private fit(): void {
    const w = Math.max(1, this.host.clientWidth);
    const h = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private readonly frame = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // Auto-turn, pausing for a few seconds after the player drags.
    if (this.dragX === null && now - this.idleSince > 2500) {
      // A puppet sways a little instead of spinning edge-on (it is a flat card).
      if (this.model?.puppet)
        this.turntable.rotation.y +=
          (0.35 * Math.sin(now / 1800) - this.turntable.rotation.y) * Math.min(1, dt * 2);
      else this.turntable.rotation.y += this.spin * dt;
    }
    this.model?.unpose();
    this.model?.mixer.update(dt);
    this.model?.pose();
    this.model?.mount?.update();
    this.aura?.update(now / 1000);
    (this.ring.material as MeshBasicMaterial).opacity = 0.5 + Math.sin(now / 700) * 0.15;
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.frame);
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.clearModel();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
