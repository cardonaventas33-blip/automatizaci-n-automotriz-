"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Grid,
  Lightformer,
  OrbitControls,
} from "@react-three/drei";
import { COMPONENTS } from "@/lib/services";

export type SceneProps = {
  selected: string | null;
  /** Zonas que ya tienen servicios en la orden (se ven en naranja). */
  marked: string[];
  onSelect?: (key: string) => void;
  interactive?: boolean;
};

const ORANGE = "#f26b1d";
const BODY = "#24477c";

// ---------- Geometrías del carro (se crean una vez) ----------

function useBodyGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-2.25, 0.3);
    s.lineTo(-1.83, 0.3);
    s.absarc(-1.36, 0.34, 0.47, Math.PI, 0, true); // arco rueda trasera
    s.lineTo(0.91, 0.3);
    s.absarc(1.38, 0.34, 0.47, Math.PI, 0, true); // arco rueda delantera
    s.lineTo(2.2, 0.3);
    s.quadraticCurveTo(2.36, 0.32, 2.34, 0.5);
    s.lineTo(2.3, 0.72);
    s.quadraticCurveTo(2.26, 0.84, 2.0, 0.88);
    s.lineTo(0.98, 0.99);
    s.lineTo(-1.62, 1.02);
    s.quadraticCurveTo(-2.15, 1.0, -2.26, 0.92);
    s.lineTo(-2.31, 0.66);
    s.quadraticCurveTo(-2.33, 0.36, -2.25, 0.3);

    const depth = 1.5;
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.06,
      bevelSegments: 8,
      curveSegments: 24,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }, []);
}

function useCabinGeometry() {
  return useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.98, 0.98);
    s.quadraticCurveTo(0.45, 1.3, 0.1, 1.42);
    s.lineTo(-0.82, 1.43);
    s.quadraticCurveTo(-1.3, 1.3, -1.62, 1.0);
    s.lineTo(0.98, 0.98);
    const depth = 1.34;
    const g = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 20,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }, []);
}

// ---------- Piezas ----------

function Wheel({
  position,
  glow,
}: {
  position: [number, number, number];
  glow: boolean;
}) {
  const side = Math.sign(position[2]);
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.26, 40]} />
        <meshStandardMaterial
          color="#111318"
          roughness={0.85}
          emissive={glow ? ORANGE : "#000000"}
          emissiveIntensity={glow ? 0.9 : 0}
        />
      </mesh>
      <mesh position={[0, side * 0.135, 0]}>
        <cylinderGeometry args={[0.23, 0.23, 0.02, 32]} />
        <meshStandardMaterial
          color="#b9c2cf"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[0, side * 0.15, 0]}
          rotation={[0, (i * Math.PI * 2) / 5, 0]}
        >
          <boxGeometry args={[0.04, 0.02, 0.42]} />
          <meshStandardMaterial
            color="#8d97a5"
            metalness={0.9}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function Car({
  selected,
  marked,
}: {
  selected: string | null;
  marked: string[];
}) {
  const body = useBodyGeometry();
  const cabin = useCabinGeometry();
  const on = (key: string) => selected === key || marked.includes(key);

  return (
    <group>
      {/* Carrocería */}
      <mesh geometry={body} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={BODY}
          metalness={0.55}
          roughness={0.32}
          clearcoat={1}
          clearcoatRoughness={0.08}
          emissive={on("carroceria") ? ORANGE : "#000000"}
          emissiveIntensity={on("carroceria") ? 0.25 : 0}
        />
      </mesh>

      {/* Cabina de vidrio */}
      <mesh geometry={cabin} castShadow>
        <meshPhysicalMaterial
          color="#0b1220"
          metalness={0.2}
          roughness={0.05}
          transmission={0}
          clearcoat={1}
          emissive={on("vidrios") ? ORANGE : "#000000"}
          emissiveIntensity={on("vidrios") ? 0.45 : 0}
        />
      </mesh>
      {/* Techo */}
      <mesh position={[-0.36, 1.47, 0]} castShadow>
        <boxGeometry args={[0.95, 0.04, 1.36]} />
        <meshPhysicalMaterial
          color={BODY}
          metalness={0.55}
          roughness={0.3}
          clearcoat={1}
        />
      </mesh>

      {/* Capó (resalta motor / batería) */}
      {(on("motor") || on("bateria")) && (
        <mesh position={[1.5, 1.01, 0]} rotation={[0, 0, -0.107]}>
          <boxGeometry args={[1.0, 0.01, 1.55]} />
          <meshBasicMaterial color={ORANGE} transparent opacity={0.5} toneMapped={false} />
        </mesh>
      )}

      {/* Farolas y stops */}
      {[0.6, -0.6].map((z) => (
        <group key={z}>
          <mesh position={[2.3, 0.76, z]}>
            <boxGeometry args={[0.12, 0.1, 0.42]} />
            <meshStandardMaterial
              color="#dbeafe"
              emissive={on("iluminacion") ? ORANGE : "#9cc9ff"}
              emissiveIntensity={on("iluminacion") ? 3 : 1.6}
            />
          </mesh>
          <mesh position={[-2.33, 0.82, z]}>
            <boxGeometry args={[0.06, 0.1, 0.38]} />
            <meshStandardMaterial
              color="#7f1d1d"
              emissive="#ef4444"
              emissiveIntensity={1.2}
            />
          </mesh>
        </group>
      ))}
      {/* Parrilla */}
      <mesh position={[2.33, 0.55, 0]}>
        <boxGeometry args={[0.05, 0.16, 0.9]} />
        <meshStandardMaterial color="#0b0f17" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Ruedas */}
      <Wheel position={[1.38, 0.36, 0.84]} glow={on("llantas")} />
      <Wheel position={[1.38, 0.36, -0.84]} glow={on("llantas")} />
      <Wheel position={[-1.36, 0.36, 0.84]} glow={on("frenos")} />
      <Wheel position={[-1.36, 0.36, -0.84]} glow={on("frenos")} />
    </group>
  );
}

/** Acerca o aleja la cámara según el ancho del recuadro (celular vertical vs. pantalla ancha). */
function CameraRig() {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(size.height, 1);
  useEffect(() => {
    const dist = aspect < 0.9 ? 10.5 : aspect < 1.3 ? 8.6 : 7.2;
    const dir = new THREE.Vector3(6.6, 2.7, 6.2).normalize();
    camera.position.copy(dir.multiplyScalar(dist)).add(new THREE.Vector3(0.2, 0.3, 0));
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

        <group position={[0, 0, 0]}>
          <Car selected={selected} marked={marked} />
        </group>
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
          target={[0.2, 0.7, 0]}
          minDistance={5}
          maxDistance={13}
          minPolarAngle={0.75}
          maxPolarAngle={1.45}
          minAzimuthAngle={0.1}
          maxAzimuthAngle={1.5}
          enableDamping
        />
      </Canvas>
      <Hotspots
        refs={refs}
        selected={interactive ? selected : null}
        marked={marked}
        onSelect={interactive ? onSelect : undefined}
      />
    </div>
  );
}
