"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import { COMPONENTS } from "@/lib/services";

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

/** Dice a qué zona del diagnóstico pertenece cada pieza del modelo, según su nombre. */
function zoneOf(path: string[], materialName: string): string | null {
  const names = path.join("/");
  if (/Wheel/.test(names)) return /Brake/.test(names) ? "frenos" : "llantas";
  if (/Headlights|Taillights|Turnsignals/.test(names)) return "iluminacion";
  if (/Window|Windshield(?!Gasket|Wipers)|Rearwindow/.test(names)) return "vidrios";
  if (/BodyHood|^.*\/Engine$|^Engine$/.test(names)) return "capo";
  if (/^Paint/.test(materialName)) return "carroceria";
  return null;
}

type Part = { mat: THREE.MeshStandardMaterial; zone: string; base: THREE.Color; baseIntensity: number };

/** Pinta de naranja (brillo) las piezas de las zonas elegidas o con servicios. */
function highlight(parts: Part[], selected: string | null, marked: string[]) {
  const on = (key: string) => selected === key || marked.includes(key);
  for (const p of parts) {
    const lit = p.zone === "capo" ? on("motor") || on("bateria") : on(p.zone);
    if (lit) {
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
}: {
  selected: string | null;
  marked: string[];
}) {
  const { scene } = useGLTF(MODEL_URL);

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
    });
    return { model, parts };
  }, [scene]);

  // Encender en naranja las zonas elegidas o con servicios.
  useEffect(() => highlight(parts, selected, marked), [parts, selected, marked]);

  // El modelo mira hacia +z; lo giramos para que el frente quede hacia +x como los puntos.
  return <primitive object={model} rotation={[0, Math.PI / 2, 0]} position={[-0.24, 0, 0]} />;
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

/** Calcula en cada cuadro dónde cae cada punto del carro en la pantalla y mueve su botón. */
function Projector({
  refs,
}: {
  refs: React.RefObject<(HTMLButtonElement | null)[]>;
}) {
  const v = useMemo(() => new THREE.Vector3(), []);
  const toCam = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    COMPONENTS.forEach((c, i) => {
      const el = refs.current?.[i];
      if (!el) return;
      v.set(...c.position);
      // Ocultar puntos del lado contrario del carro (z negativo visto desde z positivo)
      toCam.copy(camera.position).sub(v);
      const hidden = c.position[2] < -0.2 && toCam.y < 1.5;
      v.project(camera);
      const x = ((v.x + 1) / 2) * size.width;
      const y = ((1 - v.y) / 2) * size.height;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      el.style.opacity = hidden || v.z > 1 ? "0" : "1";
      el.style.pointerEvents = hidden || v.z > 1 ? "none" : "auto";
    });
  });
  return null;
}

function Hotspots({
  refs,
  selected,
  marked,
  onSelect,
}: {
  refs: React.RefObject<(HTMLButtonElement | null)[]>;
  selected: string | null;
  marked: string[];
  onSelect?: (key: string) => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {COMPONENTS.map((c, i) => {
        const active = selected === c.key;
        const has = marked.includes(c.key);
        const lit = active || has;
        return (
          <button
            key={c.key}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            onClick={() => onSelect?.(c.key)}
            disabled={!onSelect}
            aria-label={`${c.title}${has ? " (con servicios)" : ""}`}
            aria-pressed={onSelect ? active : undefined}
            style={{ opacity: 0 }}
            className="group absolute top-0 left-0 flex size-11 items-center justify-center rounded-full transition-opacity duration-300 disabled:cursor-default"
          >
            <span
              className={`absolute inset-1.5 rounded-full opacity-60 ${active ? "" : "animate-ping"} ${
                lit ? "bg-orange-500" : "bg-sky-400"
              }`}
            />
            <span
              className={`relative size-4 rounded-full ring-2 ring-white/80 transition-transform duration-200 group-hover:scale-125 ${
                lit
                  ? "bg-orange-500 shadow-[0_0_16px_#f26b1d]"
                  : "bg-sky-400 shadow-[0_0_16px_#38bdf8]"
              } ${active ? "scale-150" : ""}`}
            />
            <span className="pointer-events-none absolute top-full mt-0.5 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
              {c.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function Scene({
  selected,
  marked,
  onSelect,
  interactive = true,
}: SceneProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [6.6, 2.7, 6.2], fov: 34 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={["#0a0f1a"]} />
        <fog attach="fog" args={["#0a0f1a", 9, 18]} />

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
        </Environment>

        <Suspense fallback={null}>
          <Car selected={selected} marked={marked} />
        </Suspense>
        <Projector refs={refs} />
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
          cellColor="#1e3a5f"
          sectionSize={2.5}
          sectionThickness={1}
          sectionColor="#2563eb"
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
          minAzimuthAngle={0.1}
          maxAzimuthAngle={1.5}
          enableDamping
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
      <Hotspots
        refs={refs}
        selected={interactive ? selected : null}
        marked={marked}
        onSelect={interactive ? onSelect : undefined}
      />
    </div>
  );
}
