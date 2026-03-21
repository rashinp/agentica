import { useRef, useMemo, useEffect } from "react";
import { InstancedMesh, Object3D, Color } from "three";
import type { Tile } from "@agentica/shared";

const HEX_SIZE = 1;
const ISLAND_BASE_Y = -2.2;
const HEX_HEIGHT_UNIT = 0.4;
const tempObject = new Object3D();
const tempColor = new Color();

function hexToWorldPos(q: number, r: number, elevation: number): [number, number, number] {
  const x = HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, ISLAND_BASE_Y + elevation * HEX_HEIGHT_UNIT, z];
}

function seededRandom(q: number, r: number, index: number): number {
  const seed = q * 73856093 + r * 19349663 + index * 83492791;
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Renders ALL trees across ALL forest tiles as a single InstancedMesh.
 * Instead of 3-5 tree components per tile (each with trunk + 2 canopy spheres),
 * we batch all trunks into one InstancedMesh and all canopies into another.
 */
export function InstancedTrees({ tiles }: { tiles: Tile[] }) {
  const trunkRef = useRef<InstancedMesh>(null);
  const canopyRef = useRef<InstancedMesh>(null);

  const forestTiles = useMemo(() => tiles.filter(t => t.terrain === "forest" && !t.structure), [tiles]);

  const treeData = useMemo(() => {
    const data: { x: number; y: number; z: number; height: number; canopyR: number; color: string }[] = [];
    const canopyColors = ["#43a047", "#66bb6a", "#81c784", "#4caf50", "#388e3c"];

    for (const tile of forestTiles) {
      const [wx, wy, wz] = hexToWorldPos(tile.coord.q, tile.coord.r, tile.elevation);
      const count = 3 + Math.floor(seededRandom(tile.coord.q, tile.coord.r, 500) * 3);

      for (let i = 0; i < count; i++) {
        const angle = seededRandom(tile.coord.q, tile.coord.r, 510 + i * 4) * Math.PI * 2;
        const dist = 0.08 + seededRandom(tile.coord.q, tile.coord.r, 511 + i * 4) * 0.55;
        const height = 0.35 + seededRandom(tile.coord.q, tile.coord.r, 512 + i * 4) * 0.45;
        const colorIdx = Math.floor(seededRandom(tile.coord.q, tile.coord.r, 513 + i * 4) * canopyColors.length);

        data.push({
          x: wx + Math.cos(angle) * dist,
          y: wy + height * 0.225,
          z: wz + Math.sin(angle) * dist,
          height,
          canopyR: 0.12 + seededRandom(tile.coord.q, tile.coord.r, 514 + i * 4) * 0.1,
          color: canopyColors[colorIdx],
        });
      }
    }
    return data;
  }, [forestTiles]);

  useEffect(() => {
    if (!trunkRef.current || !canopyRef.current) return;

    treeData.forEach((tree, i) => {
      // Trunk — position at base, scale height
      tempObject.position.set(tree.x, tree.y, tree.z);
      tempObject.scale.set(1, tree.height * 2, 1);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      trunkRef.current!.setMatrixAt(i, tempObject.matrix);

      // Canopy — sphere positioned above trunk, scaled to canopy radius
      const canopyY = tree.y + tree.height * 0.45 + tree.canopyR;
      tempObject.position.set(tree.x, canopyY, tree.z);
      const s = tree.canopyR / 0.15; // normalize: base sphere is 0.15 radius
      tempObject.scale.set(s, s * 0.85, s); // slightly squished vertically
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      canopyRef.current!.setMatrixAt(i, tempObject.matrix);
      tempColor.set(tree.color);
      canopyRef.current!.setColorAt(i, tempColor);
    });

    trunkRef.current.instanceMatrix.needsUpdate = true;
    canopyRef.current.instanceMatrix.needsUpdate = true;
    if (canopyRef.current.instanceColor) canopyRef.current.instanceColor.needsUpdate = true;
  }, [treeData]);

  if (treeData.length === 0) return null;

  return (
    <>
      {/* Trunks — brown cylinders */}
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeData.length]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 0.5, 5]} />
        <meshStandardMaterial color="#5d4037" flatShading />
      </instancedMesh>
      {/* Canopies — green spheres, base radius 0.15, scaled per tree */}
      <instancedMesh ref={canopyRef} args={[undefined, undefined, treeData.length]} castShadow>
        <sphereGeometry args={[0.15, 6, 5]} />
        <meshStandardMaterial color="#4caf50" flatShading vertexColors />
      </instancedMesh>
    </>
  );
}

/**
 * Renders ALL grass tufts across ALL grass tiles as a single InstancedMesh.
 */
