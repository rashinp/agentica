import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { Group, Mesh } from "three";
import type { WorldState, Siege } from "@agentica/shared";

// ---- Constants ----
const ISLAND_BASE_Y = -2.2;
const HEX_SIZE = 1;
const HEX_HEIGHT_UNIT = 0.4;

function hexToWorld(q: number, r: number): [number, number, number] {
  const x = HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, ISLAND_BASE_Y, z];
}

// Soldier formation positions (offsets from center)
const FORMATION_OFFSETS: [number, number][] = [
  [0, 0],
  [0.12, 0.1],
  [-0.12, 0.1],
  [0.12, -0.1],
  [-0.12, -0.1],
];

// ============================================================
// TroopMarkers — visible soldiers on tiles with troops
// ============================================================

function Soldier({
  position,
  color,
  index,
}: {
  position: [number, number, number];
  color: string;
  index: number;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      // Idle bob: each soldier has a slight phase offset
      const t = clock.getElapsedTime();
      groupRef.current.position.y =
        position[1] + Math.sin(t * 2 + index * 1.2) * 0.015;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Body — visible soldier figure */}
      <mesh castShadow>
        <capsuleGeometry args={[0.06, 0.2, 3, 6]} />
        <meshStandardMaterial color={color} roughness={0.7} flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <sphereGeometry args={[0.05, 5, 4]} />
        <meshStandardMaterial color="#f5deb3" roughness={0.6} flatShading />
      </mesh>
      {/* Spear */}
      <mesh position={[0.06, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.35, 3]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      {/* Spear tip */}
      <mesh position={[0.06, 0.27, 0]} castShadow>
        <coneGeometry args={[0.02, 0.05, 4]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} flatShading />
      </mesh>
      {/* Shield */}
      <mesh position={[-0.06, 0.05, 0.03]} rotation={[0, 0.3, 0]} castShadow>
        <circleGeometry args={[0.05, 6]} />
        <meshStandardMaterial color={color} roughness={0.5} flatShading side={2} />
      </mesh>
    </group>
  );
}

export function TroopMarkers({ worldState }: { worldState: WorldState }) {
  const agentColors = useMemo(
    () => new Map(worldState.agents.map((a) => [a.id, a.color])),
    [worldState.agents]
  );

  const troopTiles = useMemo(
    () => worldState.tiles.filter((t) => t.troops && t.troops.count > 0),
    [worldState.tiles]
  );

  return (
    <>
      {/* DEBUG: bright flag on every troop tile so we know rendering works */}
      {troopTiles.map((tile) => {
        const [dx, dy, dz] = hexToWorld(tile.coord.q, tile.coord.r);
        return (
          <mesh key={`flag-${tile.id}`} position={[dx, dy + tile.elevation * HEX_HEIGHT_UNIT + 0.8, dz]}>
            <boxGeometry args={[0.15, 0.15, 0.15]} />
            <meshStandardMaterial color="#ff0000" emissive="#ff0000" emissiveIntensity={2} toneMapped={false} />
          </mesh>
        );
      })}
      {troopTiles.map((tile) => {
        const troops = tile.troops!;
        const [wx, baseY, wz] = hexToWorld(tile.coord.q, tile.coord.r);
        const surfaceY = baseY + tile.elevation * HEX_HEIGHT_UNIT + 0.05;
        const color = agentColors.get(troops.ownerId) ?? "#888";
        const visibleCount = Math.min(troops.count, 5);

        return (
          <group key={`troop-${tile.id}`}>
            {Array.from({ length: visibleCount }).map((_, i) => {
              const [ox, oz] = FORMATION_OFFSETS[i];
              return (
                <Soldier
                  key={i}
                  position={[wx + ox, surfaceY, wz + oz]}
                  color={color}
                  index={i}
                />
              );
            })}
            {/* Troop count label */}
            <Html
              position={[wx, surfaceY + 0.25, wz]}
              center
              style={{ pointerEvents: "none" }}
            >
              <div
                style={{
                  background: "rgba(0,0,0,0.65)",
                  color: "#fff",
                  fontSize: 9,
                  fontWeight: 700,
                  padding: "1px 4px",
                  borderRadius: 4,
                  fontFamily: "monospace",
                  whiteSpace: "nowrap",
                }}
              >
                {troops.count}
              </div>
            </Html>
          </group>
        );
      })}
    </>
  );
}

