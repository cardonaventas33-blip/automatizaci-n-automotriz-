"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
  useTexture,
} from "@react-three/drei";
import { COMPONENTS } from "@/lib/services";
import { useTheme } from "@/lib/theme";

export type SceneProps = {
  selected: string | null;
  /** Zonas que ya tienen servicios en la orden (se ven en naranja). */
  marked: string[];
  onSelect?: (key: string) => void;
  interactive?: boolean;
  /** Avisa si el celular "suelta" el 3D (por falta de memoria). */
  onFail?: (reason: string) => void;
};

/** Celulares y tablets: versión liviana del 3D (sin sombras reales ni luces por bombillo). */
function isLiteDevice() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
}

const ORANGE = new THREE.Color("#f26b1d");
const PAINT = "#1d3f78"; // azul como el del video
const MODEL_URL = "/models/car.glb";
const WORKSHOP_URL = "/images/taller-360.jpg";

// ---------- Taller de fondo con piso ----------

/** Altura (en metros) de la cámara que tomó la foto 360°, y tamaño de la "burbuja" del taller. */
const PHOTO_HEIGHT = 1.7;
const DOME_RADIUS = 30;

/**
 * Pone la foto 360° del taller en una esfera gigante alrededor del carro y aplana su parte de abajo:
 * así el piso de la foto queda plano y a la altura de las llantas, y el carro se ve apoyado.
 */
function WorkshopDome({ brightness }: { brightness: number }) {
  const texture = useTexture(WORKSHOP_URL);
  const geometry = useMemo(() => {
    const g = new THREE.SphereGeometry(DOME_RADIUS, 96, 64);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < -PHOTO_HEIGHT) pos.setY(i, -PHOTO_HEIGHT);
    }
    g.computeBoundingSphere();
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const tint = useMemo(() => new THREE.Color().setScalar(brightness), [brightness]);
  return (
    <mesh geometry={geometry} position={[0, PHOTO_HEIGHT, 0]} scale={[-1, 1, 1]}>
      <meshBasicMaterial
        map={texture}
        map-colorSpace={THREE.SRGBColorSpace}
        color={tint}
        side={THREE.BackSide}
        toneMapped={false}
        depthWrite={false}
      />
    </mesh>
  );
}

// ---------- Carro realista (modelo 3D "Car Concept", licencia CC BY 4.0) ----------

/** Dice a qué zona del diagnóstico pertenece cada pieza del modelo, según su nombre y material. */
function zoneOf(path: string[], materialName: string): string | null {
  // El primer nombre es la raíz del modelo (contiene todo); no sirve para decidir.
  const names = (path.length > 1 ? path.slice(1) : path).join("/");
  if (/Wheel/.test(names)) {
    if (/^Tire/.test(materialName)) return "llantas";
    if (/^Rim/.test(materialName)) return "rines";
    return "frenos";
  }
  if (/Headlights|Taillights|Turnsignals/.test(names)) return "iluminacion";
  if (materialName === "Glass") return "vidrios";
  if (/BodyHood|Engine/.test(names)) return "capo";
  if (/^Interior/.test(names.split("/").pop() ?? "")) return null;
  if (/^Paint|^Mirror$/.test(materialName) || /^Body(Door|Pillars|Roof|Panels|Rear)/.test(names)) return "carroceria";
  return null;
}

/** La zona "capo" abre los servicios del motor (y desde ahí, batería). */
const zoneToComponent = (zone: string) => (zone === "capo" ? "motor" : zone);

type Part = {
  mat: THREE.MeshStandardMaterial;
  zone: string;
  base: THREE.Color;
  baseIntensity: number;
  lamp: Lamp | null;
};

/** Luces del carro que se pueden encender. */
export type Lamp = "faros" | "stop" | "direccionales";
const lampOf = (materialName: string): Lamp | null =>
  materialName === "Headlight" ? "faros" : materialName === "Brakelight" ? "stop" : materialName === "Signallight" ? "direccionales" : null;
