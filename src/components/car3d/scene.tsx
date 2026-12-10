"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import { COMPONENTS } from "@/lib/services";
import { useTheme } from "@/lib/theme";

export type SceneProps = {
  selected: string | null;
  /** Zonas que ya tienen servicios en la orden (se ven en naranja). */
  marked: string[];
  onSelect?: (key: string) => void;
  interactive?: boolean;
};

const ORANGE = new THREE.Color("#f26b1d");
const PAINT = "#1d3f78"; // azul como el del video
const MODEL_URL = "/models/car.glb";

// ---------- Carro realista (modelo 3D "Car Concept", licencia CC BY 4.0) ----------

/** Dice a qué zona del diagnóstico pertenece cada pieza del modelo, según su nombre y material. */
function zoneOf(path: string[], materialName: string): string | null {
  // El primer nombre es la raíz del modelo (contiene todo); no sirve para decidir.
  const names = (path.length > 1 ? path.slice(1) : path).join("/");
  if (/Wheel/.test(names)) return /^Tire/.test(materialName) ? "llantas" : "frenos";
  if (/Headlights|Taillights|Turnsignals/.test(names)) return "iluminacion";
  if (materialName === "Glass") return "vidrios";
  if (/BodyHood|Engine/.test(names)) return "capo";
  if (/^Interior/.test(names.split("/").pop() ?? "")) return null;
  if (/^Paint|^Mirror$/.test(materialName) || /^Body(Door|Pillars|Roof|Panels|Rear)/.test(names)) return "carroceria";
  return null;
}

/** La zona "capo" abre los servicios del motor (y desde ahí, batería). */
const zoneToComponent = (zone: string) => (zone === "capo" ? "motor" : zone);

type Part = { mat: THREE.MeshStandardMaterial; zone: string; base: THREE.Color; baseIntensity: number };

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

function Car({
  selected,
  marked,
  onSelect,
}: {
  selected: string | null;
  marked: string[];
  onSelect?: (key: string) => void;
}) {
  const { scene } = useGLTF(MODEL_URL);
  const [hovered, setHovered] = useState<string | null>(null);

  // Copia del modelo con materiales propios, para poder pintarlo y resaltar zonas.
  const { model, parts } = useMemo(() => {
    const model = scene.clone(true);
    const parts: Part[] = [];
    const cache = new Map<string, THREE.MeshStandardMaterial>();
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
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
          parts.push({ mat, zone, base: mat.emissive.clone(), baseIntensity: mat.emissiveIntensity });
        }
        return mat;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
      // Zona de cada material de la pieza, para saber qué se tocó.
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mesh.userData.zones = mats.map((m) => zoneOf(path, m.name));
    });
    return { model, parts };
  }, [scene]);

  // Encender en naranja las zonas elegidas o con servicios.
  useEffect(() => highlight(parts, selected, marked, hovered), [parts, selected, marked, hovered]);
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
}: SceneProps) {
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
  const light = useTheme() === "light";
  const sky = light ? "#e9eef5" : "#0a0f1a";

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [6.6, 2.7, 6.2], fov: 34 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={[sky]} />
        <fog attach="fog" args={[sky, 9, 18]} />

        <ambientLight intensity={0.35} />
        <directionalLight
          position={[4, 7, 5]}
          intensity={1.6}
          castShadow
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
        <Environment resolution={256}>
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
          <Car selected={selected} marked={marked} onSelect={interactive ? onSelect : undefined} />
        </Suspense>
        <CameraRig />

        <ContactShadows
          position={[0, 0.001, 0]}
          opacity={0.7}
          scale={8}
          blur={2.4}
          far={2}
        />
        <Grid
          position={[0, 0, 0]}
          args={[30, 30]}
          cellSize={0.5}
          cellThickness={0.6}
          cellColor={light ? "#c3cfdd" : "#1e3a5f"}
          sectionSize={2.5}
          sectionThickness={1}
          sectionColor={light ? "#7c93b3" : "#2563eb"}
          fadeDistance={16}
          fadeStrength={1.5}
          infiniteGrid
        />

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
        className="absolute top-2 right-3 text-[10px] text-slate-500 hover:text-slate-300"
      >
        <span className="hidden sm:inline">Modelo 3D: </span>Car Concept · E. Chadwick / DGG · CC BY 4.0
      </a>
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
