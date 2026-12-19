import {
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CubeTexture,
  CylinderGeometry,
  DirectionalLight,
  GridHelper,
  HemisphereLight,
  InstancedMesh,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  MixOperation,
  DoubleSide,
  LatheGeometry,
  Vector2,
  Object3D,
  OrthographicCamera,
  PCFShadowMap,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer
} from "three";
import { placeMarker, type ScreenPoint } from "./markers";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { clamp, rad, Rig, type Emit, type Finish, type Form, type Draw } from "./rig";

import { betweenViews, viewAngles, type CameraPose } from "./camera";
export interface Display {
  draw: Draw;
  motion: boolean;
  pose: CameraPose;
  anchors: (HTMLElement | null)[];
}
export interface Viewer {
  refresh: () => void;
  dispose: () => void;
}

// A self-contained studio reflection map. The six faces share the same horizon.
function studioMap() {
  const faces = Array.from({ length: 6 }, (_, i) => {
    const panel = document.createElement("canvas");
    panel.width = panel.height = 128;
    const g = panel.getContext("2d")!;
    const gradient = g.createLinearGradient(0, 0, 0, 128);
    for (const [t, c] of [
      [0, "#b7dfef"],
      [0.38, "#395570"],
      [0.48, "#0c2339"],
      [0.53, "#9bacb9"],
      [0.62, "#36536a"],
      [1, "#0a1529"]
    ] as const) {
      gradient.addColorStop(t, c);
    }
    g.fillStyle = i === 2 ? "#cae0f1" : i === 3 ? "#0a1529" : gradient;
    g.fillRect(0, 0, 128, 128);
    if (i !== 3) {
      g.fillStyle = i % 2 ? "#fff6e3" : "#e4faff";
      g.fillRect(22, 6, 23, 66);
      g.fillRect(52, 6, 4, 66);
      g.fillRect(94, 24, 8, 56);
    }
    return panel;
  });
  const map = new CubeTexture(faces);
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createInventory(scene: Scene) {
  const map = studioMap();
  const materials: Record<Finish, Material> = {
    alloy: new MeshPhongMaterial({ specular: 0xc5edff, shininess: 68, envMap: map, reflectivity: 0.27, combine: MixOperation }),
    enamel: new MeshPhongMaterial({ specular: 0x536678, shininess: 48 }),
    rubber: new MeshPhongMaterial({ specular: 0x0b1621, shininess: 14 }),
    glass: new MeshPhongMaterial({
      side: DoubleSide,
      specular: 0xe8fbff,
      shininess: 88,
      envMap: map,
      reflectivity: 0.35,
      combine: MixOperation,
      transparent: true,
      opacity: 0.23,
      depthWrite: false
    }),
    liquid: new MeshPhongMaterial({ specular: 0x68a3bc, transparent: true, opacity: 0.49, depthWrite: false }),
    veil: new MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false }),
    lit: new MeshBasicMaterial()
  };
  const face = Array.from({ length: 17 }, (_, i) => new Vector2(i / 16, 0.044 + 0.139 * (i / 16) ** 2));
  const shapes: Record<Form, BufferGeometry> = {
    mirror: new SphereGeometry(1, 72, 24, 0, Math.PI * 2, 0, Math.asin(167 / 240)),
    concave: new LatheGeometry(
      [
        ...face,
        ...face
          .slice()
          .reverse()
          .map((v) => new Vector2(v.x, -v.y))
      ],
      48
    ),
    box: new BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 2, 0.08),
    ball: new SphereGeometry(1, 26, 16),
    drum: new CylinderGeometry(1, 1, 1, 32),
    prism: new CylinderGeometry(1, 1, 1, 3),
    ring: new TorusGeometry(1, 0.025, 7, 64),
    rim: new TorusGeometry(1, 0.08, 9, 56),
    tip: new ConeGeometry(1, 1, 18)
  };
  const batches = new Map<string, InstancedMesh>();
  const transform = new Object3D(),
    up = new Vector3(0, 1, 0),
    direction = new Vector3(),
    tint = new Color();
  const emit: Emit = (form, p, scale, color, surface, rotation, along) => {
    const key = form + surface;
    let batch = batches.get(key);
    if (!batch || batch.count === batch.instanceMatrix.count) {
      const next = new InstancedMesh(shapes[form], materials[surface], batch ? batch.count * 2 : 32);
      next.frustumCulled = false;
      next.castShadow = next.receiveShadow = !next.material.transparent && surface !== "lit";
      next.renderOrder = surface === "glass" ? 3 : surface === "liquid" ? 2 : 0;
      next.count = batch?.count ?? 0;
      if (batch) {
        next.instanceMatrix.array.set(batch.instanceMatrix.array);
        for (let i = 0; i < batch.count; i++) {
          batch.getColorAt(i, tint);
          next.setColorAt(i, tint);
        }
        scene.remove(batch);
        batch.dispose();
      }
      batch = next;
      scene.add(batch);
      batches.set(key, batch);
    }
    transform.position.fromArray(p);
    if (along) transform.quaternion.setFromUnitVectors(up, direction.fromArray(along).normalize());
    else transform.rotation.set(rotation?.[0] ?? 0, rotation?.[1] ?? 0, rotation?.[2] ?? 0);
    transform.scale.fromArray(scale);
    transform.updateMatrix();
    batch.setMatrixAt(batch.count, transform.matrix);
    batch.setColorAt(batch.count++, tint.set(color));
  };
  return {
    emit,
    begin() {
      batches.forEach((batch) => {
        batch.count = 0;
      });
    },
    end() {
      batches.forEach((batch) => {
        batch.visible = batch.count > 0;
        if (!batch.visible) return;
        batch.instanceMatrix.needsUpdate = true;
        if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      });
    },
    dispose() {
      batches.forEach((batch) => batch.dispose());
      Object.values(shapes).forEach((geometry) => geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      map.dispose();
    }
  };
}