const LAMP_LOOK: Record<Lamp, { color: string; glow: number; light: number }> = {
  faros: { color: "#fff6e6", glow: 6, light: 14 },
  stop: { color: "#ff1a0d", glow: 7, light: 10 },
  direccionales: { color: "#ff8800", glow: 7, light: 10 },
};
type LampLight = { light: THREE.PointLight | null; lamp: Lamp; glows: THREE.Sprite[] };
/** Efectos extra que se prenden con una luz (haz de las farolas y luz en el piso). */
type LampFx = { lamp: Lamp; mat: THREE.MeshBasicMaterial; max: number };

/** Degradado de blanco a transparente: en línea (para el haz) o redondo (para el piso). */
function gradientTexture(kind: "beam" | "pool") {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad =
    kind === "beam" ? g.createLinearGradient(0, 0, 0, 128) : g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(kind === "beam" ? 0.35 : 0.4, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

const fxMaterial = (map: THREE.Texture, color: string) =>
  new THREE.MeshBasicMaterial({
    map,
    color,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

/**
 * Haz de luz de cada farola y una mancha iluminada en el piso, delante del carro.
 * Se calcula con la posición real de las farolas en el modelo.
 */
function buildHeadlightFx(model: THREE.Object3D, heads: THREE.Sprite[]): { objects: THREE.Object3D[]; fx: LampFx[] } {
  if (heads.length === 0) return { objects: [], fx: [] };
  model.updateMatrixWorld(true);
  const points = heads.map((h) => h.getWorldPosition(new THREE.Vector3()));
  const mid = points.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(points.length);
  // Hacia dónde mira el carro: del centro hacia las farolas, sobre el piso.
  const forward = new THREE.Vector3(mid.x, 0, mid.z).normalize();
  const color = LAMP_LOOK.faros.color;
  const objects: THREE.Object3D[] = [];
  const fx: LampFx[] = [];

  // Haces (conos suaves que salen de cada farola).
  const beamMap = gradientTexture("beam");
  const LENGTH = 2.6;
  const beamDir = forward.clone().add(new THREE.Vector3(0, -0.2, 0)).normalize();
  for (const p of points) {
    const geo = new THREE.ConeGeometry(0.75, LENGTH, 32, 1, true);
    geo.translate(0, -LENGTH / 2, 0); // la punta queda en la farola
    const mat = fxMaterial(beamMap, color);
    const beam = new THREE.Mesh(geo, mat);
    beam.position.copy(p);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), beamDir);
    beam.raycast = () => {};
    objects.push(beam);
    fx.push({ lamp: "faros", mat, max: 0.28 });
  }

  // Luz en el piso delante del carro.
  const poolMat = fxMaterial(gradientTexture("pool"), color);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.4), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.rotation.z = Math.atan2(forward.x, forward.z) + Math.PI;
  pool.position.copy(mid).addScaledVector(forward, 1.7).setY(0.02);
  pool.raycast = () => {};
  objects.push(pool);
  fx.push({ lamp: "faros", mat: poolMat, max: 0.9 });

  return { objects, fx };
}

/** Textura de un círculo difuminado, para el "brillo" alrededor de cada bombillo. */
let glowTexture: THREE.Texture | null = null;
function getGlowTexture() {
  if (glowTexture) return glowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.7)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  glowTexture = new THREE.CanvasTexture(c);
  return glowTexture;
}

/** Centro y tamaño de cada lado (izquierdo y derecho) de una pieza de luces. */
function lampSides(geometry: THREE.BufferGeometry) {
  const pos = geometry.attributes.position;
  const boxes = [new THREE.Box3(), new THREE.Box3()];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    boxes[v.x < 0 ? 0 : 1].expandByPoint(v);
  }
  return boxes
    .filter((b) => !b.isEmpty())
    .map((b) => {
      const size = b.getSize(new THREE.Vector3());
      return { center: b.getCenter(new THREE.Vector3()), size: Math.max(size.x, size.y, size.z) };
    });
}