// ============================================================
// BattleEffects — VFX on tiles with active sieges
// ============================================================

function BattleSpark({
  center,
  index,
}: {
  center: [number, number, number];
  index: number;
}) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime() * 4 + index * 2.1;
      // Jittery position around center
      meshRef.current.position.x = center[0] + Math.sin(t) * 0.15;
      meshRef.current.position.y =
        center[1] + 0.1 + Math.abs(Math.sin(t * 1.3)) * 0.15;
      meshRef.current.position.z = center[2] + Math.cos(t * 0.8) * 0.15;
      // Pulse scale
      const scale = 0.5 + Math.abs(Math.sin(t * 2)) * 0.5;
      meshRef.current.scale.setScalar(scale);
    }
  });

  const color = index % 2 === 0 ? "#ffab00" : "#ff6d00";
  return (
    <mesh ref={meshRef} position={center}>
      <sphereGeometry args={[0.025, 4, 3]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.5}
        toneMapped={false}
        flatShading
      />
    </mesh>
  );
}

function SiegeEffect({ siege, elevation }: { siege: Siege; elevation: number }) {
  const dustRef = useRef<Mesh>(null);
  const ringRef = useRef<Mesh>(null);
  const swordsRef = useRef<Group>(null);

  const [wx, baseY, wz] = hexToWorld(siege.tileCoord.q, siege.tileCoord.r);
  const surfaceY = baseY + elevation * HEX_HEIGHT_UNIT;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    // Dust cloud pulsing
    if (dustRef.current) {
      const s = 0.3 + Math.sin(t * 2) * 0.1;
      dustRef.current.scale.set(s, s * 0.6, s);
      (dustRef.current.material as any).opacity = 0.2 + Math.sin(t * 1.5) * 0.1;
    }
    // Red ring pulsing and rotation
    if (ringRef.current) {
      ringRef.current.rotation.y = t * 0.5;
      (ringRef.current.material as any).opacity =
        0.3 + Math.sin(t * 2) * 0.2;
    }
    // Swords bobbing
    if (swordsRef.current) {
      swordsRef.current.position.y = surfaceY + 0.35 + Math.sin(t * 3) * 0.04;
      swordsRef.current.rotation.y = t * 1.5;
    }
  });

  return (
    <group>
      {/* Sparks */}
      {[0, 1, 2, 3, 4].map((i) => (
        <BattleSpark key={i} center={[wx, surfaceY + 0.1, wz]} index={i} />
      ))}

      {/* Dust cloud */}
      <mesh ref={dustRef} position={[wx, surfaceY + 0.05, wz]}>
        <sphereGeometry args={[1, 6, 5]} />
        <meshStandardMaterial
          color="#8d6e63"
          transparent
          opacity={0.3}
          depthWrite={false}
          flatShading
        />
      </mesh>

      {/* Red pulsing ring */}
      <mesh
        ref={ringRef}
        position={[wx, surfaceY + 0.02, wz]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.7, 0.04, 6, 16]} />
        <meshStandardMaterial
          color="#ef4444"
          emissive="#ef4444"
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
          depthWrite={false}
          flatShading
        />
      </mesh>

      {/* Crossed swords */}
      <group ref={swordsRef} position={[wx, surfaceY + 0.35, wz]}>
        <mesh rotation={[0, 0, Math.PI / 4]} castShadow>
          <boxGeometry args={[0.02, 0.2, 0.01]} />
          <meshStandardMaterial color="#b0bec5" metalness={0.5} roughness={0.3} flatShading />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 4]} castShadow>
          <boxGeometry args={[0.02, 0.2, 0.01]} />
          <meshStandardMaterial color="#b0bec5" metalness={0.5} roughness={0.3} flatShading />
        </mesh>
      </group>
    </group>
  );
}

