/**
 * three.js scene for the character-select pedestal. Loaded lazily (dynamic
 * import) so three.js never weighs on the hub / idle loop bundle.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AnimationMixer,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  LoopOnce,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  Timer,
  TorusGeometry,
  WebGLRenderer,
  type AnimationAction,
  type AnimationClip,
  type Material,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

import type { HeroModelSpec } from "./hero-models";

export type HeroStageOptions = {
  readonly baseUrl: string;
  readonly reducedMotion: boolean;
};

export type HeroStageHandle = {
  /** Show the given model; plays its gesture when `withGesture` is true. */
  show(spec: HeroModelSpec, withGesture: boolean): Promise<void>;
  playGesture(): void;
  dispose(): void;
};

const GOLD = 0xc5a059;
const MODEL_HEIGHT = 2.1;

type LoadedModel = {
  readonly root: Object3D;
  readonly mixer: AnimationMixer;
  readonly idle: AnimationAction | null;
  readonly gesture: AnimationAction | null;
};

function disposeMaterial(material: Material): void {
  for (const value of Object.values(material)) {
    if (value !== null && typeof value === "object" && "isTexture" in value) {
      (value as Texture).dispose();
    }
  }
  material.dispose();
}

/** Free GPU resources of a subtree (geometry, materials, textures). */
function disposeObject(root: Object3D): void {
  root.traverse((node) => {
    if (node instanceof Mesh || node instanceof Points) {
      (node.geometry as BufferGeometry).dispose();
      const material = node.material as Material | Material[];
      const materials = Array.isArray(material) ? material : [material];
      materials.forEach(disposeMaterial);
    }
  });
}

/** Clones share geometry/textures with the cached template: free only their own materials. */
function disposeCloneMaterials(root: Object3D): void {
  root.traverse((node) => {
    if (node instanceof Mesh) {
      const material = node.material as Material | Material[];
      const materials = Array.isArray(material) ? material : [material];
      materials.forEach((material) => {
        material.dispose();
      });
    }
  });
}

/**
 * Darken the bright stock palette so it sits in the gold-on-black look.
 * A material whose texture failed to load gets the class colour instead of
 * rendering as untextured clay.
 */