/** Enciende las luces elegidas (las direccionales titilan). Se llama en cada cuadro. */
function stepLamps(parts: Part[], lights: LampLight[], fx: LampFx[], lamps: Record<Lamp, boolean>, time: number) {
  const blinkOn = Math.sin(time * Math.PI * 3) > 0; // ~1,5 veces por segundo
  const isOn = (l: Lamp) => lamps[l] && (l !== "direccionales" || blinkOn);
  for (const p of parts) {
    if (!p.lamp || !lamps[p.lamp]) continue;
    if (isOn(p.lamp)) {
      p.mat.emissive.set(LAMP_LOOK[p.lamp].color);
      p.mat.emissiveIntensity = LAMP_LOOK[p.lamp].glow;
    } else {
      p.mat.emissive.copy(p.base);
      p.mat.emissiveIntensity = p.baseIntensity;
    }
  }
  for (const l of lights) {
    const on = isOn(l.lamp);
    if (l.light) l.light.intensity = on ? LAMP_LOOK[l.lamp].light : 0;
    for (const g of l.glows) g.material.opacity = on ? 0.9 : 0;
  }
  for (const f of fx) f.mat.opacity = isOn(f.lamp) ? f.max : 0;
}

/** Partes que se abren. Cada una gira sobre su bisagra (eje local del modelo) hasta el ángulo indicado. */
export type Openable = "puertas" | "capo" | "atras";
const HINGES: { node: string; group: Openable; axis: [number, number, number]; angle: number }[] = [
  { node: "BodyDoorLColor1", group: "puertas", axis: [0, 0, 1], angle: -1.05 },
  { node: "BodyDoorRColor1", group: "puertas", axis: [0, 0, 1], angle: 1.05 },
  { node: "BodyHood", group: "capo", axis: [1, 0, 0], angle: 0.85 },
  { node: "BodyRearPanelsColor1", group: "atras", axis: [1, 0, 0], angle: -0.85 },
];

/** Pinta de naranja (brillo) las piezas de las zonas elegidas o con servicios. */
function highlight(parts: Part[], selected: string | null, marked: string[], hovered: string | null) {
  const on = (key: string) => selected === key || marked.includes(key);
  for (const p of parts) {
    const lit = p.zone === "capo" ? on("motor") || on("bateria") : on(p.zone);
    if (!lit && hovered === p.zone) {
      p.mat.emissive.copy(ORANGE);
      p.mat.emissiveIntensity = 0.1;
    } else if (lit) {
      p.mat.emissive.copy(ORANGE);
      p.mat.emissiveIntensity =
        p.zone === "carroceria" ? 0.16 : p.zone === "capo" ? 0.3 : p.zone === "vidrios" ? 0.45 : 0.5;
    } else {
      p.mat.emissive.copy(p.base);
      p.mat.emissiveIntensity = p.baseIntensity;
    }
  }
}

type Hinge = {
  node: THREE.Object3D;
  group: Openable;
  closed: THREE.Quaternion;
  axis: THREE.Vector3;
  angle: number;
  t: number;
};
const tmpQ = new THREE.Quaternion();

/** Avanza un poco la apertura/cierre de cada parte (se llama en cada cuadro). */
function stepHinges(hinges: Hinge[], open: Record<Openable, boolean>, delta: number) {
  for (const h of hinges) {
    const target = open[h.group] ? 1 : 0;
    if (Math.abs(h.t - target) < 0.001) continue;
    h.t = THREE.MathUtils.damp(h.t, target, 7, delta);
    const ease = h.t * h.t * (3 - 2 * h.t);
    h.node.quaternion.copy(h.closed).multiply(tmpQ.setFromAxisAngle(h.axis, h.angle * ease));
  }
}