export function BattleEffects({ worldState }: { worldState: WorldState }) {
  // Build tile elevation lookup
  const elevationMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const tile of worldState.tiles) {
      m.set(`${tile.coord.q},${tile.coord.r}`, tile.elevation);
    }
    return m;
  }, [worldState.tiles]);

  if (!worldState.sieges || worldState.sieges.length === 0) return null;

  return (
    <>
      {worldState.sieges.map((siege) => {
        const key = `${siege.tileCoord.q},${siege.tileCoord.r}`;
        const elevation = elevationMap.get(key) ?? 1;
        return (
          <SiegeEffect key={siege.id} siege={siege} elevation={elevation} />
        );
      })}
    </>
  );
}

// ============================================================
// WarZoneIndicators — pulsing red outlines on war-involved tiles
// ============================================================

function WarRing({
  q,
  r,
  elevation,
}: {
  q: number;
  r: number;
  elevation: number;
}) {
  const meshRef = useRef<Mesh>(null);
  const [wx, baseY, wz] = hexToWorld(q, r);
  const surfaceY = baseY + elevation * HEX_HEIGHT_UNIT + 0.03;

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      (meshRef.current.material as any).opacity =
        0.15 + Math.sin(t * 1.8) * 0.1;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[wx, surfaceY, wz]}
      rotation={[Math.PI / 2, 0, 0]}
    >
      <torusGeometry args={[0.55, 0.025, 4, 6]} />
      <meshStandardMaterial
        color="#dc2626"
        emissive="#dc2626"
        emissiveIntensity={0.3}
        transparent
        opacity={0.2}
        depthWrite={false}
        flatShading
      />
    </mesh>
  );
}

export function WarZoneIndicators({ worldState }: { worldState: WorldState }) {
  // Determine agents at war
  const warAgentIds = useMemo(() => {
    const ids = new Set<string>();
    if (!worldState.warDeclarations) return ids;
    for (const w of worldState.warDeclarations) {
      ids.add(w.attackerId);
      ids.add(w.defenderId);
    }
    return ids;
  }, [worldState.warDeclarations]);

  // Tiles owned by agents at war
  const warTiles = useMemo(() => {
    if (warAgentIds.size === 0) return [];
    return worldState.tiles.filter(
      (t) => t.ownerId && warAgentIds.has(t.ownerId)
    );
  }, [worldState.tiles, warAgentIds]);

  if (warTiles.length === 0) return null;

  return (
    <>
      {warTiles.map((tile) => (
        <WarRing
          key={`war-${tile.id}`}
          q={tile.coord.q}
          r={tile.coord.r}
          elevation={tile.elevation}
        />
      ))}
    </>
  );
}

// ============================================================
// CitizenActivity — tiny walking figures on hut tiles
// ============================================================

