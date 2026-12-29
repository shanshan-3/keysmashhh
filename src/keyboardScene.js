import {
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  OrthographicCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { chartColor } from "./chartTheme.js";
import { reducedMotion } from "./motion.js";

const MODEL_URL = "/models/keyboard.glb";
const PRESS_DEPTH = 3;
const PRESS_MS = 45;
const ERROR_FLASH_MS = 160;
// The two paints in the model's texture: green modifiers, cream letters.
const PAINT_MOD = [75, 96, 64];
const PAINT_LETTER = [238, 216, 196];
// Nearly overhead, leaning just enough for a key press to be visible.
const VIEW_DIRECTION = new Vector3(0, 1, 0.3).normalize();

const channels = (name) =>
  chartColor(name)
    .match(/[0-9a-f]{2}/gi)
    .map((part) => parseInt(part, 16));

// Repaints a texture. Each pixel sits between two paints, so the soft edges of
// the letters survive.
function repaint(texture, from, to, target) {
  const { width, height } = texture.image;
  const canvas = target?.image ?? document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(texture.image, 0, 0);
  const pixels = context.getImageData(0, 0, width, height);
  const { data } = pixels;
  const span = from[1].map((value, i) => value - from[0][i]);
  const size = span.reduce((sum, value) => sum + value * value, 0);
  for (let p = 0; p < data.length; p += 4) {
    let mix = 0;
    for (let i = 0; i < 3; i++) mix += (data[p + i] - from[0][i]) * span[i];
    mix = Math.max(0, Math.min(1, mix / size));
    for (let i = 0; i < 3; i++)
      data[p + i] = to[0][i] + (to[1][i] - to[0][i]) * mix;
  }
  context.putImageData(pixels, 0, 0);
  const painted = target ?? new CanvasTexture(canvas);
  if (!target) {
    painted.colorSpace = texture.colorSpace;
    painted.flipY = texture.flipY;
    painted.wrapS = texture.wrapS;
    painted.wrapT = texture.wrapT;
    painted.anisotropy = texture.anisotropy;
  }
  painted.needsUpdate = true;
  return painted;
}

// Key nodes in the model are named after KeyboardEvent.code values.
export async function createKeyboardScene(container, signal) {
  const response = await fetch(MODEL_URL, { signal });
  if (!response.ok) throw new Error("Keyboard model unavailable");
  const model = await new GLTFLoader().parseAsync(
    await response.arrayBuffer(),
    "",
  );
  signal.throwIfAborted();

  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  const scene = new Scene();
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  generator.dispose();
  const light = new DirectionalLight(0xffffff, 1.1);
  light.position.set(-0.5, 1, 0.4);
  scene.add(light);

  const root = new Group();
  root.add(model.scene);
  scene.add(root);
  const bounds = new Box3().setFromObject(root);
  model.scene.position.sub(bounds.getCenter(new Vector3()));

  const materials = new Set();
  root.traverse((node) => node.isMesh && materials.add(node.material));
  const keys = new Map();
  let pressedMaterial;
  let hintMaterial;
  let errorMaterial;
  for (const node of model.scene.getObjectByName("Keys").children) {
    if (!pressedMaterial) {
      pressedMaterial = node.material.clone();
      pressedMaterial.emissive = new Color("#8fd07f");
      pressedMaterial.emissiveIntensity = 0.22;
      pressedMaterial.color.set("#8fd07f");
      materials.add(pressedMaterial);

      hintMaterial = node.material.clone();
      hintMaterial.emissive = new Color("#8fd07f");
      hintMaterial.emissiveIntensity = 0.12;
      hintMaterial.color.set("#ffffff").lerp(new Color("#8fd07f"), 0.45);
      materials.add(hintMaterial);

      errorMaterial = node.material.clone();
      errorMaterial.emissive = new Color("#d9483b");
      errorMaterial.emissiveIntensity = 0.24;
      errorMaterial.color.set("#d9483b");
      materials.add(errorMaterial);
    }
    keys.set(node.name, {
      node,
      material: node.material,
      rest: node.position.z,
      depth: 0,
      down: false,
      hint: false,
      errorTimer: 0,
    });
  }

  // Escape and Enter may carry their own color.
  const popMaterial = keys.get("Escape").material.clone();
  materials.add(popMaterial);
  for (const code of ["Escape", "Enter"]) {
    const key = keys.get(code);
    key.material = popMaterial;
    key.node.material = popMaterial;
  }
  const keyMaterial = keys.get("KeyA").material;
  const keyPaint = keyMaterial.map;
  const caseMaterials = [...materials].filter(
    (material) => material.map && material.map !== keyPaint,
  );
  const casePaints = caseMaterials.map((material) => material.map);
  let paintedKeys;
  let paintedPop;
  let paintedCases = [];

  function setColors() {
    const letter = channels("--key-letter");
    const mod = channels("--key-mod");
    const pop = channels("--key-pop");
    const caseColor = channels("--key-case");
    const paints = [PAINT_MOD, PAINT_LETTER];
    paintedKeys = repaint(keyPaint, paints, [mod, letter], paintedKeys);
    paintedPop = repaint(keyPaint, paints, [pop, letter], paintedPop);
    for (const material of [
      keyMaterial,
      pressedMaterial,
      hintMaterial,
      errorMaterial,
    ])
      material.map = paintedKeys;
    popMaterial.map = paintedPop;
    paintedCases = casePaints.map((paint, index) =>
      repaint(
        paint,
        [
          [0, 0, 0],
          [37, 49, 36],
        ],
        [caseColor.map((value) => value * 0.4), caseColor],
        paintedCases[index],
      ),
    );
    caseMaterials.forEach((material, index) => {
      material.map = paintedCases[index];
    });
    const glow = new Color(chartColor("--key-glow"));
    pressedMaterial.emissive.copy(glow);
    pressedMaterial.color.copy(glow);
    hintMaterial.emissive.copy(glow);
    hintMaterial.color.set("#ffffff").lerp(glow, 0.45);
  }
  setColors();

  // Without perspective the sides stay parallel, so the keyboard faces the typist.
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  camera.position.copy(VIEW_DIRECTION).multiplyScalar(2000);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const view = new Box3();
  const point = new Vector3();
  root.updateMatrixWorld(true);
  root.traverse((node) => {
    const position = node.geometry?.attributes.position;
    for (let i = 0; i < (position?.count ?? 0); i++)
      view.expandByPoint(
        point
          .fromBufferAttribute(position, i)
          .applyMatrix4(node.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse),
      );
  });
  const viewSize = view.getSize(new Vector3()).multiplyScalar(1.01);
  const viewCenter = view.getCenter(new Vector3());
  const raycaster = new Raycaster();
  let frame = 0;
  let last = 0;
  let disposed = false;
  let hinted = new Set();

  // Single priority helper so overlapping error, press and hint never stick.
  function keyState(key) {
    if (key.errorTimer) return "error";
    if (key.down) return "pressed";
    if (key.hint) return "hint";
    return "normal";
  }

  function applyMaterial(key) {
    const state = keyState(key);
    const next =
      state === "error"
        ? errorMaterial
        : state === "pressed"
          ? pressedMaterial
          : state === "hint"
            ? hintMaterial
            : key.material;
    if (key.node.material === next) return false;
    key.node.material = next;
    return true;
  }

  // Frames are drawn only while a key is moving, so an idle keyboard is free.
  function draw(now) {
    frame = 0;
    if (disposed) return;
    const step = last ? (now - last) / PRESS_MS : 0.35;
    last = now;
    let moving = false;
    for (const key of keys.values()) {
      const goal = key.down && !reducedMotion.matches ? 1 : 0;
      if (key.depth === goal) continue;
      key.depth =
        goal > key.depth
          ? Math.min(goal, key.depth + step)
          : Math.max(goal, key.depth - step / 2);
      key.node.position.z = key.rest - key.depth * PRESS_DEPTH;
      if (key.depth !== goal) moving = true;
    }
    renderer.render(scene, camera);
    if (moving) request();
    else last = 0;
  }
  function request() {
    if (!frame && !disposed) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    const scale = Math.max(viewSize.x / width, viewSize.y / height) / 2;
    camera.left = viewCenter.x - width * scale;
    camera.right = viewCenter.x + width * scale;
    camera.top = viewCenter.y + height * scale;
    camera.bottom = viewCenter.y - height * scale;
    camera.updateProjectionMatrix();
    request();
  }
  container.append(renderer.domElement);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    setKey(code, down) {
      if (disposed) return;
      const key = keys.get(code);
      if (!key || key.down === down) return;
      key.down = down;
      applyMaterial(key);
      request();
    },
    // The key under a point on the page, or null.
    keyAt(clientX, clientY) {
      const box = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(
        new Vector2(
          ((clientX - box.left) / box.width) * 2 - 1,
          1 - ((clientY - box.top) / box.height) * 2,
        ),
        camera,
      );
      const nodes = [...keys.values()].map((key) => key.node);
      let node = raycaster.intersectObjects(nodes, true)[0]?.object;
      while (node && !keys.has(node.name)) node = node.parent;
      return node?.name ?? null;
    },
    setColors() {
      if (disposed) return;
      setColors();
      request();
    },
    setHint(codes) {
      if (disposed) return;
      const next = new Set(Array.isArray(codes) ? codes : []);
      let dirty = false;
      for (const code of hinted) {
        if (next.has(code)) continue;
        const key = keys.get(code);
        if (key) {
          key.hint = false;
          if (applyMaterial(key)) dirty = true;
        }
      }
      const active = new Set();
      for (const code of next) {
        const key = keys.get(code);
        if (!key) continue;
        active.add(code);
        if (!key.hint) {
          key.hint = true;
          if (applyMaterial(key)) dirty = true;
        }
      }
      hinted = active;
      if (dirty) request();
    },
    flashError(code) {
      if (disposed) return;
      const key = keys.get(code);
      if (!key) return;
      if (key.errorTimer) clearTimeout(key.errorTimer);
      key.errorTimer = setTimeout(() => {
        key.errorTimer = 0;
        if (disposed) return;
        if (applyMaterial(key)) request();
      }, ERROR_FLASH_MS);
      if (applyMaterial(key)) request();
    },
    releaseAll() {
      if (disposed) return;
      let dirty = false;
      for (const key of keys.values()) {
        if (key.errorTimer) {
          clearTimeout(key.errorTimer);
          key.errorTimer = 0;
        }
        if (key.down) {
          key.down = false;
          dirty = true;
        }
        if (applyMaterial(key) || key.depth > 0) dirty = true;
      }
      if (dirty) request();
    },
    getKeyState(code) {
      const key = keys.get(code);
      return key ? keyState(key) : null;
    },
    dispose() {
      disposed = true;
      for (const key of keys.values()) {
        if (key.errorTimer) {
          clearTimeout(key.errorTimer);
          key.errorTimer = 0;
        }
      }
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.traverse((node) => node.geometry?.dispose());
      for (const material of materials) {
        for (const value of Object.values(material))
          if (value?.isTexture) value.dispose();
        material.dispose();
      }
      keyPaint.dispose();
      for (const paint of casePaints) paint.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
