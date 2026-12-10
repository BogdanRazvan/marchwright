/**
 * 3D unit figures for the UI (cards, board chips, bench, lists). One hidden WebGL renderer draws
 * each unit's battle model and copies the frame into that element's own 2D canvas, so any number
 * of figures share a single GPU context and DOM layering (tooltips, modals) keeps working.
 *
 * Animated figures play their idle loop (about 30 fps, only while on screen); static figures
 * (long lists such as the library) render once and are cached per unit.
 */
import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  LoopOnce,
  LoopRepeat,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  type AnimationAction,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { look3d, type Clips } from '../art/look3d';
import type { UnitDef } from '../core';
import { createUnitModel, preloadBodies, type UnitModel } from './models';

/** Internal render resolution (square); figures are drawn from it at their own size. */
const RES = 320;
/** Wait before another try when the stage could not start. */
const RETRY_MS = 2000;
const FRAME_MS = 1000 / 30;
/** Milliseconds per frame spent rendering stills, so a long list fills in without stalling. */
const STILL_BUDGET_MS = 6;

export interface FigureOptions {
  /** Play the idle loop (default) or render a single still. */
  readonly animate?: boolean;
}

interface Figure {
  readonly canvas: HTMLCanvasElement;
  readonly g: CanvasRenderingContext2D | null;
  readonly def: UnitDef;
  readonly animate: boolean;
  model: UnitModel | null;
  idle: AnimationAction | null;
  onScreen: boolean;
  lastDraw: number;
  drawn: boolean;
  readonly io: IntersectionObserver;
  readonly ro: ResizeObserver;
}

class UnitStage {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(28, 1, 0.05, 30);
  private readonly figures = new Set<Figure>();
  private readonly stills = new Map<string, HTMLCanvasElement>();
  private ready: Promise<void> | null = null;
  private raf = 0;
  private last = 0;

  /** Attach a figure to a canvas; returns the detach function (for React effects). */
  attach(canvas: HTMLCanvasElement, def: UnitDef, opts: FigureOptions = {}): () => void {
    const fig: Figure = {
      canvas,
      g: canvas.getContext('2d'),
      def,
      animate: opts.animate ?? true,
      model: null,
      idle: null,
      // Until the observer reports (its first callback comes right after layout).
      onScreen: false,
      lastDraw: 0,
      drawn: false,
      io: new IntersectionObserver((entries) => {
        for (const e of entries) fig.onScreen = e.isIntersecting;
      }),
      ro: new ResizeObserver(() => {
        if (this.fit(fig)) fig.drawn = false;
      }),
    };
    fig.io.observe(canvas);
    fig.ro.observe(canvas);
    this.fit(fig);
    this.figures.add(fig);
    // A cached still shows at once, even before the models finish loading.
    const still = this.stills.get(def.id);
    if (still) this.blit(fig, still);
    this.wake();
    return () => this.detach(fig);
  }

  /** Play a one-off clip on an animated figure (e.g. a cheer when picked). */
  play(canvas: HTMLCanvasElement, clip: keyof Clips): void {
    for (const f of this.figures) {
      if (f.canvas !== canvas || !f.model) continue;
      const name = look3d(f.def).clips[clip];
      const c = f.model.clips.get(name);
      if (!c) return;
      const a = f.model.mixer.clipAction(c);
      a.reset().setLoop(LoopOnce, 1).fadeIn(0.12).play();
      f.idle?.fadeOut(0.12);
      const back = (ev: { action: AnimationAction }): void => {
        if (ev.action !== a) return;
        f.model?.mixer.removeEventListener('finished', back);
        a.fadeOut(0.2);
        f.idle?.reset().fadeIn(0.2).play();
      };
      f.model.mixer.addEventListener('finished', back);
    }
  }