function WalkingCitizen({
  center,
  elevation,
  color,
  index,
}: {
  center: [number, number, number];
  elevation: number;
  color: string;
  index: number;
}) {
  const groupRef = useRef<Group>(null);
  const surfaceY = center[1] + elevation * HEX_HEIGHT_UNIT + 0.03;

  // Random walk parameters — seeded by index for determinism
  const walkState = useRef({
    x: center[0] + (Math.sin(index * 7.3) * 0.3),
    z: center[2] + (Math.cos(index * 4.1) * 0.3),
    targetX: center[0],
    targetZ: center[2],
    speed: 0.003 + (index % 3) * 0.001,
    pauseUntil: 0,
    facing: 0,
  });

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const ws = walkState.current;

    // Pause occasionally (citizen stops to look around)
    if (t < ws.pauseUntil) {
      groupRef.current.position.set(ws.x, surfaceY, ws.z);
      return;
    }

    // Pick new random target within hex radius when close to current target
    const dx = ws.targetX - ws.x;
    const dz = ws.targetZ - ws.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 0.03) {
      // Arrived — pick new random target within tile
      const angle = Math.random() * Math.PI * 2;
      const r = 0.1 + Math.random() * 0.45;
      ws.targetX = center[0] + Math.cos(angle) * r;
      ws.targetZ = center[2] + Math.sin(angle) * r;
      // 30% chance to pause for 1-3 seconds
      if (Math.random() < 0.3) {
        ws.pauseUntil = t + 1 + Math.random() * 2;
      }
    } else {
      // Walk toward target
      ws.x += (dx / dist) * ws.speed;
      ws.z += (dz / dist) * ws.speed;
      ws.facing = Math.atan2(dx, dz);
    }

    groupRef.current.position.set(ws.x, surfaceY, ws.z);
    groupRef.current.rotation.y = ws.facing;
  });

  // Lighten color
  const lighterColor = color;

  return (
    <group ref={groupRef} position={[center[0], surfaceY, center[2]]}>
      {/* Body */}
      <mesh castShadow>
        <capsuleGeometry args={[0.04, 0.12, 3, 5]} />
        <meshStandardMaterial color={lighterColor} roughness={0.7} flatShading />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <sphereGeometry args={[0.035, 4, 3]} />
        <meshStandardMaterial color="#f5deb3" roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

export function CitizenActivity({ worldState }: { worldState: WorldState }) {
  const agentColors = useMemo(
    () => new Map(worldState.agents.map((a) => [a.id, a.color])),
    [worldState.agents]
  );

  // Only show citizens on hut tiles
  const hutTiles = useMemo(
    () =>
      worldState.tiles.filter(
        (t) => t.structure === "hut" && t.ownerId
      ),
    [worldState.tiles]
  );

  return (
    <>
      {hutTiles.map((tile) => {
        const [wx, baseY, wz] = hexToWorld(tile.coord.q, tile.coord.r);
        const color = agentColors.get(tile.ownerId!) ?? "#aaa";
        return (
          <group key={`citizens-${tile.id}`}>
            <WalkingCitizen
              center={[wx, baseY, wz]}
              elevation={tile.elevation}
              color={color}
              index={0}
            />
            <WalkingCitizen
              center={[wx, baseY, wz]}
              elevation={tile.elevation}
              color={color}
              index={1}
            />
          </group>
        );
      })}
    </>
  );
}

// ============================================================
// DamageIndicator — smoke/fire on ruins
// ============================================================

function SmokeParticle({
  center,
  index,
}: {
  center: [number, number, number];
  index: number;
}) {
  const meshRef = useRef<Mesh>(null);
  const phase = index * 1.3;

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = (clock.getElapsedTime() * 0.8 + phase) % 3; // 3-second cycle
      meshRef.current.position.x = center[0] + Math.sin(phase) * 0.05;
      meshRef.current.position.y = center[1] + t * 0.15;
      meshRef.current.position.z = center[2] + Math.cos(phase) * 0.05;
      const fade = Math.max(0, 1 - t / 3);
      (meshRef.current.material as any).opacity = fade * 0.35;
      meshRef.current.scale.setScalar(0.6 + t * 0.5);
    }
  });

  return (
    <mesh ref={meshRef} position={center}>
      <sphereGeometry args={[0.04, 4, 3]} />
      <meshStandardMaterial
        color="#78716c"
        transparent
        opacity={0.3}
        depthWrite={false}
        flatShading
      />
    </mesh>
  );
}