function gradeMaterials(root: Object3D, fallbackColor: number): void {
  const tint = new Color(0xcfc3ad);
  root.traverse((node) => {
    if (!(node instanceof Mesh)) {
      return;
    }
    const mesh = node as Mesh;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    const grade = (material: Material): Material => {
      const own = material.clone();
      if (own instanceof MeshStandardMaterial) {
        if (own.map === null) {
          own.color.set(fallbackColor);
        }
        own.color.multiply(tint);
        own.roughness = Math.max(own.roughness, 0.72);
      }
      return own;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(grade)
      : grade(mesh.material);
  });
}

function buildPedestal(): Group {
  const group = new Group();

  const stone = new Mesh(
    new CylinderGeometry(0.95, 1.05, 0.16, 64),
    new MeshStandardMaterial({
      color: 0x0b0a08,
      roughness: 0.7,
      metalness: 0.3,
    }),
  );
  stone.position.y = -0.08;
  stone.receiveShadow = true;
  group.add(stone);

  const ring = new Mesh(
    new TorusGeometry(0.98, 0.012, 8, 96),
    new MeshStandardMaterial({
      color: GOLD,
      emissive: GOLD,
      emissiveIntensity: 0.9,
      roughness: 0.4,
      metalness: 0.8,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.005;
  group.add(ring);

  const shadowCatcher = new Mesh(
    new CircleGeometry(0.95, 48),
    new ShadowMaterial({ opacity: 0.55 }),
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.position.y = 0.002;
  shadowCatcher.receiveShadow = true;
  group.add(shadowCatcher);

  return group;
}

function buildMotes(count: number): Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const radius = 0.4 + Math.random() * 1.6;
    const angle = Math.random() * Math.PI * 2;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.random() * 3;
    positions[i * 3 + 2] = Math.sin(angle) * radius - 0.4;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  return new Points(
    geometry,
    new PointsMaterial({
      color: 0xe0c48a,
      size: 0.025,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
}

export function createHeroStage(
  canvas: HTMLCanvasElement,
  options: HeroStageOptions,
): HeroStageHandle {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  scene.fog = new FogExp2(0x07070b, 0.11);

  const camera = new PerspectiveCamera(25, 1, 0.1, 50);
  camera.position.set(0, 1.5, 6.9);
  camera.lookAt(0, 0.95, 0);

  scene.add(new HemisphereLight(0x39404f, 0x050403, 0.9));

  const key = new DirectionalLight(0xffd9a0, 2.4);
  key.position.set(2.2, 4.2, 3.0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -1.5;
  key.shadow.camera.right = 1.5;
  key.shadow.camera.top = 3;
  key.shadow.camera.bottom = -0.5;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new DirectionalLight(GOLD, 4.2);
  rim.position.set(-1.6, 3.2, -3.4);
  scene.add(rim);

  const fill = new DirectionalLight(0x4a8b99, 0.7);
  fill.position.set(-3.5, 1.5, 2);
  scene.add(fill);

  scene.add(buildPedestal());

  const motes = options.reducedMotion ? null : buildMotes(140);
  if (motes !== null) {
    scene.add(motes);
  }

  const turntable = new Group();
  scene.add(turntable);

  const loader = new GLTFLoader();
  const templates = new Map<
    string,
    Promise<{ scene: Object3D; clips: AnimationClip[] }>
  >();
  const timer = new Timer();

  let current: LoadedModel | null = null;
  let showToken = 0;
  let disposed = false;
  let rotationTarget = -0.35;
  let rotation = rotationTarget;

  const loadTemplate = (file: string) => {
    let pending = templates.get(file);
    if (pending === undefined) {
      pending = loader
        .loadAsync(`${options.baseUrl}${file}`)
        .then((gltf) => ({ scene: gltf.scene, clips: gltf.animations }));
      templates.set(file, pending);
    }
    return pending;
  };

  const playGesture = (): void => {
    const model = current;
    if (model === null || model.gesture === null || options.reducedMotion) {
      return;
    }
    const { gesture, idle } = model;
    gesture.reset();
    gesture.setLoop(LoopOnce, 1);
    gesture.clampWhenFinished = true;
    gesture.fadeIn(0.2).play();
    idle?.fadeOut(0.2);
  };

  const show = async (
    spec: HeroModelSpec,
    withGesture: boolean,
  ): Promise<void> => {
    const token = ++showToken;
    const template = await loadTemplate(spec.file);
    if (disposed || token !== showToken) {
      return;
    }

    const root = cloneSkinned(template.scene);
    gradeMaterials(root, spec.fallbackColor);

    // Normalise height so every model fills the pedestal the same way.
    root.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(root);
    const height = bounds.max.y - bounds.min.y;
    if (Number.isFinite(height) && height > 0) {
      root.scale.setScalar(MODEL_HEIGHT / height);
    }

    const mixer = new AnimationMixer(root);
    const idleClip = template.clips.find((c) => c.name === spec.idleClip);
    const gestureClip = template.clips.find((c) => c.name === spec.gestureClip);
    const idle = idleClip ? mixer.clipAction(idleClip) : null;
    const gesture = gestureClip ? mixer.clipAction(gestureClip) : null;
    idle?.play();
    mixer.addEventListener("finished", (event) => {
      if (event.action === gesture) {
        idle?.reset().fadeIn(0.35).play();
        event.action.fadeOut(0.35);
      }
    });

    if (current !== null) {
      turntable.remove(current.root);
      current.mixer.stopAllAction();
      disposeCloneMaterials(current.root);
    }
    current = { root, mixer, idle, gesture };
    turntable.add(root);
    if (withGesture) {
      playGesture();
    }
  };

  // Drag to turn the hero.
  let dragX: number | null = null;
  const onPointerDown = (event: PointerEvent): void => {
    dragX = event.clientX;
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent): void => {
    if (dragX === null) {
      return;
    }
    rotationTarget += (event.clientX - dragX) * 0.01;
    dragX = event.clientX;
  };
  const onPointerUp = (event: PointerEvent): void => {
    dragX = null;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  const resize = (): void => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) {
      return;
    }
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  const frame = (timestamp: number): void => {
    timer.update(timestamp);
    const delta = Math.min(timer.getDelta(), 0.1);
    const elapsed = timer.getElapsed();
    current?.mixer.update(delta);
    rotation += (rotationTarget - rotation) * Math.min(1, delta * 8);
    turntable.rotation.y = rotation;
    if (motes !== null) {
      motes.rotation.y = elapsed * 0.03;
      motes.position.y = Math.sin(elapsed * 0.4) * 0.05;
    }
    renderer.render(scene, camera);
  };

  const onVisibility = (): void => {
    if (document.hidden) {
      renderer.setAnimationLoop(null);
    } else {
      timer.reset();
      renderer.setAnimationLoop(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  renderer.setAnimationLoop(frame);

  return {
    show,
    playGesture,
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      document.removeEventListener("visibilitychange", onVisibility);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      if (current !== null) {
        current.mixer.stopAllAction();
        disposeCloneMaterials(current.root);
        turntable.remove(current.root);
        current = null;
      }
      disposeObject(scene);
      for (const pending of templates.values()) {
        void pending.then(
          (template) => {
            disposeObject(template.scene);
          },
          () => undefined,
        );
      }
      renderer.dispose();
    },
  };
}