export function InstancedGrass({ tiles }: { tiles: Tile[] }) {
  const meshRef = useRef<InstancedMesh>(null);

  const grassTiles = useMemo(() => tiles.filter(t => t.terrain === "grass" && !t.structure), [tiles]);

  const tuftData = useMemo(() => {
    const data: { x: number; y: number; z: number; h: number }[] = [];
    for (const tile of grassTiles) {
      const [wx, wy, wz] = hexToWorldPos(tile.coord.q, tile.coord.r, tile.elevation);
      const count = 5 + Math.floor(seededRandom(tile.coord.q, tile.coord.r, 0) * 4);
      for (let i = 0; i < count; i++) {
        const angle = seededRandom(tile.coord.q, tile.coord.r, i * 3 + 1) * Math.PI * 2;
        const dist = 0.1 + seededRandom(tile.coord.q, tile.coord.r, i * 3 + 2) * 0.6;
        const h = 0.06 + seededRandom(tile.coord.q, tile.coord.r, i * 3 + 3) * 0.1;
        data.push({
          x: wx + Math.cos(angle) * dist,
          y: wy + h / 2,
          z: wz + Math.sin(angle) * dist,
          h,
        });
      }
    }
    return data;
  }, [grassTiles]);

  useEffect(() => {
    if (!meshRef.current) return;
    tuftData.forEach((tuft, i) => {
      tempObject.position.set(tuft.x, tuft.y, tuft.z);
      tempObject.scale.set(1, tuft.h * 10, 1);
      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [tuftData]);

  if (tuftData.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, tuftData.length]}>
      <coneGeometry args={[0.03, 0.1, 4]} />
      <meshStandardMaterial color="#7cb342" flatShading />
    </instancedMesh>
  );
}

/**
 * Renders ALL boulders across ALL rock tiles as a single InstancedMesh.
 */
export function InstancedBoulders({ tiles }: { tiles: Tile[] }) {
  const meshRef = useRef<InstancedMesh>(null);

  const rockTiles = useMemo(() => tiles.filter(t => t.terrain === "rock" && !t.structure), [tiles]);

  const boulderData = useMemo(() => {
    const data: { x: number; y: number; z: number; sx: number; sy: number; sz: number }[] = [];
    for (const tile of rockTiles) {
      const [wx, wy, wz] = hexToWorldPos(tile.coord.q, tile.coord.r, tile.elevation);
      const count = 2 + Math.floor(seededRandom(tile.coord.q, tile.coord.r, 700) * 3);
      for (let i = 0; i < count; i++) {
        const angle = seededRandom(tile.coord.q, tile.coord.r, 710 + i * 5) * Math.PI * 2;
        const dist = 0.12 + seededRandom(tile.coord.q, tile.coord.r, 711 + i * 5) * 0.5;
        const baseScale = 0.08 + seededRandom(tile.coord.q, tile.coord.r, 712 + i * 5) * 0.1;
        data.push({
          x: wx + Math.cos(angle) * dist,
          y: wy + baseScale * 0.5,
          z: wz + Math.sin(angle) * dist,
          sx: baseScale * (0.8 + seededRandom(tile.coord.q, tile.coord.r, 716 + i * 5) * 0.6),
          sy: baseScale * (0.7 + seededRandom(tile.coord.q, tile.coord.r, 717 + i * 5) * 0.4),
          sz: baseScale * (0.8 + seededRandom(tile.coord.q, tile.coord.r, 718 + i * 5) * 0.6),
        });
      }
    }
    return data;
  }, [rockTiles]);

  useEffect(() => {
    if (!meshRef.current) return;
    boulderData.forEach((b, i) => {
      tempObject.position.set(b.x, b.y, b.z);
      tempObject.scale.set(b.sx / 0.1, b.sy / 0.1, b.sz / 0.1);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
  }, [boulderData]);

  if (boulderData.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, boulderData.length]} castShadow>
      <icosahedronGeometry args={[0.1, 0]} />
      <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
    </instancedMesh>
  );
}

/**
 * Renders ALL wildflowers across ALL grass tiles as a single InstancedMesh.
 */
export function InstancedFlowers({ tiles }: { tiles: Tile[] }) {
  const meshRef = useRef<InstancedMesh>(null);

  const grassTiles = useMemo(() => tiles.filter(t => t.terrain === "grass" && !t.structure), [tiles]);

  const flowerData = useMemo(() => {
    const data: { x: number; y: number; z: number; color: string }[] = [];
    const colors = ["#fdd835", "#ffffff", "#ab47bc", "#f48fb1"];
    for (const tile of grassTiles) {
      const [wx, wy, wz] = hexToWorldPos(tile.coord.q, tile.coord.r, tile.elevation);
      const count = 2 + Math.floor(seededRandom(tile.coord.q, tile.coord.r, 100) * 3);
      for (let i = 0; i < count; i++) {
        const angle = seededRandom(tile.coord.q, tile.coord.r, 200 + i * 2) * Math.PI * 2;
        const dist = 0.15 + seededRandom(tile.coord.q, tile.coord.r, 201 + i * 2) * 0.55;
        data.push({
          x: wx + Math.cos(angle) * dist,
          y: wy + 0.08,
          z: wz + Math.sin(angle) * dist,
          color: colors[i % colors.length],
        });
      }
    }
    return data;
  }, [grassTiles]);

  useEffect(() => {
    if (!meshRef.current) return;
    flowerData.forEach((f, i) => {
      tempObject.position.set(f.x, f.y, f.z);
      tempObject.scale.set(1, 1, 1);
      tempObject.rotation.set(0, 0, 0);
      tempObject.updateMatrix();
      meshRef.current!.setMatrixAt(i, tempObject.matrix);
      tempColor.set(f.color);
      meshRef.current!.setColorAt(i, tempColor);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [flowerData]);

  if (flowerData.length === 0) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, flowerData.length]}>
      <sphereGeometry args={[0.025, 5, 4]} />
      <meshStandardMaterial color="#fdd835" flatShading vertexColors />
    </instancedMesh>
  );
}