function FireParticle({
  center,
  index,
}: {
  center: [number, number, number];
  index: number;
}) {
  const meshRef = useRef<Mesh>(null);
  const phase = index * 0.9;

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = (clock.getElapsedTime() * 1.2 + phase) % 2;
      meshRef.current.position.x =
        center[0] + Math.sin(phase + t) * 0.06;
      meshRef.current.position.y = center[1] + t * 0.1;
      meshRef.current.position.z =
        center[2] + Math.cos(phase + t * 0.7) * 0.06;
      const fade = Math.max(0, 1 - t / 2);
      (meshRef.current.material as any).opacity = fade * 0.6;
      meshRef.current.scale.setScalar(0.4 + (1 - fade) * 0.3);
    }
  });

  const color = index % 2 === 0 ? "#f97316" : "#ef4444";
  return (
    <mesh ref={meshRef} position={center}>
      <sphereGeometry args={[0.025, 4, 3]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.0}
        transparent
        opacity={0.5}
        depthWrite={false}
        toneMapped={false}
        flatShading
      />
    </mesh>
  );
}

export function DamageIndicator({ worldState }: { worldState: WorldState }) {
  // Show smoke/fire on ruin tiles
  const ruinPositions = useMemo(() => {
    const positions: { q: number; r: number; elevation: number; recent: boolean }[] = [];

    // From ruins array
    if (worldState.ruins) {
      for (const ruin of worldState.ruins) {
        const tile = worldState.tiles.find(
          (t) =>
            t.coord.q === ruin.tileCoord.q && t.coord.r === ruin.tileCoord.r
        );
        const elevation = tile?.elevation ?? 1;
        const ticksSince = worldState.tick - ruin.destroyedTick;
        if (ticksSince < 30) {
          positions.push({
            q: ruin.tileCoord.q,
            r: ruin.tileCoord.r,
            elevation,
            recent: ticksSince < 10,
          });
        }
      }
    }

    return positions;
  }, [worldState.ruins, worldState.tiles, worldState.tick]);

  if (ruinPositions.length === 0) return null;

  return (
    <>
      {ruinPositions.map(({ q, r, elevation, recent }, i) => {
        const [wx, baseY, wz] = hexToWorld(q, r);
        const surfaceY = baseY + elevation * HEX_HEIGHT_UNIT + 0.05;
        return (
          <group key={`damage-${q}-${r}-${i}`}>
            {/* Smoke particles */}
            {[0, 1, 2].map((si) => (
              <SmokeParticle
                key={`smoke-${si}`}
                center={[wx, surfaceY, wz]}
                index={si}
              />
            ))}
            {/* Fire particles (only on recent damage) */}
            {recent &&
              [0, 1, 2, 3].map((fi) => (
                <FireParticle
                  key={`fire-${fi}`}
                  center={[wx, surfaceY, wz]}
                  index={fi}
                />
              ))}
          </group>
        );
      })}
    </>
  );
}

// ============================================================
// ResourceGatherAnimation — sparkles on tiles being gathered
// ============================================================

function GatherSparkle({
  center,
  index,
  color,
}: {
  center: [number, number, number];
  index: number;
  color: string;
}) {
  const meshRef = useRef<Mesh>(null);
  const phase = index * 1.7;

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = (clock.getElapsedTime() * 1.5 + phase) % 2.5;
      meshRef.current.position.x =
        center[0] + Math.sin(phase + t * 2) * 0.2;
      meshRef.current.position.y = center[1] + t * 0.08;
      meshRef.current.position.z =
        center[2] + Math.cos(phase + t * 1.5) * 0.2;
      const fade = Math.max(0, 1 - t / 2.5);
      (meshRef.current.material as any).opacity = fade * 0.7;
      meshRef.current.scale.setScalar(0.3 + fade * 0.5);
    }
  });

  return (
    <mesh ref={meshRef} position={center}>
      <sphereGeometry args={[0.015, 3, 3]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={0.8}
        transparent
        opacity={0.6}
        depthWrite={false}
        toneMapped={false}
        flatShading
      />
    </mesh>
  );
}