function Car({
  selected,
  marked,
  onSelect,
  open,
  lamps,
  onLamp,
  lite,
}: {
  lite: boolean;
  selected: string | null;
  marked: string[];
  onSelect?: (key: string) => void;
  open: Record<Openable, boolean>;
  lamps: Record<Lamp, boolean>;
  onLamp: (lamp: Lamp) => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const [hovered, setHovered] = useState<string | null>(null);

  // Copia del modelo con materiales propios, para poder pintarlo y resaltar zonas.
  const { model, parts, lights, fx } = useMemo(() => {
    const model = scene.clone(true);
    const parts: Part[] = [];
    const cache = new Map<string, THREE.MeshStandardMaterial>();
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = !lite;
      mesh.receiveShadow = !lite;
      const path: string[] = [];
      for (let o: THREE.Object3D | null = mesh; o; o = o.parent) if (o.name) path.unshift(o.name);
      const swap = (m: THREE.Material) => {
        const src = m as THREE.MeshStandardMaterial;
        const zone = zoneOf(path, src.name);
        if (!zone) {
          if (/^Paint 1/.test(src.name)) src.color.set(PAINT);
          return src;
        }
        // Un material propio por zona y material original.
        const id = `${zone}:${src.uuid}`;
        let mat = cache.get(id);
        if (!mat) {
          mat = src.clone();
          if (/^Paint 1/.test(src.name)) mat.color.set(PAINT);
          cache.set(id, mat);
          parts.push({ mat, zone, base: mat.emissive.clone(), baseIntensity: mat.emissiveIntensity, lamp: lampOf(src.name) });
        }
        return mat;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      // Zona de cada material de la pieza, para saber qué se tocó.
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.userData.zones = mats.map((m) => zoneOf(path, m.name));
      mesh.userData.lamps = mats.map((m) => lampOf(m.name));
    });
    // Una luz pequeña en cada grupo de bombillos, para que alumbre el piso y la carrocería al encenderlos.
    const lights: LampLight[] = [];
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const lamp = (mesh.userData.lamps as (Lamp | null)[]).find(Boolean);
      if (!lamp) return;
      mesh.geometry.computeBoundingBox();
      // En celular no ponemos luz real por bombillo (es pesado): el brillo y el color bastan.
      let light: THREE.PointLight | null = null;
      if (!lite) {
        light = new THREE.PointLight(LAMP_LOOK[lamp].color, 0, 4, 2);
        mesh.geometry.boundingBox!.getCenter(light.position);
        mesh.add(light);
      }
      // Un brillo redondo sobre cada lado (izquierdo y derecho), visible solo al encender.
      const glows = lampSides(mesh.geometry).map(({ center, size }) => {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: getGlowTexture(),
            color: LAMP_LOOK[lamp].color,
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            toneMapped: false,
          }),
        );
        sprite.position.copy(center);
        sprite.scale.setScalar(Math.min(Math.max(size * 1.1, 0.35), 0.8));
        sprite.raycast = () => {}; // el brillo no "atrapa" los toques
        mesh.add(sprite);
        return sprite;
      });
      lights.push({ light, lamp, glows });
    });
    const heads = lights.filter((l) => l.lamp === "faros").flatMap((l) => l.glows);
    const { objects, fx } = buildHeadlightFx(model, heads);
    for (const o of objects) model.add(o);
    return { model, parts, lights, fx };
  }, [scene, lite]);

  // Bisagras: guardamos la posición cerrada de cada parte para girarla desde ahí.
  const hinges = useMemo<Hinge[]>(
    () =>
      HINGES.flatMap((h) => {
        const node = model.getObjectByName(h.node);
        if (!node) return [];
        return [{ ...h, node, closed: node.quaternion.clone(), axis: new THREE.Vector3(...h.axis).normalize(), t: 0 }];
      }),
    [model],
  );

  // Abre/cierra suavemente (cerca de medio segundo).
  useFrame((state, delta) => {
    stepHinges(hinges, open, delta);
    stepLamps(parts, lights, fx, lamps, state.clock.elapsedTime);
  });

  // Encender en naranja las zonas elegidas o con servicios.
  useEffect(() => highlight(parts, selected, marked, hovered), [parts, selected, marked, hovered, lamps]);
  useEffect(() => {
    document.body.style.cursor = hovered && onSelect ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered, onSelect]);

  /** Zona de la pieza que está bajo el dedo o el mouse. */
  const zoneAt = (e: ThreeEvent<PointerEvent | MouseEvent>) => {
    const zones = (e.object.userData.zones as (string | null)[] | undefined) ?? [];
    return zones[e.face?.materialIndex ?? 0] ?? zones[0] ?? null;
  };

  // El modelo mira hacia +z; lo giramos para que el frente quede hacia +x.
  return (
    <primitive
      object={model}
      rotation={[0, Math.PI / 2, 0]}
      position={[-0.24, 0, 0]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (!onSelect || e.delta > 8) return; // si arrastró para girar, no cuenta como toque
        const zone = zoneAt(e);
        const lamps = (e.object.userData.lamps as (Lamp | null)[] | undefined) ?? [];
        const lamp = lamps[e.face?.materialIndex ?? 0] ?? lamps.find(Boolean);
        if (lamp) onLamp(lamp); // al tocar un bombillo, se enciende
        if (zone) onSelect(zoneToComponent(zone));
      }}
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (e.pointerType !== "mouse") return;
        setHovered(zoneAt(e));
      }}
      onPointerOut={() => setHovered(null)}
    />
  );
}