  private detach(f: Figure): void {
    f.io.disconnect();
    f.ro.disconnect();
    this.figures.delete(f);
    this.dropModel(f);
    if (this.figures.size === 0) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  /** Match the canvas buffer to its on-screen size; true if it changed. */
  private fit(f: Figure): boolean {
    const r = f.canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (f.canvas.width === w && f.canvas.height === h) return false;
    f.canvas.width = w;
    f.canvas.height = h;
    return true;
  }

  /** Make the renderer if there is none, then run; a failed start (a model file, no GPU) tries again. */
  private wake(): void {
    void this.init().then(
      () => this.start(),
      (e: unknown) => {
        console.error('Unit figures could not start', e);
        this.ready = null;
        setTimeout(() => {
          if (this.figures.size) this.wake();
        }, RETRY_MS);
      },
    );
  }

  /** The GPU dropped our context (a reset, or too many open): start over on a new one. */
  private readonly onLost = (): void => {
    this.renderer?.domElement.removeEventListener('webglcontextlost', this.onLost);
    this.renderer?.dispose();
    this.renderer = null;
    this.ready = null;
    this.scene.clear();
    this.wake();
  };

  private init(): Promise<void> {
    if (!this.ready) {
      this.ready = preloadBodies().then(() => {
        const r = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        r.setPixelRatio(1);
        r.setSize(RES, RES, false);
        r.setClearColor(0x000000, 0);
        r.outputColorSpace = SRGBColorSpace;
        r.toneMapping = ACESFilmicToneMapping;
        r.toneMappingExposure = 1.05;
        r.domElement.addEventListener('webglcontextlost', this.onLost);
        this.renderer = r;
        const s = this.scene;
        const pmrem = new PMREMGenerator(r);
        s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        // One hard key and little fill, as in battle, so the ink bands read (spec 0017).
        s.environmentIntensity = 0.14;
        pmrem.dispose();
        s.add(new HemisphereLight(0xffe6c4, 0x2a1d14, 0.4));
        const key = new DirectionalLight(0xfff0dc, 2.4);
        key.position.set(-2, 4, 3);
        s.add(key);
        const rim = new DirectionalLight(0x9fc2ff, 0.7);
        rim.position.set(2.5, 2.5, -3);
        s.add(rim);
        // Full-body framing for a model normalised to 1 unit tall, seen slightly from above.
        this.camera.position.set(0, 0.95, 2.75);
        this.camera.lookAt(0, 0.5, 0);
      });
    }
    return this.ready;
  }

  private start(): void {
    if (this.raf || this.figures.size === 0) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.raf = this.figures.size ? requestAnimationFrame(this.tick) : 0;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    // Stills: on-screen figures only, within a time budget (at least one per frame). An off-screen
    // card is drawn when it scrolls into view: building a model costs a few milliseconds, and the
    // library holds about 150 (spec 0018).
    const pending = [...this.figures].filter((f) => !f.animate && !f.drawn && f.onScreen);
    const until = performance.now() + STILL_BUDGET_MS;
    for (let i = 0; i < pending.length; i++) {
      const f = pending[i];
      if (!f || (i > 0 && performance.now() > until)) break;
      this.drawStill(f);
    }
    for (const f of this.figures) {
      if (!f.animate) continue;
      if (!f.model) this.buildModel(f);
      if (!f.model) continue;
      f.model.unpose();
      f.model.mixer.update(dt);
      f.model.pose();
      f.model.mount?.update();
      if (!f.onScreen || (f.drawn && now - f.lastDraw < FRAME_MS)) continue;
      // A lost context draws nothing: keep the last frame until the new one is up.
      if (!this.usable()) continue;
      f.lastDraw = now;
      f.drawn = true;
      this.render(f.model);
      if (this.renderer) this.blit(f, this.renderer.domElement);
    }
  };

  private usable(): boolean {
    return this.renderer !== null && !this.renderer.getContext().isContextLost();
  }

  /** Render a still once, cache it per unit, then free the model. */
  private drawStill(f: Figure): void {
    let still = this.stills.get(f.def.id);
    if (!still) {
      this.buildModel(f);
      if (!f.model || !this.renderer || !this.usable()) return;
      // A moment into the idle loop reads as a natural stance rather than the bind pose.
      f.model.mixer.update(0.4);
      f.model.pose();
      f.model.mount?.update();
      this.render(f.model);
      still = document.createElement('canvas');
      still.width = RES;
      still.height = RES;
      still.getContext('2d')?.drawImage(this.renderer.domElement, 0, 0);
      this.stills.set(f.def.id, still);
      this.dropModel(f);
    }
    this.blit(f, still);
    f.drawn = true;
  }

  private buildModel(f: Figure): void {
    if (f.model || !this.renderer) return;
    const look = look3d(f.def);
    const m = createUnitModel(look);
    // Normalise to 1 unit tall so every figure fills its frame the same way; turn three-quarters.
    // A machine fits by the larger of its width and height (spec 0047).
    m.root.scale.multiplyScalar(1 / Math.max(0.01, m.frame ?? m.height));
    m.root.rotation.y = 0.5;
    const clip = m.clips.get(look.clips.idle) ?? m.clips.get('Idle');
    if (clip) {
      const a = m.mixer.clipAction(clip);
      a.setLoop(LoopRepeat, Infinity).play();
      a.time = Math.random() * clip.duration;
      f.idle = a;
    }
    f.model = m;
  }

  private dropModel(f: Figure): void {
    if (!f.model) return;
    f.model.mixer.stopAllAction();
    // Materials are not disposed: that would free their compiled shaders (shared by every model of
    // the same kind) and force a recompile on the next one. They hold no GPU memory of their own.
    f.model = null;
    f.idle = null;
  }

  private render(m: UnitModel): void {
    const r = this.renderer;
    if (!r) return;
    this.scene.add(m.root);
    r.render(this.scene, this.camera);
    this.scene.remove(m.root);
  }

  private blit(f: Figure, src: HTMLCanvasElement): void {
    const g = f.g;
    if (!g) return;
    g.clearRect(0, 0, f.canvas.width, f.canvas.height);
    g.drawImage(src, 0, 0, f.canvas.width, f.canvas.height);
  }
}

/** The shared stage for every 3D figure in the UI. */
export const unitStage = new UnitStage();
if (import.meta.env.DEV) (window as unknown as { __mwStage?: UnitStage }).__mwStage = unitStage;
