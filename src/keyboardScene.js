import {
  Box3,
  Color,
  DirectionalLight,
  Group,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const MODEL_URL = "/models/keyboard.glb";
const PRESS_DEPTH = 3;
const PRESS_MS = 45;
const VIEW_DIRECTION = new Vector3(0, 1, 0.62).normalize();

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
  const size = bounds.getSize(new Vector3());
  model.scene.position.sub(bounds.getCenter(new Vector3()));

  const materials = new Set();
  root.traverse((node) => node.isMesh && materials.add(node.material));
  const keys = new Map();
  let pressedMaterial;
  for (const node of model.scene.getObjectByName("Keys").children) {
    if (!pressedMaterial) {
      pressedMaterial = node.material.clone();
      pressedMaterial.emissive = new Color("#fdee00");
      pressedMaterial.emissiveIntensity = 0.22;
      pressedMaterial.color.set("#fdee00");
      materials.add(pressedMaterial);
    }
    keys.set(node.name, {
      node,
      material: node.material,
      rest: node.position.z,
      depth: 0,
      down: false,
    });
  }

  const camera = new PerspectiveCamera(20, 1, 1, 20000);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let last = 0;

  // Frames are drawn only while a key is moving, so an idle keyboard is free.
  function draw(now) {
    frame = 0;
    const step = last ? (now - last) / PRESS_MS : 0.35;
    last = now;
    let moving = false;
    for (const key of keys.values()) {
      const goal = key.down && !motion.matches ? 1 : 0;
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
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const halfWidth = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    const distance = (size.x * 0.52) / halfWidth + size.z / 2;
    camera.position.copy(VIEW_DIRECTION).multiplyScalar(distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    request();
  }
  container.append(renderer.domElement);
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  return {
    setKey(code, down) {
      const key = keys.get(code);
      if (!key || key.down === down) return;
      key.down = down;
      key.node.material = down ? pressedMaterial : key.material;
      request();
    },
    releaseAll() {
      for (const code of keys.keys()) this.setKey(code, false);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      root.traverse((node) => node.geometry?.dispose());
      for (const material of materials) {
        for (const value of Object.values(material))
          if (value?.isTexture) value.dispose();
        material.dispose();
      }
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