useGLTF.preload(MODEL_URL);

/** Acerca o aleja la cámara según el ancho del recuadro (celular vertical vs. pantalla ancha). */
function CameraRig() {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(size.height, 1);
  useEffect(() => {
    const dist = aspect < 0.9 ? 10 : aspect < 1.3 ? 8.2 : 6.9;
    const dir = new THREE.Vector3(6.6, 2.7, 6.2).normalize();
    camera.position.copy(dir.multiplyScalar(dist)).add(new THREE.Vector3(0, 0.5, 0));
    camera.updateProjectionMatrix();
  }, [camera, aspect]);
  return null;
}

export default function Scene({
  selected,
  marked,
  onSelect,
  interactive = true,
  onFail,
}: SceneProps) {
  const [lite] = useState(isLiteDevice);
  // Giro 360° automático: se detiene al tocar/arrastrar o al elegir una zona, y vuelve tras unos segundos quieto.
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const stopSpin = () => {
    if (timer.current) clearTimeout(timer.current);
    setPaused(true);
  };
  const resumeSpinLater = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPaused(false), 5000);
  };
  const spinning = !paused && !selected && !reducedMotion;
  const [open, setOpen] = useState<Record<Openable, boolean>>({ puertas: false, capo: false, atras: false });
  const toggleOpen = (k: Openable) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const [lamps, setLamps] = useState<Record<Lamp, boolean>>({ faros: false, stop: false, direccionales: false });
  const toggleLamp = (k: Lamp) => setLamps((l) => ({ ...l, [k]: !l[k] }));
  const light = useTheme() === "light";
  const sky = light ? "#e9eef5" : "#0a0f1a";

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows={!lite}
        dpr={lite ? 1 : [1, 1.5]}
        camera={{ position: [6.6, 2.7, 6.2], fov: 34 }}
        gl={{ antialias: !lite, toneMapping: THREE.ACESFilmicToneMapping, powerPreference: "default" }}
        onCreated={({ gl }) => {
          // Si el celular se queda sin memoria, suelta el 3D: mostramos el plan B en vez de una pantalla negra.
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onFail?.("El celular se quedó sin memoria para el 3D");
          });
        }}
      >
        {/* Color de respaldo mientras carga la foto del taller */}
        <color attach="background" args={[sky]} />
        {/* Fondo: foto 360° de un taller real (Poly Haven, CC0), con su piso a la altura de las llantas. */}
        <Suspense fallback={null}>
          <WorkshopDome brightness={light ? 1 : 0.78} />
        </Suspense>

        <ambientLight intensity={0.35} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.6}
          castShadow={!lite}
          shadow-mapSize={[1024, 1024]}
        />
        <directionalLight
          position={[-5, 3, -4]}
          intensity={0.6}
          color="#60a5fa"
        />
        {/* Luz del otro lado, para que el carro se vea bien en todo el giro de 360° */}
        <directionalLight position={[-3, 6, -7]} intensity={1.3} />

        {/* Reflejos de estudio hechos en código (no se descarga nada) */}
        <Environment resolution={lite ? 64 : 256} frames={1}>
          <Lightformer
            intensity={2}
            position={[0, 5, 0]}
            rotation-x={Math.PI / 2}
            scale={[10, 3, 1]}
          />
          <Lightformer
            intensity={1.2}
            position={[6, 2, 0]}
            rotation-y={-Math.PI / 2}
            scale={[8, 2, 1]}
          />
          <Lightformer
            intensity={1.2}
            position={[-6, 2, 0]}
            rotation-y={Math.PI / 2}
            scale={[8, 2, 1]}
          />
          <Lightformer
            intensity={0.8}
            color="#3b82f6"
            position={[0, 1, 6]}
            scale={[8, 1, 1]}
          />
          <Lightformer intensity={1} position={[0, 1.5, -6]} rotation-y={Math.PI} scale={[8, 1.5, 1]} />
        </Environment>

        <Suspense fallback={null}>
          <Car lite={lite} selected={selected} marked={marked} onSelect={interactive ? onSelect : undefined} open={open} lamps={lamps} onLamp={toggleLamp} />
          {/* Sombra suave bajo el carro (en celular se dibuja una sola vez, cuando ya cargó el carro) */}
          <ContactShadows position={[0, 0.001, 0]} opacity={0.85} scale={8} blur={2.4} far={2} frames={lite ? 1 : Infinity} resolution={lite ? 256 : 512} />
        </Suspense>
        <CameraRig />

        <OrbitControls
          makeDefault
          enablePan={false}
          target={[0, 0.5, 0]}
          minDistance={5}
          maxDistance={13}
          minPolarAngle={0.75}
          maxPolarAngle={1.45}
          enableDamping
          autoRotate={spinning}
          autoRotateSpeed={1.4}
          onStart={stopSpin}
          onEnd={resumeSpinLater}
        />
      </Canvas>
      <a
        href="https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute top-2 right-2 rounded-md bg-black/45 px-2 py-1 text-[10px] text-white/80 backdrop-blur-sm hover:text-white"
      >
        <span className="hidden sm:inline">Modelo 3D: </span>Car Concept · E. Chadwick / DGG · CC BY 4.0
        <span className="hidden sm:inline"> · Taller: Poly Haven</span>
      </a>
      {/* Encender luces */}
      <div className="absolute inset-x-0 bottom-14 flex justify-center gap-1.5 px-2" role="group" aria-label="Encender luces del carro">
        {(
          [
            ["faros", "Farolas", "bg-amber-100 text-slate-900"],
            ["stop", "Stop", "bg-red-600 text-white"],
            ["direccionales", "Direccionales", "bg-orange-500 text-white"],
          ] as const
        ).map(([k, label, onCls]) => (
          <button
            key={k}
            type="button"
            onClick={() => toggleLamp(k)}
            aria-pressed={lamps[k]}
            className={`flex min-h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold backdrop-blur-sm transition active:scale-95 ${
              lamps[k] ? onCls : "bg-black/55 text-white hover:bg-black/70"
            }`}
          >
            <span aria-hidden>💡</span>
            {label}
          </button>
        ))}
      </div>
      {/* Abrir y cerrar partes del carro */}
      <div className="absolute top-2 left-2 flex flex-col gap-1.5" role="group" aria-label="Abrir partes del carro">
        {(
          [
            ["puertas", "Puertas"],
            ["capo", "Capó"],
            ["atras", "Atrás"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => toggleOpen(k)}
            aria-pressed={open[k]}
            className={`flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold backdrop-blur-sm transition active:scale-95 ${
              open[k] ? "bg-accent text-white" : "bg-black/55 text-white hover:bg-black/70"
            }`}
          >
            <span aria-hidden>{open[k] ? "▾" : "▸"}</span>
            {open[k] ? `Cerrar ${label.toLowerCase()}` : `Abrir ${label.toLowerCase()}`}
          </button>
        ))}
      </div>
      {/* Para teclado y lectores de pantalla: las zonas como botones (se ven solo al usar Tab). */}
      {interactive && onSelect && (
        <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:bottom-14 focus-within:left-3 focus-within:flex focus-within:flex-wrap focus-within:gap-2">
          {COMPONENTS.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => onSelect(c.key)}
              aria-pressed={selected === c.key}
              className="rounded-lg bg-panel px-3 py-2 text-xs text-ink ring-1 ring-line"
            >
              {c.title}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
