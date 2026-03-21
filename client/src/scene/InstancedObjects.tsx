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
      // Trunk
      tempObject.position.set(tree.x, tree.y, tree.z);
      tempObject.scale.set(1, tree.height * 2, 1);
      tempObject.updateMatrix();
      trunkRef.current!.setMatrixAt(i, tempObject.matrix);

      // Canopy
      tempObject.position.set(tree.x, tree.y + tree.height * 0.5 + tree.canopyR * 0.3, tree.z);
      tempObject.scale.set(tree.canopyR * 8, tree.canopyR * 8, tree.canopyR * 8);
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
      <instancedMesh ref={trunkRef} args={[undefined, undefined, treeData.length]} castShadow>
        <cylinderGeometry args={[0.04, 0.055, 0.5, 5]} />
        <meshStandardMaterial color="#5d4037" flatShading />
      </instancedMesh>
      <instancedMesh ref={canopyRef} args={[undefined, undefined, treeData.length]} castShadow>
        <sphereGeometry args={[0.015, 6, 5]} />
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