export function ResourceGatherAnimation({
  worldState,
}: {
  worldState: WorldState;
}) {
  // Show sparkles on tiles with resources that have some depletion (being actively gathered)
  const gatherTiles = useMemo(() => {
    return worldState.tiles.filter(
      (t) =>
        t.resource &&
        t.depletionLevel > 0 &&
        t.depletionLevel < 100 &&
        t.ownerId
    );
  }, [worldState.tiles]);

  if (gatherTiles.length === 0) return null;

  return (
    <>
      {gatherTiles.map((tile) => {
        const [wx, baseY, wz] = hexToWorld(tile.coord.q, tile.coord.r);
        const surfaceY = baseY + tile.elevation * HEX_HEIGHT_UNIT + 0.05;
        // Color based on resource type
        let sparkColor = "#fbbf24"; // gold default
        switch (tile.resource!.type) {
          case "food":
            sparkColor = "#fbbf24";
            break;
          case "wood":
            sparkColor = "#8d6e63";
            break;
          case "stone":
            sparkColor = "#9e9e9e";
            break;
          case "gold":
            sparkColor = "#ffd700";
            break;
          case "iron_ore":
            sparkColor = "#78909c";
            break;
          default:
            sparkColor = "#fbbf24";
        }
        return (
          <group key={`gather-${tile.id}`}>
            {[0, 1, 2].map((i) => (
              <GatherSparkle
                key={i}
                center={[wx, surfaceY, wz]}
                index={i}
                color={sparkColor}
              />
            ))}
          </group>
        );
      })}
    </>
  );
}

// ============================================================
// DisasterEffects — visual effects for active disasters
// ============================================================

function StormCloud({
  q,
  r,
  elevation,
}: {
  q: number;
  r: number;
  elevation: number;
}) {
  const groupRef = useRef<Group>(null);
  const [wx, baseY, wz] = hexToWorld(q, r);
  const cloudY = baseY + elevation * HEX_HEIGHT_UNIT + 1.2;

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      groupRef.current.position.y = cloudY + Math.sin(t * 0.8) * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={[wx, cloudY, wz]}>
      <mesh>
        <sphereGeometry args={[0.25, 5, 4]} />
        <meshStandardMaterial
          color="#374151"
          transparent
          opacity={0.5}
          depthWrite={false}
          flatShading
        />
      </mesh>
      <mesh position={[0.15, -0.05, 0.08]}>
        <sphereGeometry args={[0.18, 5, 4]} />
        <meshStandardMaterial
          color="#4b5563"
          transparent
          opacity={0.4}
          depthWrite={false}
          flatShading
        />
      </mesh>
    </group>
  );
}