export function createViewer(canvas: HTMLCanvasElement, read: () => Display, onFailure: () => void): Viewer {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(),
    camera = new OrthographicCamera(-5, 5, 3, -3, 0.1, 80);
  const inventory = createInventory(scene);
  const key = new DirectionalLight(0xfff0d4, 2.15);
  key.position.set(-5, 10, 6);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.5, far: 23 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.024;
  key.shadow.bias = -0.0003;
  key.shadow.radius = 2;
  const rim = new DirectionalLight(0x80dfff, 2.3);
  rim.position.set(3, 5, -6);
  scene.add(new AmbientLight(0xd5eaff, 0.36), new HemisphereLight(0xe7f9ff, 0x7293c2, 1.3), key, rim);
  const floor = new Mesh(
    new PlaneGeometry(34, 24),
    new MeshPhongMaterial({ color: 0x11263a, specular: 0x0d2034, shininess: 18 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const grid = new GridHelper(24, 48, 0x4a8ba7, 0x375972);
  grid.position.y = 0.004;
  grid.material.transparent = true;
  grid.material.opacity = 0.4;
  scene.add(floor, grid);
  let w = 0,
    h = 0,
    raf = 0,
    visible = true,
    stopped = false,
    elapsed = 0,
    previous = 0;
  let drawnWidth = 0, drawnHeight = 0;
  const point = new Vector3();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let target: CameraPose | undefined;
  let displayed: ReturnType<typeof viewAngles> | undefined;
  let transition: { start: number; from: ReturnType<typeof viewAngles>; duration: number } | undefined;
  let needsFrame = true;
  const schedule = () => {
    if (!stopped && !raf && visible && !document.hidden && w && h) raf = requestAnimationFrame(render);
  };
  const refresh = () => {
    needsFrame = true;
    schedule();
  };
  function render(now: number) {
    raf = 0;
    if (stopped || !visible || document.hidden || !w || !h) return;
    try {
      const { draw, motion, pose, anchors } = read();
      // New controls are always drawn on the next paint. Decorative flow can run
      // at a lower rate than the user's drag on high-refresh touchscreens.
      if (motion && !transition && !needsFrame && now - previous < 30) {
        schedule();
        return;
      }
      needsFrame = false;
      if (motion && previous) elapsed += clamp(now - previous, 0, 64) / 1000;
      previous = motion ? now : 0;
      inventory.begin();
      const stage = new Rig(inventory.emit);
      stage.time = elapsed;
      draw(stage);
      floor.visible = grid.visible = !stage.space;
      inventory.end();
      const requested = viewAngles(stage, pose);
      if (target !== pose) {
        transition = displayed
          ? pose.ease
            ? { from: displayed, start: now, duration: 310 }
            : undefined
          : { from: { ...requested, yaw: requested.yaw + 9, pitch: requested.pitch + 3 }, start: now, duration: 840 };
        target = pose;
      }
      if (transition && (reduced.matches || now - transition.start >= transition.duration)) transition = undefined;
      displayed = transition
        ? betweenViews(transition.from, requested, (now - transition.start) / transition.duration)
        : requested;
      const yaw = rad(displayed.yaw),
        pitch = rad(displayed.pitch);
      const aspect = w / h;
      const span = Math.max(stage.width / aspect, stage.height) / displayed.zoom;
      camera.left = -(camera.right = (span * aspect) / 2);
      camera.bottom = -(camera.top = span / 2);
      const y = stage.centreY * Math.cos(pitch);
      camera.position.set(16 * Math.sin(yaw) * Math.cos(pitch), y + 16 * Math.sin(pitch), 16 * Math.cos(yaw) * Math.cos(pitch));
      camera.lookAt(0, y, 0);
      camera.updateProjectionMatrix();
      // Resizing a WebGL canvas clears it immediately. Defer that operation
      // until we can paint the replacement, even if the canvas was off screen.
      if (drawnWidth !== w || drawnHeight !== h) {
        renderer.setSize(w, h, false);
        drawnWidth = w;
        drawnHeight = h;
      }
      renderer.render(scene, camera);
      const occupied: ScreenPoint[] = [];
      anchors.forEach((node, i) => {
        if (!node) return;
        const p = stage.anchors[i];
        if (!p) {
          node.hidden = true;
          return;
        }
        point.fromArray(p).project(camera);
        const x = ((point.x + 1) * w) / 2,
          y = ((1 - point.y) * h) / 2;
        const spot = placeMarker(x, y, w, h, occupied);
        if (node.hidden !== !spot) node.hidden = !spot;
        if (!spot) return;
        occupied.push(spot);
        const transform = `translate3d(${spot.x.toFixed(1)}px,${spot.y.toFixed(1)}px,0) translate(-50%,-50%)`;
        if (node.style.transform !== transform) node.style.transform = transform;
        const side = spot.y < 76 ? "below" : "above";
        if (node.dataset.side !== side) node.dataset.side = side;
        const offset = (clamp(spot.x, 84, w - 84) - spot.x).toFixed(1) + "px";
        if (node.style.getPropertyValue("--jb-offset") !== offset) node.style.setProperty("--jb-offset", offset);
        const distance = Math.hypot(x - spot.x, y - spot.y);
        if (distance > 12) {
          node.style.setProperty("--jb-lead", distance.toFixed(1) + "px");
          node.style.setProperty("--jb-theta", Math.atan2(y - spot.y, x - spot.x).toFixed(3) + "rad");
        } else if (node.style.getPropertyValue("--jb-lead")) node.style.removeProperty("--jb-lead");
      });
      if (motion || transition) schedule();
    } catch {
      stopped = true;
      onFailure();
    }
  }
  const size = new ResizeObserver(([entry]) => {
    w = Math.round(entry.contentRect.width);
    h = Math.round(entry.contentRect.height);
    refresh();
  });
  size.observe(canvas);
  const visibility = new IntersectionObserver((entries) => {
    // A fast hide and show may be delivered as a single batch.
    visible = entries[entries.length - 1].isIntersecting;
    previous = 0;
    if (visible) refresh();
  });
  visibility.observe(canvas);
  const lost = (event: Event) => {
    event.preventDefault();
    stopped = true;
    onFailure();
  };
  canvas.addEventListener("webglcontextlost", lost);
  document.addEventListener("visibilitychange", refresh);
  return {
    refresh,
    dispose() {
      stopped = true;
      cancelAnimationFrame(raf);
      visibility.disconnect();
      size.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", refresh);
      floor.geometry.dispose();
      floor.material.dispose();
      grid.dispose();
      inventory.dispose();
      key.shadow.dispose();
      renderer.dispose();
      if (!canvas.isConnected) renderer.forceContextLoss();
    }
  };
}