export function DisasterEffects({ worldState }: { worldState: WorldState }) {
  if (!worldState.disasters || worldState.disasters.length === 0) return null;

  const tileElevationMap = useMemo(() => {
    const m = new Map<string, number>();
    for (const t of worldState.tiles) {
      m.set(`${t.coord.q},${t.coord.r}`, t.elevation);
    }
    return m;
  }, [worldState.tiles]);

  // Only show effects for active disasters
  const activeDisasters = worldState.disasters.filter(
    (d) => worldState.tick >= d.startTick && worldState.tick < d.startTick + d.duration
  );

  if (activeDisasters.length === 0) return null;

  return (
    <>
      {activeDisasters.map((disaster) =>
        disaster.affectedTiles.map((coord, i) => {
          const elev = tileElevationMap.get(`${coord.q},${coord.r}`) ?? 1;
          if (disaster.type === "storm" || disaster.type === "flood") {
            return (
              <StormCloud
                key={`${disaster.id}-${i}`}
                q={coord.q}
                r={coord.r}
                elevation={elev}
              />
            );
          }
          // Earthquake: ground shake effect — pulsing crack ring
          if (disaster.type === "earthquake") {
            const [wx, baseY, wz] = hexToWorld(coord.q, coord.r);
            const surfaceY = baseY + elev * HEX_HEIGHT_UNIT + 0.02;
            return (
              <mesh
                key={`${disaster.id}-${i}`}
                position={[wx, surfaceY, wz]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <torusGeometry args={[0.4, 0.03, 4, 6]} />
                <meshStandardMaterial
                  color="#92400e"
                  emissive="#92400e"
                  emissiveIntensity={0.4}
                  transparent
                  opacity={0.4}
                  depthWrite={false}
                  flatShading
                />
              </mesh>
            );
          }
          // Drought: dry/cracked look — brownish overlay
          if (disaster.type === "drought") {
            const [wx, baseY, wz] = hexToWorld(coord.q, coord.r);
            const surfaceY = baseY + elev * HEX_HEIGHT_UNIT + 0.01;
            return (
              <mesh
                key={`${disaster.id}-${i}`}
                position={[wx, surfaceY, wz]}
              >
                <cylinderGeometry args={[0.6, 0.6, 0.02, 6]} />
                <meshStandardMaterial
                  color="#92400e"
                  transparent
                  opacity={0.25}
                  depthWrite={false}
                  flatShading
                />
              </mesh>
            );
          }
          return null;
        })
      )}
    </>
  );
}

// ============================================================
// TerritoryLabels — floating name labels + age badges over each agent's territory center
// ============================================================

export function TerritoryLabels({ worldState }: { worldState: WorldState }) {
  const agentTerritories = useMemo(() => {
    const territories: {
      name: string;
      color: string;
      age: string;
      centerX: number;
      centerY: number;
      centerZ: number;
      tileCount: number;
      citizenCount: number;
    }[] = [];

    const agentMap = new Map(worldState.agents.map(a => [a.id, a]));

    // Group tiles by owner
    const ownerTiles = new Map<string, typeof worldState.tiles>();
    for (const tile of worldState.tiles) {
      if (!tile.ownerId) continue;
      if (!ownerTiles.has(tile.ownerId)) ownerTiles.set(tile.ownerId, []);
      ownerTiles.get(tile.ownerId)!.push(tile);
    }

    for (const [ownerId, tiles] of ownerTiles) {
      const agent = agentMap.get(ownerId);
      if (!agent || tiles.length === 0) continue;

      // Calculate center of territory
      let sumX = 0, sumZ = 0, maxY = -999;
      for (const t of tiles) {
        const x = HEX_SIZE * (Math.sqrt(3) * t.coord.q + (Math.sqrt(3) / 2) * t.coord.r);
        const z = HEX_SIZE * (3 / 2) * t.coord.r;
        const y = ISLAND_BASE_Y + t.elevation * HEX_HEIGHT_UNIT;
        sumX += x;
        sumZ += z;
        if (y > maxY) maxY = y;
      }

      territories.push({
        name: agent.name,
        color: agent.color,
        age: (agent as any).age || "tribal",
        centerX: sumX / tiles.length,
        centerY: maxY + 0.8,
        centerZ: sumZ / tiles.length,
        tileCount: agent.tileCount,
        citizenCount: agent.citizenCount,
      });
    }

    return territories;
  }, [worldState.agents, worldState.tiles]);

  const ageEmoji: Record<string, string> = {
    tribal: "🏕",
    classical: "🏛",
    medieval: "⚔️",
    industrial: "🏭",
    modern: "🏙",
  };

  return (
    <>
      {agentTerritories.map((t) => (
        <Html
          key={t.name}
          position={[t.centerX, t.centerY, t.centerZ]}
          center
          style={{ pointerEvents: "none", userSelect: "none" }}
          zIndexRange={[0, 0]}
        >
          <div style={{
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            padding: "3px 8px",
            borderRadius: 6,
            border: `1px solid ${t.color}`,
            textAlign: "center",
            whiteSpace: "nowrap",
            transform: "translateY(-50%)",
          }}>
            <div style={{
              color: t.color,
              fontSize: 11,
              fontWeight: 700,
              fontFamily: "'Inter', sans-serif",
            }}>
              {t.name}
            </div>
            <div style={{
              color: "#94a3b8",
              fontSize: 9,
              fontFamily: "'Inter', sans-serif",
            }}>
              {ageEmoji[t.age] || ""} {t.citizenCount}👤 {t.tileCount}▪
            </div>
          </div>
        </Html>
      ))}
    </>
  );
}
