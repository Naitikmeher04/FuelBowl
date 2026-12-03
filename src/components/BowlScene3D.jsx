import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { Physics, RigidBody, CylinderCollider, CuboidCollider, BallCollider } from '@react-three/rapier';
import * as THREE from 'three';
import { INGREDIENTS, getTargetParticleCount } from '../data/ingredients';
import { getFoodAsset } from '../three/foodAssets';
import { StudioEnvironmentProps, computeDropMotion } from './StudioEnvironmentProps';

// Single-material shapes rendered via single-draw-call InstancedMesh for 60fps density
const INSTANCED_SHAPES = new Set([
  'oat-flake',
  'muesli-cluster',
  'quinoa-flake',
  'chia-speck',
  'protein-powder',
  'pepita',
  'raisin',
  'blueberry',
  'strawberry',
  'mango',
  'almond',
  'walnut',
  'cashew',
  'pb-dollop',
]);

const BOWL_INNER_FLOOR_Y = 0.24;
const BOWL_RIM_Y = 1.48;
const BOWL_BOTTOM_RADIUS = 0.78;
const BOWL_INNER_RIM_RADIUS = 1.9;
const MAX_DISPLACED_LIQUID_Y = BOWL_RIM_Y - 0.15; // 1.33, never overflows rim
const MIN_HOVER_Y = BOWL_RIM_Y + 0.35; // 1.83
const MAX_HOVER_Y = BOWL_RIM_Y + 1.25; // 2.73
const COLLIDER_RADIUS_SCALE = 0.88; // 12% tighter inner physics wall than visual glass
const RADIAL_CONTAINMENT_MARGIN = 0.14;

function getParticleVolumeWeight(shape) {
  switch (shape) {
    case 'banana':
    case 'apple':
    case 'mango':
    case 'pb-dollop':
      return 0.011;
    case 'strawberry':
    case 'blueberry':
    case 'almond':
    case 'walnut':
    case 'cashew':
      return 0.0055;
    case 'oat-flake':
    case 'muesli-cluster':
    case 'quinoa-flake':
      return 0.0028;
    case 'chia-speck':
    case 'pepita':
    case 'raisin':
      return 0.0012;
    case 'protein-powder':
      return 0.00035;
    default:
      return 0.003;
  }
}

function getBowlInnerRadiusAtY(y) {
  const clampedY = Math.max(BOWL_INNER_FLOOR_Y, Math.min(BOWL_RIM_Y, y));
  const t = (clampedY - BOWL_INNER_FLOOR_Y) / (BOWL_RIM_Y - BOWL_INNER_FLOOR_Y);
  return 0.78 + Math.pow(t, 0.56) * (BOWL_INNER_RIM_RADIUS - 0.78);
}

function createGlassBowlGeometry() {
  const points = [];
  const wallThickness = 0.065;
  const steps = 26;

  points.push(new THREE.Vector2(0, 0));
  points.push(new THREE.Vector2(0.84, 0));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const y = 0.05 + t * (BOWL_RIM_Y - 0.05);
    const r = getBowlInnerRadiusAtY(Math.max(BOWL_INNER_FLOOR_Y, y)) + wallThickness;
    points.push(new THREE.Vector2(r, y));
  }

  const rimInner = getBowlInnerRadiusAtY(BOWL_RIM_Y);
  const rimOuter = rimInner + wallThickness;
  points.push(new THREE.Vector2((rimInner + rimOuter) * 0.5, BOWL_RIM_Y + 0.032));

  for (let i = steps; i >= 0; i -= 1) {
    const t = i / steps;
    const y = BOWL_INNER_FLOOR_Y + t * (BOWL_RIM_Y - BOWL_INNER_FLOOR_Y);
    const r = getBowlInnerRadiusAtY(y);
    points.push(new THREE.Vector2(r, y));
  }
  points.push(new THREE.Vector2(0, BOWL_INNER_FLOOR_Y));

  const geom = new THREE.LatheGeometry(points, 64);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Compact suspended mid-air cloud right above the bowl rim
 * (y = rimY + 0.35 [1.83] .. rimY + 1.25 [2.73]) with 0.15-0.20 unit overlapping tier offsets.
 */
function getSuspendedAnchor(item, idx) {
  let hash = 0;
  for (let i = 0; i < item.id.length; i += 1) {
    hash = (hash * 31 + item.id.charCodeAt(i)) | 0;
  }
  const seed = Math.abs(hash) % 1000;

  let yMin = BOWL_RIM_Y + 0.35; // 1.83 (Bases)
  let yMax = BOWL_RIM_Y + 0.72; // 2.20
  let maxRad = BOWL_INNER_RIM_RADIUS * 0.7; // 1.33, <= 0.72x bowl radius

  if (item.category === 'protein') {
    yMin = BOWL_RIM_Y + 0.52; // +0.17 offset
    yMax = BOWL_RIM_Y + 0.88;
    maxRad = BOWL_INNER_RIM_RADIUS * 0.64;
  } else if (item.category === 'fruits') {
    yMin = BOWL_RIM_Y + 0.68; // +0.16 offset
    yMax = BOWL_RIM_Y + 1.08;
    maxRad = BOWL_INNER_RIM_RADIUS * 0.72; // 1.37
  } else if (item.category === 'dryfruits') {
    yMin = BOWL_RIM_Y + 0.88; // +0.20 offset
    yMax = BOWL_RIM_Y + 1.25; // Clamped at rimY + 1.25
    maxRad = BOWL_INNER_RIM_RADIUS * 0.68;
  }

  const goldenAngle = 2.399963229728653;
  const angle = idx * goldenAngle + seed * 0.21;
  const radFrac = Math.sqrt(((idx % 16) + 0.45) / 16.45);
  const rad = radFrac * maxRad;

  const tY = ((idx * 7 + seed) % 23) / 22;
  const anchorY = Math.min(MAX_HOVER_Y, Math.max(MIN_HOVER_Y, yMin + tY * (yMax - yMin)));

  // Bottom-to-top cascade delay capped strictly <= 0.35s across the entire cloud
  const normHeight = Math.max(0, Math.min(1, (anchorY - MIN_HOVER_Y) / (MAX_HOVER_Y - MIN_HOVER_Y)));
  const releaseDelay = Math.min(0.35, normHeight * 0.31 + (idx % 4) * 0.01);

  return {
    x: Math.cos(angle) * rad,
    y: anchorY,
    z: Math.sin(angle) * rad,
    phase: (idx * 0.65 + seed * 0.11) % (Math.PI * 2),
    spinSpeed: 0.35 + ((idx + seed) % 5) * 0.12,
    releaseDelay,
    initialRot: [(idx * 0.7) % Math.PI, (idx * 1.1) % Math.PI, (idx * 0.5) % Math.PI],
  };
}

/**
 * Clamp particle (x, z) inside exact tapered inner bowl radius minus margin
 * and zero out outward radial velocity so nothing ever pokes through the lower curve.
 */
function enforceBowlRadialContainment(body, pos, vel) {
  if (pos.y > BOWL_RIM_Y + 0.08) return pos;
  const maxInnerR = Math.max(
    0.2,
    getBowlInnerRadiusAtY(pos.y) * COLLIDER_RADIUS_SCALE - RADIAL_CONTAINMENT_MARGIN
  );
  const radialDist = Math.hypot(pos.x, pos.z);
  if (radialDist <= maxInnerR || radialDist < 0.0001) return pos;

  const nx = pos.x / radialDist;
  const nz = pos.z / radialDist;
  const clampedX = nx * maxInnerR;
  const clampedZ = nz * maxInnerR;

  body.setTranslation({ x: clampedX, y: pos.y, z: clampedZ }, true);

  // Zero out outward radial velocity component
  const radialVel = vel.x * nx + vel.z * nz;
  if (radialVel > 0) {
    body.setLinvel(
      clampVelocity({
        x: vel.x - radialVel * nx,
        y: vel.y,
        z: vel.z - radialVel * nz,
      }),
      true
    );
  }
  return { x: clampedX, y: pos.y, z: clampedZ };
}

function clampVelocity(vel, maxDown = -6, maxHoriz = 4.5, maxUp = 4.5) {
  const vx = Number.isFinite(vel.x) ? Math.max(-maxHoriz, Math.min(maxHoriz, vel.x)) : 0;
  const vy = Number.isFinite(vel.y) ? Math.max(maxDown, Math.min(maxUp, vel.y)) : 0;
  const vz = Number.isFinite(vel.z) ? Math.max(-maxHoriz, Math.min(maxHoriz, vel.z)) : 0;
  return { x: vx, y: vy, z: vz };
}

/**
 * Translucent Cool Ice-Blue Glass Bowl + Exact Inner-Floor-Aligned Solid Compound Colliders.
 * Visual bowl drops smoothly from y = +4.5 during Chapter 1 (15% scroll) while colliders remain static.
 */
function GlassBowl({ storyProgressRef }) {
  const visualBowlGeom = useMemo(() => createGlassBowlGeometry(), []);
  const visualBowlGroupRef = useRef(null);
  const smoothedProgressRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetP = storyProgressRef?.current ?? 1;
    smoothedProgressRef.current += (targetP - smoothedProgressRef.current) * Math.min(1, dt * 10);
    const bowlDrop = computeDropMotion(smoothedProgressRef.current, 0.08, 0.22);
    if (visualBowlGroupRef.current) {
      visualBowlGroupRef.current.visible = bowlDrop.visible;
      visualBowlGroupRef.current.position.y = bowlDrop.yOffset;
    }
  });

  const wallStaves = useMemo(() => {
    const sectors = 22;
    const tHalf = 0.22;

    const tiers = [
      {
        y0: BOWL_INNER_FLOOR_Y - 0.04,
        r0: getBowlInnerRadiusAtY(BOWL_INNER_FLOOR_Y) * COLLIDER_RADIUS_SCALE - 0.04,
        y1: 0.86,
        r1: getBowlInnerRadiusAtY(0.86) * COLLIDER_RADIUS_SCALE,
      },
      {
        y0: 0.82,
        r0: getBowlInnerRadiusAtY(0.82) * COLLIDER_RADIUS_SCALE,
        y1: BOWL_RIM_Y + 0.06,
        r1: getBowlInnerRadiusAtY(BOWL_RIM_Y) * COLLIDER_RADIUS_SCALE + 0.02,
      },
    ];

    const staves = [];
    const qYaw = new THREE.Quaternion();
    const qTilt = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const posVec = new THREE.Vector3();

    tiers.forEach((tier, tierIdx) => {
      const dr = tier.r1 - tier.r0;
      const dy = tier.y1 - tier.y0;
      const len = Math.hypot(dr, dy) + 0.18;
      const tilt = Math.atan2(dr, dy);
      const rMid = (tier.r0 + tier.r1) * 0.5;
      const yMid = (tier.y0 + tier.y1) * 0.5;
      const wHalf = ((2 * Math.PI * tier.r1) / sectors) * 0.7;

      const localX = rMid + Math.cos(tilt) * tHalf;
      const localY = yMid - Math.sin(tilt) * tHalf;

      for (let s = 0; s < sectors; s += 1) {
        const theta = (s / sectors) * Math.PI * 2;
        qYaw.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -theta);
        qTilt.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -tilt);
        const qFinal = qYaw.clone().multiply(qTilt);
        euler.setFromQuaternion(qFinal);
        posVec.set(localX, localY, 0).applyQuaternion(qYaw);

        staves.push({
          key: `tier-${tierIdx}-s-${s}`,
          position: [posVec.x, posVec.y, posVec.z],
          rotation: [euler.x, euler.y, euler.z],
          args: [tHalf, len * 0.5, wHalf],
        });
      }
    });

    return staves;
  }, []);

  const floorHalfHeight = 0.25;
  const floorCenterY = BOWL_INNER_FLOOR_Y - floorHalfHeight;

  return (
    <group>
      <RigidBody type="fixed" colliders={false} friction={0.55} restitution={0.12}>
        <CylinderCollider args={[floorHalfHeight, 1.08]} position={[0, floorCenterY, 0]} />
        {wallStaves.map((stave) => (
          <CuboidCollider
            key={stave.key}
            args={stave.args}
            position={stave.position}
            rotation={stave.rotation}
          />
        ))}
      </RigidBody>

      <group ref={visualBowlGroupRef} visible={false}>
        <mesh geometry={visualBowlGeom} renderOrder={4} receiveShadow>
          <meshPhysicalMaterial
            color="#BAE6FD"
            attenuationColor="#38BDF8"
            attenuationDistance={1.8}
            transparent
            opacity={0.34}
            roughness={0.08}
            metalness={0.05}
            ior={1.45}
            clearcoat={1}
            clearcoatRoughness={0.06}
            depthWrite={false}
            side={THREE.DoubleSide}
            envMapIntensity={1.35}
          />
        </mesh>

        {/* Subtle Glowing Ice-Blue Rim Outline */}
        <mesh
          position={[0, BOWL_RIM_Y + 0.025, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={5}
        >
          <torusGeometry args={[BOWL_INNER_RIM_RADIUS + 0.032, 0.016, 16, 96]} />
          <meshStandardMaterial
            color="#E0F2FE"
            emissive="#38BDF8"
            emissiveIntensity={0.85}
            roughness={0.12}
            transparent
            opacity={0.8}
          />
        </mesh>

        <mesh
          position={[0, BOWL_INNER_FLOOR_Y + 0.005, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          renderOrder={5}
        >
          <torusGeometry args={[0.78, 0.009, 12, 64]} />
          <meshStandardMaterial
            color="#BAE6FD"
            emissive="#38BDF8"
            emissiveIntensity={0.35}
            transparent
            opacity={0.45}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Creamy beverage & viscous golden honey liquid volume pouring directly into the bowl
 * with Archimedes volume displacement, dynamic bowl-wall radius matching, smooth color blending,
 * and concentric splash ripples.
 */
function Liquid3D({
  activeItems,
  hasDropped,
  liquidSurfaceYRef,
  submergedVolumeMapRef,
  splashRipplesRef,
}) {
  const liquidGroupRef = useRef(null);
  const bodyMeshRef = useRef(null);
  const bodyMatRef = useRef(null);
  const meniscusRef = useRef(null);
  const meniscusMatRef = useRef(null);
  const pourStreamRef = useRef(null);
  const pourMatRef = useRef(null);

  const currentHeightRef = useRef(0);
  const displayColorRef = useRef(new THREE.Color('#F8F6F0'));
  const prevMilkMlRef = useRef(0);
  const prevHoneyGramsRef = useRef(0);
  const pourTimerRef = useRef(0);
  const pourKindRef = useRef('milk');

  const {
    milkMl,
    honeyGrams,
    baseHeight,
    targetColor,
    milkStreamHex,
    isPureHoney,
    honeyRatio,
  } = useMemo(() => {
    const liquids = activeItems.filter((item) => item.physics.kind === 'liquid');
    const honeyItem = liquids.find((item) => item.id === 'honey');
    const milkItems = liquids.filter((item) => item.id !== 'honey');
    const powders = activeItems.filter((item) => item.physics.kind === 'powder');

    const mMl = milkItems.reduce((sum, item) => sum + item.amount, 0);
    const hGrams = honeyItem?.amount || 0;

    // Base fluid height from milk + honey before Archimedes displacement
    const effectiveVol = mMl + hGrams * 2.2;
    const h = effectiveVol > 0 ? Math.min(0.68, 0.14 + Math.pow(effectiveVol / 50, 0.8) * 0.13) : 0;

    const primaryLiq = milkItems[milkItems.length - 1];
    const primaryPowder = powders[powders.length - 1];

    let baseHex = '#F8F6F0';
    if (primaryLiq?.id === 'almond-milk') baseHex = '#EFE5D4';
    else if (primaryLiq?.id === 'oat-milk') baseHex = '#E6D7BE';
    else if (primaryLiq?.id === 'greek-yogurt') baseHex = '#FAF8F5';

    const pureHoney = mMl === 0 && hGrams > 0;
    const ratio = mMl > 0 && hGrams > 0 ? Math.min(1, (hGrams * 2.8) / Math.max(50, mMl)) : 0;

    let finalColor;
    if (pureHoney) {
      finalColor = new THREE.Color('#D97706');
    } else {
      finalColor = new THREE.Color(baseHex);
      if (primaryPowder) {
        const isPlant = primaryPowder.id === 'plant-protein';
        const pTint = new THREE.Color(isPlant ? '#7B4B32' : '#F3E5C8');
        finalColor.lerp(pTint, isPlant ? 0.62 : 0.55);
      }
      if (hGrams > 0) {
        const honeyCreamTarget = new THREE.Color('#EBC278');
        finalColor.lerp(honeyCreamTarget, 0.28 + ratio * 0.52);
      }
    }

    return {
      milkMl: mMl,
      honeyGrams: hGrams,
      baseHeight: h,
      targetColor: finalColor,
      milkStreamHex: baseHex,
      isPureHoney: pureHoney,
      honeyRatio: ratio,
    };
  }, [activeItems]);

  useEffect(() => {
    if (honeyGrams > prevHoneyGramsRef.current) {
      pourKindRef.current = 'honey';
      pourTimerRef.current = 0.72;
    } else if (milkMl > prevMilkMlRef.current) {
      pourKindRef.current = 'milk';
      pourTimerRef.current = 0.65;
    }
    prevHoneyGramsRef.current = honeyGrams;
    prevMilkMlRef.current = milkMl;
  }, [milkMl, honeyGrams]);

  // Dynamic open cylinder whose top & bottom radii track the bowl's exact inner curve
  const taperedBodyGeom = useMemo(() => {
    const radialSegs = 48;
    const heightSegs = 8;
    const geom = new THREE.CylinderGeometry(1, 1, 1, radialSegs, heightSegs, true);
    const pos = geom.attributes.position;
    const baseData = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i += 1) {
      baseData[i * 3] = pos.getX(i); // unit cos
      baseData[i * 3 + 1] = pos.getY(i) + 0.5; // normalized y in [0..1]
      baseData[i * 3 + 2] = pos.getZ(i); // unit sin
    }
    geom.userData.baseData = baseData;
    return geom;
  }, []);

  const rippledSurfaceGeom = useMemo(() => {
    const geom = new THREE.RingGeometry(0.001, 1, 56, 16);
    geom.rotateX(-Math.PI / 2);
    return geom;
  }, []);

  const baseRingCoords = useMemo(() => {
    const pos = rippledSurfaceGeom.attributes.position;
    const arr = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i += 1) {
      arr[i * 2] = pos.getX(i);
      arr[i * 2 + 1] = pos.getZ(i);
    }
    return arr;
  }, [rippledSurfaceGeom]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // 1. Compute live Archimedes volume displacement from submerged solids
    let totalSubmergedWeight = 0;
    if (hasDropped && baseHeight > 0.015) {
      const map = submergedVolumeMapRef.current;
      for (const key in map) {
        if (Object.prototype.hasOwnProperty.call(map, key)) {
          totalSubmergedWeight += map[key];
        }
      }
    }

    const maxAllowedHeight = MAX_DISPLACED_LIQUID_Y - BOWL_INNER_FLOOR_Y; // 1.09
    const displacedHeight = baseHeight > 0.015 ? totalSubmergedWeight * 0.45 : 0;
    const targetTotalHeight =
      baseHeight > 0.015 ? Math.min(maxAllowedHeight, baseHeight + displacedHeight) : 0;

    currentHeightRef.current = THREE.MathUtils.lerp(
      currentHeightRef.current,
      targetTotalHeight,
      Math.min(1, dt * 4.5)
    );
    if (Math.abs(targetTotalHeight - currentHeightRef.current) < 0.0015) {
      currentHeightRef.current = targetTotalHeight;
    }

    // 2. Smooth color & gloss interpolation
    displayColorRef.current.lerp(targetColor, Math.min(1, dt * 5.0));
    const targetRoughness = isPureHoney ? 0.08 : 0.25 - honeyRatio * 0.13;
    const targetClearcoat = isPureHoney ? 1.0 : 0.45 + honeyRatio * 0.45;
    const targetOpacity = isPureHoney ? 0.88 : 0.94;
    const targetTransmission = isPureHoney ? 0.72 : 0;

    if (bodyMatRef.current) {
      bodyMatRef.current.color.copy(displayColorRef.current);
      bodyMatRef.current.roughness = targetRoughness;
      bodyMatRef.current.clearcoat = targetClearcoat;
      bodyMatRef.current.opacity = targetOpacity;
      bodyMatRef.current.transmission = targetTransmission;
      bodyMatRef.current.emissive.set(isPureHoney ? '#92400E' : '#000000');
      bodyMatRef.current.emissiveIntensity = isPureHoney ? 0.18 : 0;
    }

    if (meniscusMatRef.current) {
      meniscusMatRef.current.color.copy(displayColorRef.current);
      meniscusMatRef.current.roughness = Math.max(0.06, targetRoughness - 0.03);
      meniscusMatRef.current.clearcoat = Math.min(1, targetClearcoat + 0.18);
      meniscusMatRef.current.opacity = isPureHoney ? 0.92 : 0.96;
      meniscusMatRef.current.transmission = targetTransmission;
      meniscusMatRef.current.emissive.set(isPureHoney ? '#B45309' : '#000000');
      meniscusMatRef.current.emissiveIntensity = isPureHoney ? 0.15 : 0;
    }

    const h = currentHeightRef.current;
    const surfaceY = BOWL_INNER_FLOOR_Y + h;
    liquidSurfaceYRef.current = h > 0.02 ? surfaceY : 0;

    if (!liquidGroupRef.current) return;
    liquidGroupRef.current.visible = h > 0.015;

    // Prune expired concentric splash ripples
    if (splashRipplesRef.current.length > 0) {
      splashRipplesRef.current = splashRipplesRef.current.filter(
        (rp) => t - rp.startTime < 1.45
      );
    }

    if (h > 0.015) {
      const rAtSurface = getBowlInnerRadiusAtY(surfaceY) - 0.025;

      // Update tapered liquid wall vertices so edge meets curved glass cleanly at every risen height
      if (bodyMeshRef.current) {
        const pos = taperedBodyGeom.attributes.position;
        const baseData = taperedBodyGeom.userData.baseData;
        for (let i = 0; i < pos.count; i += 1) {
          const ux = baseData[i * 3];
          const normY = baseData[i * 3 + 1];
          const uz = baseData[i * 3 + 2];
          const worldY = BOWL_INNER_FLOOR_Y + normY * h;
          const rAtY = getBowlInnerRadiusAtY(worldY) - 0.025;
          pos.setXYZ(i, ux * rAtY, worldY, uz * rAtY);
        }
        pos.needsUpdate = true;
        taperedBodyGeom.computeVertexNormals();
      }

      if (meniscusRef.current) {
        meniscusRef.current.position.y = surfaceY;
        meniscusRef.current.scale.set(rAtSurface, 1, rAtSurface);

        const pourBoost = pourTimerRef.current > 0 ? 1.8 : 1;
        const ripples = splashRipplesRef.current;
        const pos = rippledSurfaceGeom.attributes.position;

        for (let i = 0; i < pos.count; i += 1) {
          const bx = baseRingCoords[i * 2];
          const bz = baseRingCoords[i * 2 + 1];
          const dist = Math.hypot(bx, bz);
          const wx = bx * rAtSurface;
          const wz = bz * rAtSurface;

          let wave =
            (Math.sin(dist * 10 - t * 4.2) * 0.012 +
              Math.cos(bx * 5 + bz * 4.5 + t * 2.6) * 0.008) *
            pourBoost *
            (1 - dist * 0.35);

          // Add concentric splash ripples from dropped ingredients
          for (let r = 0; r < ripples.length; r += 1) {
            const rp = ripples[r];
            const age = t - rp.startTime;
            if (age < 0) continue;
            const dSplash = Math.hypot(wx - rp.x, wz - rp.z);
            const waveFront = age * 1.45;
            const envelope =
              Math.exp(-age * 2.7) * Math.exp(-Math.abs(dSplash - waveFront) * 3.8);
            wave += Math.sin((dSplash - waveFront) * 18) * 0.028 * rp.strength * envelope;
          }

          pos.setY(i, wave * (1 - Math.pow(dist, 4) * 0.55));
        }
        pos.needsUpdate = true;
        rippledSurfaceGeom.computeVertexNormals();
      }
    }

    if (pourStreamRef.current && pourMatRef.current) {
      if (pourTimerRef.current > 0) {
        const isHoneyPour = pourKindRef.current === 'honey';
        const duration = isHoneyPour ? 0.72 : 0.65;
        pourTimerRef.current = Math.max(0, pourTimerRef.current - dt);
        pourStreamRef.current.visible = true;

        const p = 1 - pourTimerRef.current / duration;
        const topY = 2.55;
        const targetBottomY = h > 0.02 ? surfaceY : BOWL_INNER_FLOOR_Y + 0.04;
        const len = Math.max(0.2, topY - targetBottomY);
        const radiusScale = Math.sin(p * Math.PI) * (isHoneyPour ? 0.72 : 1.0);
        const swirlOffset = isHoneyPour ? Math.sin(p * Math.PI * 3) * 0.08 : 0;

        pourStreamRef.current.position.set(swirlOffset, targetBottomY + len * 0.5, swirlOffset * 0.6);
        pourStreamRef.current.scale.set(radiusScale, len, radiusScale);

        pourMatRef.current.color.set(isHoneyPour ? '#F59E0B' : milkStreamHex);
        pourMatRef.current.attenuationColor.set(isHoneyPour ? '#D97706' : milkStreamHex);
        pourMatRef.current.transmission = isHoneyPour ? 0.72 : 0;
        pourMatRef.current.roughness = isHoneyPour ? 0.08 : 0.24;
        pourMatRef.current.clearcoat = isHoneyPour ? 1.0 : 0.5;
        pourMatRef.current.opacity = isHoneyPour ? 0.92 : 0.94;
      } else {
        pourStreamRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <group ref={liquidGroupRef} visible={false}>
        <mesh ref={bodyMeshRef} geometry={taperedBodyGeom} renderOrder={2}>
          <meshPhysicalMaterial
            ref={bodyMatRef}
            color="#F8F6F0"
            attenuationColor="#D97706"
            attenuationDistance={0.75}
            ior={1.49}
            thickness={0.4}
            transparent
            opacity={0.94}
            roughness={0.25}
            metalness={0.02}
            clearcoat={0.45}
            clearcoatRoughness={0.2}
            depthWrite
          />
        </mesh>

        <mesh ref={meniscusRef} geometry={rippledSurfaceGeom} renderOrder={3} receiveShadow>
          <meshPhysicalMaterial
            ref={meniscusMatRef}
            color="#F8F6F0"
            attenuationColor="#D97706"
            attenuationDistance={0.75}
            ior={1.49}
            thickness={0.35}
            transparent
            opacity={0.96}
            roughness={0.22}
            metalness={0.02}
            clearcoat={0.65}
            clearcoatRoughness={0.16}
            side={THREE.DoubleSide}
            depthWrite
          />
        </mesh>
      </group>

      <mesh ref={pourStreamRef} visible={false} renderOrder={3}>
        <cylinderGeometry args={[0.042, 0.026, 1, 16]} />
        <meshPhysicalMaterial
          ref={pourMatRef}
          color="#F59E0B"
          attenuationColor="#D97706"
          attenuationDistance={0.6}
          ior={1.49}
          thickness={0.3}
          transparent
          opacity={0.92}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>
    </group>
  );
}

/**
 * Two-Stage Instanced Food Group:
 * - Stage 1 ('suspended'): Weightlessly levitates above the bowl rim with zero-G bobbing + shrink-out on reduce.
 * - Stage 2 ('dropping' / 'landed'): Staggered bottom-to-top release with gravityScale=1, CCD, and liquid buoyancy.
 */
function InstancedFoodGroup({
  item,
  count,
  liquidSurfaceYRef,
  submergedVolumeMapRef,
  splashRipplesRef,
  hasDropped,
}) {
  const asset = useMemo(
    () => getFoodAsset(item.physics.shape, item.physics.color),
    [item.physics.shape, item.physics.color]
  );
  const meshRef = useRef(null);
  const bodiesRef = useRef([]);
  const releasedRef = useRef([]);
  const submergedFlagsRef = useRef([]);
  const scaleRef = useRef([]);
  const dissolveRef = useRef([]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const quatHelper = useMemo(() => new THREE.Quaternion(), []);
  const eulerHelper = useMemo(() => new THREE.Euler(), []);

  const isPowder = item.physics.shape === 'protein-powder';
  const isPeanutButter = item.physics.shape === 'pb-dollop';
  const volumeWeight = getParticleVolumeWeight(item.physics.shape);
  const maxInstances =
    isPowder ||
      item.physics.shape === 'chia-speck' ||
      item.physics.shape === 'pepita' ||
      item.physics.shape === 'raisin'
      ? 280
      : 180;
  const clampedCount = Math.min(maxInstances, count);
  const safeColliderRadius = asset.colliderRadius * 0.85;
  const minY = BOWL_INNER_FLOOR_Y + safeColliderRadius * 0.75;

  const [mountedCount, setMountedCount] = useState(clampedCount);
  useEffect(() => {
    if (clampedCount >= mountedCount) {
      setMountedCount(clampedCount);
      return undefined;
    }
    const timer = setTimeout(() => {
      setMountedCount(clampedCount);
    }, 240);
    return () => clearTimeout(timer);
  }, [clampedCount, mountedCount]);

  const anchors = useMemo(
    () => Array.from({ length: maxInstances }, (_, idx) => getSuspendedAnchor(item, idx)),
    [item, maxInstances]
  );

  // Immediately reset release flags on return to suspended state, or trigger instant drop on Proceed
  useEffect(() => {
    if (!hasDropped) {
      releasedRef.current.fill(false);
      submergedFlagsRef.current.fill(false);
      dissolveRef.current.fill(1);
      if (submergedVolumeMapRef?.current) {
        submergedVolumeMapRef.current[item.id] = 0;
      }
      return;
    }

    for (let i = 0; i < mountedCount; i += 1) {
      const body = bodiesRef.current[i];
      if (!body) continue;
      releasedRef.current[i] = true;
      const collider = body.collider(0);
      if (collider) collider.setSensor(false);

      const curPos = body.translation();
      const maxDropRad = BOWL_BOTTOM_RADIUS * 0.85;
      const curRad = Math.hypot(curPos.x, curPos.z);
      if (curRad > maxDropRad) {
        const s = maxDropRad / curRad;
        body.setTranslation({ x: curPos.x * s, y: curPos.y, z: curPos.z * s }, true);
      }

      body.setGravityScale(1, true);
      body.wakeUp();
      body.setLinvel(
        {
          x: ((i % 3) - 1) * 0.08,
          y: -2.5,
          z: (((i + 1) % 3) - 1) * 0.08,
        },
        true
      );
    }
  }, [hasDropped, mountedCount]);

  useEffect(() => {
    return () => {
      if (submergedVolumeMapRef?.current) {
        delete submergedVolumeMapRef.current[item.id];
      }
    };
  }, [item.id, submergedVolumeMapRef]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh || mountedCount === 0) return;

    const dt = Math.min(delta, 0.033);
    const surfaceY = liquidSurfaceYRef.current;
    const hasLiquid = surfaceY > BOWL_INNER_FLOOR_Y + 0.02;
    const t = state.clock.elapsedTime;
    const mode = item.physics.buoyancyMode || 'float';
    let groupSubmergedVolume = 0;

    for (let i = 0; i < maxInstances; i += 1) {
      const body = bodiesRef.current[i];
      if (i >= mountedCount || !body) {
        dummy.position.set(0, -20, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const isActiveSlot = i < clampedCount;
      const targetSlotScale = isActiveSlot ? 1 : 0;
      const curSlotScale = scaleRef.current[i] ?? (isActiveSlot ? 0.05 : 1);
      const nextSlotScale = curSlotScale + (targetSlotScale - curSlotScale) * Math.min(1, dt * 14);
      scaleRef.current[i] = nextSlotScale;

      const anchor = anchors[i];
      const collider = body.collider(0);

      // Completely bypass levitation hover code when hasDropped === true
      if (!hasDropped) {
        if (releasedRef.current[i]) {
          releasedRef.current[i] = false;
        }
        if (collider && !collider.isSensor()) {
          collider.setSensor(true);
        }
        body.setGravityScale(0, true);

        const bobY = Math.sin(t * 1.9 + anchor.phase) * 0.04;
        const driftX = Math.cos(t * 1.1 + anchor.phase) * 0.025;
        const driftZ = Math.sin(t * 1.2 + anchor.phase) * 0.025;
        const targetX = anchor.x + driftX;
        const targetY = Math.min(MAX_HOVER_Y + 0.04, anchor.y + bobY);
        const targetZ = anchor.z + driftZ;

        const curPos = body.translation();
        const lerpF = Math.min(1, dt * 7.5);
        body.setTranslation(
          {
            x: curPos.x + (targetX - curPos.x) * lerpF,
            y: curPos.y + (targetY - curPos.y) * lerpF,
            z: curPos.z + (targetZ - curPos.z) * lerpF,
          },
          true
        );
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        body.setAngvel({ x: 0, y: 0, z: 0 }, true);

        eulerHelper.set(
          anchor.initialRot[0] + t * anchor.spinSpeed * 0.4,
          anchor.initialRot[1] + t * anchor.spinSpeed * 0.65,
          anchor.initialRot[2] + t * anchor.spinSpeed * 0.3
        );
        quatHelper.setFromEuler(eulerHelper);
        body.setRotation(
          { x: quatHelper.x, y: quatHelper.y, z: quatHelper.z, w: quatHelper.w },
          true
        );

        const finalPos = body.translation();
        const grainJitter = isPowder ? 0.72 + ((i * 37) % 10) * 0.06 : 1;
        dummy.position.set(finalPos.x, finalPos.y, finalPos.z);
        dummy.quaternion.copy(quatHelper);
        dummy.scale.setScalar(Math.max(0.001, nextSlotScale * grainJitter));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // STAGE 2: Ensure body was released with gravityScale=1 and linvel.y=-2.5
      if (!releasedRef.current[i]) {
        releasedRef.current[i] = true;
        if (collider && collider.isSensor()) {
          collider.setSensor(false);
        }
        const curPos = body.translation();
        const maxDropRad = BOWL_BOTTOM_RADIUS * 0.85;
        const curRad = Math.hypot(curPos.x, curPos.z);
        if (curRad > maxDropRad) {
          const s = maxDropRad / curRad;
          body.setTranslation({ x: curPos.x * s, y: curPos.y, z: curPos.z * s }, true);
        }
        body.setGravityScale(1, true);
        body.wakeUp();
        body.setLinvel(
          {
            x: ((i % 3) - 1) * 0.08,
            y: -2.5,
            z: (((i + 1) % 3) - 1) * 0.08,
          },
          true
        );
      }

      let pos = body.translation();
      const rot = body.rotation();

      if (
        !Number.isFinite(pos.x) ||
        !Number.isFinite(pos.y) ||
        !Number.isFinite(pos.z) ||
        !Number.isFinite(rot.x)
      ) {
        dummy.position.set(0, -20, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      let vel = body.linvel();
      // Keep gravity awake if body is above liquid surface (or above rim when dry)
      const upperAirThreshold = hasLiquid ? surfaceY + 0.14 : BOWL_RIM_Y - 0.15;
      if (pos.y > upperAirThreshold && vel.y > -0.15) {
        if (collider && collider.isSensor()) collider.setSensor(false);
        body.setGravityScale(1, true);
        body.wakeUp();
        if (Math.abs(vel.y) < 0.05) {
          body.setLinvel({ x: vel.x, y: -1.4, z: vel.z }, true);
          vel = body.linvel();
        }
      }

      if (pos.y < minY) {
        body.setTranslation({ x: pos.x, y: minY, z: pos.z }, true);
        if (vel.y < 0) {
          body.setLinvel(clampVelocity({ x: vel.x * 0.85, y: 0, z: vel.z * 0.85 }), true);
        }
        pos = body.translation();
        vel = body.linvel();
      } else if (vel.y < -6 || !Number.isFinite(vel.y) || !Number.isFinite(vel.x) || !Number.isFinite(vel.z)) {
        body.setLinvel(clampVelocity(vel), true);
        vel = body.linvel();
      }

      // Strict radial containment inside tapered glass inner wall
      pos = enforceBowlRadialContainment(body, pos, vel);

      // Archimedes displacement tracking + concentric splash ripple detection
      if (hasLiquid && isActiveSlot && pos.y <= surfaceY + 0.02) {
        groupSubmergedVolume += volumeWeight;
        if (!submergedFlagsRef.current[i] && vel.y < -0.45) {
          submergedFlagsRef.current[i] = true;
          if (splashRipplesRef?.current && splashRipplesRef.current.length < 16) {
            splashRipplesRef.current.push({
              x: pos.x,
              z: pos.z,
              startTime: t,
              strength: Math.min(1.2, Math.abs(vel.y) / 3.0),
            });
          }
        }
      } else {
        submergedFlagsRef.current[i] = false;
      }

      // Clamp resting height of floating items so none ever rise above liquidSurfaceY
      if (hasLiquid && mode === 'float' && pos.y > surfaceY + 0.03 && vel.y > 0) {
        body.setLinvel(clampVelocity({ x: vel.x, y: 0, z: vel.z }), true);
        vel = body.linvel();
      }

      if (hasLiquid && (pos.y < surfaceY + 0.02 || mode === 'top-glaze')) {
        const safeVel = clampVelocity(body.linvel());
        const ang = body.angvel();
        const depth = Math.max(0, Math.min(0.6, surfaceY - pos.y));

        if (mode === 'float') {
          const upwardDv = (9.81 * 1.12 + depth * 22) * dt;
          body.setLinvel(
            clampVelocity({
              x: safeVel.x * 0.92 + Math.cos(t * 1.3 + i) * 0.01,
              y: (safeVel.y + upwardDv) * 0.85,
              z: safeVel.z * 0.92 + Math.sin(t * 1.1 + i) * 0.01,
            }),
            true
          );
          body.setAngvel(
            {
              x: (Number.isFinite(ang.x) ? ang.x : 0) * 0.86,
              y: (Number.isFinite(ang.y) ? ang.y : 0) * 0.88,
              z: (Number.isFinite(ang.z) ? ang.z : 0) * 0.86,
            },
            true
          );
        } else if (mode === 'top-glaze' && pos.y < surfaceY + 0.04) {
          // Honey droplets rest gently as viscous amber beads atop the meniscus/top layer
          const upwardDv = (9.81 * 1.06 + depth * 18) * dt;
          body.setLinvel(
            clampVelocity({
              x: safeVel.x * 0.88,
              y: (safeVel.y + upwardDv) * 0.82,
              z: safeVel.z * 0.88,
            }),
            true
          );
        } else if (mode === 'sink') {
          const partialBuoyancyDv = 9.81 * 0.34 * dt;
          body.setLinvel(
            clampVelocity(
              {
                x: safeVel.x * 0.9,
                y: (safeVel.y + partialBuoyancyDv) * 0.9,
                z: safeVel.z * 0.9,
              },
              -1.6
            ),
            true
          );
          body.setAngvel(
            {
              x: (Number.isFinite(ang.x) ? ang.x : 0) * 0.88,
              y: (Number.isFinite(ang.y) ? ang.y : 0) * 0.88,
              z: (Number.isFinite(ang.z) ? ang.z : 0) * 0.88,
            },
            true
          );
        } else if (mode === 'dissolve') {
          dissolveRef.current[i] = Math.max(0.01, (dissolveRef.current[i] ?? 1) - dt * 0.9);
          const swirlX = -pos.z * 0.35;
          const swirlZ = pos.x * 0.35;
          body.setLinvel(
            clampVelocity({
              x: (safeVel.x + swirlX * dt) * 0.86,
              y: (safeVel.y + 9.81 * 0.92 * dt) * 0.85,
              z: (safeVel.z + swirlZ * dt) * 0.86,
            }),
            true
          );
        }
      } else if (mode === 'dissolve') {
        dissolveRef.current[i] = Math.min(1, (dissolveRef.current[i] ?? 1) + dt * 1.8);
      }

      const finalPos = body.translation();
      const rawScale = mode === 'dissolve' ? (dissolveRef.current[i] ?? 1) : 1;
      const grainJitter = isPowder ? 0.72 + ((i * 37) % 10) * 0.06 : 1;
      const scaleVal = Math.max(0.001, Math.min(1.35, rawScale * grainJitter * nextSlotScale));
      dummy.position.set(finalPos.x, finalPos.y, finalPos.z);
      dummy.quaternion.set(rot.x, rot.y, rot.z, rot.w);
      dummy.scale.setScalar(scaleVal);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    if (submergedVolumeMapRef?.current) {
      submergedVolumeMapRef.current[item.id] = hasDropped ? groupSubmergedVolume : 0;
    }

    mesh.instanceMatrix.needsUpdate = true;
  });

  if (mountedCount === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[asset.geometry, asset.material, maxInstances]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      {Array.from({ length: mountedCount }).map((_, idx) => {
        const anchor = anchors[idx];
        return (
          <RigidBody
            key={`${item.id}-${idx}`}
            ref={(el) => {
              bodiesRef.current[idx] = el;
            }}
            colliders={false}
            ccd
            gravityScale={1}
            position={[anchor.x, anchor.y, anchor.z]}
            rotation={anchor.initialRot}
            restitution={isPowder ? 0.04 : 0.15}
            friction={isPowder ? 0.9 : isPeanutButter ? 0.92 : 0.62}
            linearDamping={isPowder ? 1.4 : 0.8}
            angularDamping={0.8}
          >
            <BallCollider
              args={[safeColliderRadius]}
              density={isPeanutButter ? 2.6 : 1.0}
            />
          </RigidBody>
        );
      })}
    </group>
  );
}

/**
 * Two-Stage Individual Sculpted 3D Food Piece (Fruits, Nuts, Seeds, Peanut Butter).
 */
/**
 * Individual sculpted 3D food piece (Banana coins, Apple wedges) with external mesh sync
 * and static collider props so Rapier never tears down or sleeps colliders on drop.
 */
function SculptedFoodPiece({
  item,
  idx,
  isExiting,
  liquidSurfaceYRef,
  submergedVolumeMapRef,
  splashRipplesRef,
  hasDropped,
}) {
  const asset = useMemo(
    () => getFoodAsset(item.physics.shape, item.physics.color),
    [item.physics.shape, item.physics.color]
  );
  const bodyRef = useRef(null);
  const meshRef = useRef(null);
  const releasedRef = useRef(false);
  const wasSubmergedRef = useRef(false);
  const scaleRef = useRef(0.05);
  const quatHelper = useMemo(() => new THREE.Quaternion(), []);
  const eulerHelper = useMemo(() => new THREE.Euler(), []);

  const anchor = useMemo(() => getSuspendedAnchor(item, idx), [item, idx]);
  const safeColliderRadius = asset.colliderRadius * 0.85;
  const minY = BOWL_INNER_FLOOR_Y + safeColliderRadius * 0.75;
  const pieceKey = `${item.id}-${idx}`;
  const volumeWeight = getParticleVolumeWeight(item.physics.shape);

  useEffect(() => {
    return () => {
      if (submergedVolumeMapRef?.current) {
        delete submergedVolumeMapRef.current[pieceKey];
      }
    };
  }, [pieceKey, submergedVolumeMapRef]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!hasDropped) {
      releasedRef.current = false;
      wasSubmergedRef.current = false;
      if (submergedVolumeMapRef?.current) {
        submergedVolumeMapRef.current[pieceKey] = 0;
      }
      return;
    }

    if (!body || isExiting) return;
    releasedRef.current = true;
    const collider = body.collider(0);
    if (collider) collider.setSensor(false);

    const curPos = body.translation();
    const maxDropRad = BOWL_BOTTOM_RADIUS * 0.85;
    const curRad = Math.hypot(curPos.x, curPos.z);
    if (curRad > maxDropRad) {
      const s = maxDropRad / curRad;
      body.setTranslation({ x: curPos.x * s, y: curPos.y, z: curPos.z * s }, true);
    }

    body.setGravityScale(1, true);
    body.wakeUp();
    body.setLinvel(
      {
        x: ((idx % 3) - 1) * 0.08,
        y: -2.5,
        z: (((idx + 1) % 3) - 1) * 0.08,
      },
      true
    );
  }, [hasDropped, isExiting, idx]);

  useFrame((state, delta) => {
    const body = bodyRef.current;
    const mesh = meshRef.current;
    if (!body) return;

    const dt = Math.min(delta, 0.033);
    const t = state.clock.elapsedTime;

    const targetScale = isExiting ? 0 : 1;
    scaleRef.current += (targetScale - scaleRef.current) * Math.min(1, dt * 14);
    if (mesh) {
      mesh.scale.setScalar(Math.max(0.001, scaleRef.current));
    }

    const collider = body.collider(0);

    // Completely bypass levitation hover code when hasDropped === true
    if (!hasDropped || isExiting) {
      if (releasedRef.current) {
        releasedRef.current = false;
      }
      if (collider && !collider.isSensor()) {
        collider.setSensor(true);
      }
      body.setGravityScale(0, true);

      const bobY = Math.sin(t * 1.9 + anchor.phase) * 0.045;
      const driftX = Math.cos(t * 1.15 + anchor.phase) * 0.025;
      const driftZ = Math.sin(t * 1.25 + anchor.phase) * 0.025;
      const clampedY = Math.min(MAX_HOVER_Y + 0.045, anchor.y + bobY);
      const curPos = body.translation();
      const lerpF = Math.min(1, dt * 7.5);
      body.setTranslation(
        {
          x: curPos.x + (anchor.x + driftX - curPos.x) * lerpF,
          y: curPos.y + (clampedY - curPos.y) * lerpF,
          z: curPos.z + (anchor.z + driftZ - curPos.z) * lerpF,
        },
        true
      );
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);

      eulerHelper.set(
        anchor.initialRot[0] + t * anchor.spinSpeed * 0.4,
        anchor.initialRot[1] + t * anchor.spinSpeed * 0.65,
        anchor.initialRot[2] + t * anchor.spinSpeed * 0.3
      );
      quatHelper.setFromEuler(eulerHelper);
      body.setRotation(
        { x: quatHelper.x, y: quatHelper.y, z: quatHelper.z, w: quatHelper.w },
        true
      );

      if (mesh) {
        const p = body.translation();
        mesh.position.set(p.x, p.y, p.z);
        mesh.quaternion.copy(quatHelper);
      }
      return;
    }

    if (!releasedRef.current) {
      releasedRef.current = true;
      if (collider && collider.isSensor()) {
        collider.setSensor(false);
      }
      const curPos = body.translation();
      const maxDropRad = BOWL_BOTTOM_RADIUS * 0.85;
      const curRad = Math.hypot(curPos.x, curPos.z);
      if (curRad > maxDropRad) {
        const s = maxDropRad / curRad;
        body.setTranslation({ x: curPos.x * s, y: curPos.y, z: curPos.z * s }, true);
      }
      body.setGravityScale(1, true);
      body.wakeUp();
      body.setLinvel(
        {
          x: ((idx % 3) - 1) * 0.08,
          y: -2.5,
          z: (((idx + 1) % 3) - 1) * 0.08,
        },
        true
      );
    }

    let pos = body.translation();
    let vel = body.linvel();
    const surfaceY = liquidSurfaceYRef.current;
    const hasLiquid = surfaceY > BOWL_INNER_FLOOR_Y + 0.02;
    const mode = item.physics.buoyancyMode || 'float';

    const upperAirThreshold = hasLiquid ? surfaceY + 0.14 : BOWL_RIM_Y - 0.15;
    if (pos.y > upperAirThreshold && vel.y > -0.15) {
      if (collider && collider.isSensor()) collider.setSensor(false);
      body.setGravityScale(1, true);
      body.wakeUp();
      if (Math.abs(vel.y) < 0.05) {
        body.setLinvel({ x: vel.x, y: -1.8, z: vel.z }, true);
        vel = body.linvel();
      }
    }

    // Clamp floating fruits strictly at or below liquidSurfaceY
    if (hasLiquid && mode === 'float' && pos.y > surfaceY + 0.03 && vel.y > 0) {
      body.setLinvel(clampVelocity({ x: vel.x, y: 0, z: vel.z }), true);
      vel = body.linvel();
    }

    if (pos.y < minY) {
      body.setTranslation({ x: pos.x, y: minY, z: pos.z }, true);
      if (vel.y < 0) {
        body.setLinvel(clampVelocity({ x: vel.x * 0.85, y: 0, z: vel.z * 0.85 }), true);
      }
      pos = body.translation();
      vel = body.linvel();
    } else if (vel.y < -6 || !Number.isFinite(vel.y) || !Number.isFinite(vel.x) || !Number.isFinite(vel.z)) {
      body.setLinvel(clampVelocity(vel), true);
      vel = body.linvel();
    }

    pos = enforceBowlRadialContainment(body, pos, vel);

    // Archimedes displacement + concentric splash ripples
    if (hasLiquid && !isExiting && Number.isFinite(pos.y) && pos.y <= surfaceY + 0.02) {
      if (submergedVolumeMapRef?.current) {
        submergedVolumeMapRef.current[pieceKey] = volumeWeight;
      }
      if (!wasSubmergedRef.current && vel.y < -0.45) {
        wasSubmergedRef.current = true;
        if (splashRipplesRef?.current && splashRipplesRef.current.length < 16) {
          splashRipplesRef.current.push({
            x: pos.x,
            z: pos.z,
            startTime: t,
            strength: Math.min(1.25, Math.abs(vel.y) / 2.8),
          });
        }
      }
    } else {
      wasSubmergedRef.current = false;
      if (submergedVolumeMapRef?.current) {
        submergedVolumeMapRef.current[pieceKey] = 0;
      }
    }

    if (hasLiquid && Number.isFinite(pos.y) && pos.y < surfaceY + 0.02) {
      const safeVel = clampVelocity(body.linvel());
      const ang = body.angvel();
      const depth = Math.max(0, Math.min(0.6, surfaceY - pos.y));

      if (mode === 'float') {
        const upwardDv = (9.81 * 1.15 + depth * 24) * dt;
        body.setLinvel(
          clampVelocity({
            x: safeVel.x * 0.92 + Math.cos(t * 1.4 + idx) * 0.01,
            y: (safeVel.y + upwardDv) * 0.85,
            z: safeVel.z * 0.92 + Math.sin(t * 1.2 + idx) * 0.01,
          }),
          true
        );
        body.setAngvel(
          {
            x: (Number.isFinite(ang.x) ? ang.x : 0) * 0.86,
            y: (Number.isFinite(ang.y) ? ang.y : 0) * 0.88,
            z: (Number.isFinite(ang.z) ? ang.z : 0) * 0.86,
          },
          true
        );
      } else if (mode === 'sink') {
        const partialBuoyancyDv = 9.81 * 0.34 * dt;
        body.setLinvel(
          clampVelocity(
            {
              x: safeVel.x * 0.9,
              y: (safeVel.y + partialBuoyancyDv) * 0.9,
              z: safeVel.z * 0.9,
            },
            -1.6
          ),
          true
        );
        body.setAngvel(
          {
            x: (Number.isFinite(ang.x) ? ang.x : 0) * 0.88,
            y: (Number.isFinite(ang.y) ? ang.y : 0) * 0.88,
            z: (Number.isFinite(ang.z) ? ang.z : 0) * 0.88,
          },
          true
        );
      }
    }

    // Sync external mesh position & quaternion directly from Rapier rigid body
    if (mesh) {
      const p = body.translation();
      const r = body.rotation();
      mesh.position.set(p.x, p.y, p.z);
      mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
  });

  return (
    <group>
      <RigidBody
        ref={bodyRef}
        colliders={false}
        ccd
        gravityScale={1}
        position={[anchor.x, anchor.y, anchor.z]}
        rotation={anchor.initialRot}
        restitution={0.15}
        friction={0.62}
        linearDamping={0.8}
        angularDamping={0.8}
      >
        <BallCollider args={[safeColliderRadius]} />
      </RigidBody>

      <mesh
        ref={meshRef}
        geometry={asset.geometry}
        material={asset.material}
        position={[anchor.x, anchor.y, anchor.z]}
        rotation={anchor.initialRot}
        castShadow
        receiveShadow
      />
    </group>
  );
}

/**
 * Wrapper for sculpted food category items supporting smooth 240ms shrink-out on removal.
 */
function SculptedFoodGroup({
  item,
  count,
  liquidSurfaceYRef,
  submergedVolumeMapRef,
  splashRipplesRef,
  hasDropped,
}) {
  const [mountedCount, setMountedCount] = useState(count);

  useEffect(() => {
    if (count >= mountedCount) {
      setMountedCount(count);
      return undefined;
    }
    const timer = setTimeout(() => {
      setMountedCount(count);
    }, 240);
    return () => clearTimeout(timer);
  }, [count, mountedCount]);

  if (mountedCount === 0) return null;

  return (
    <group>
      {Array.from({ length: mountedCount }).map((_, idx) => (
        <SculptedFoodPiece
          key={`${item.id}-${idx}`}
          item={item}
          idx={idx}
          isExiting={idx >= count}
          liquidSurfaceYRef={liquidSurfaceYRef}
          submergedVolumeMapRef={submergedVolumeMapRef}
          splashRipplesRef={splashRipplesRef}
          hasDropped={hasDropped}
        />
      ))}
    </group>
  );
}

/**
 * Optical camera frustum docking & wide-tabletop-to-centered-builder transition.
 */
function CameraDockRig({ dockProgressRef, storyProgressRef, dropPhase, isOrbitingRef }) {
  const { camera, size } = useThree();
  const smoothedDockRef = useRef(0);
  const smoothedStoryRef = useRef(0);
  const smoothedDropZoomRef = useRef(0);
  const prevInStoryRef = useRef(true);

  useEffect(() => {
    const cam = camera;
    const isDesktop = size.width >= 1024;
    const aspect = size.width / Math.max(1, size.height);
    const storyP = storyProgressRef?.current ?? 1;
    const camT = THREE.MathUtils.smoothstep(storyP, 0.75, 1.0);

    if (isDesktop) {
      cam.fov = THREE.MathUtils.lerp(43, 40, camT);
      cam.position.set(
        0,
        THREE.MathUtils.lerp(3.85, 3.15, camT),
        THREE.MathUtils.lerp(8.6, 6.85, camT)
      );
    } else {
      const mobileDist = aspect < 0.7 ? 8.6 : 7.4;
      cam.fov = THREE.MathUtils.lerp(44, 42, camT);
      cam.position.set(
        0,
        THREE.MathUtils.lerp(3.95, 3.3, camT),
        THREE.MathUtils.lerp(mobileDist + 1.35, mobileDist, camT)
      );
    }
    cam.updateProjectionMatrix();

    return () => {
      cam.clearViewOffset();
    };
  }, [camera, size.width, size.height, storyProgressRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const targetDock = dockProgressRef?.current ?? 0;
    const targetStory = storyProgressRef?.current ?? 1;

    smoothedDockRef.current += (targetDock - smoothedDockRef.current) * Math.min(1, dt * 10);
    smoothedStoryRef.current += (targetStory - smoothedStoryRef.current) * Math.min(1, dt * 8);

    const isDesktop = size.width >= 1024;
    const aspect = size.width / Math.max(1, size.height);
    const mobileDist = aspect < 0.7 ? 8.6 : 7.4;

    const camT = THREE.MathUtils.smoothstep(smoothedStoryRef.current, 0.75, 1.0);
    const inStory = smoothedStoryRef.current < 0.996;

    if (!isOrbitingRef?.current && (inStory || prevInStoryRef.current)) {
      const wideY = isDesktop ? 3.85 : 3.95;
      const builderY = isDesktop ? 3.15 : 3.3;
      const wideZ = isDesktop ? 8.6 : mobileDist + 1.35;
      const builderZ = isDesktop ? 6.85 : mobileDist;
      const posLerp = Math.min(1, dt * 8);

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, 0, posLerp);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, THREE.MathUtils.lerp(wideY, builderY, camT), posLerp);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, THREE.MathUtils.lerp(wideZ, builderZ, camT), posLerp);
    }
    prevInStoryRef.current = inStory;

    // Subtle camera push-in emphasis during & after drop
    const targetZoom = dropPhase === 'dropping' || dropPhase === 'landed' ? 1 : 0;
    smoothedDropZoomRef.current += (targetZoom - smoothedDropZoomRef.current) * Math.min(1, dt * 4.2);

    const wideFov = isDesktop ? 43 : 44;
    const builderFov = isDesktop ? 40 : 42;
    const baseFov = THREE.MathUtils.lerp(wideFov, builderFov, camT);
    const targetFov = baseFov - smoothedDropZoomRef.current * 4.8;
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    const p = smoothedDockRef.current;
    const w = size.width;
    const h = size.height;
    if (w <= 0 || h <= 0) return;

    if (p < 0.002 && smoothedDropZoomRef.current < 0.002) {
      camera.clearViewOffset();
      return;
    }

    if (w >= 1024) {
      const shiftX = p * w * 0.22;
      const shiftY = -p * h * 0.02 + smoothedDropZoomRef.current * h * 0.04;
      camera.setViewOffset(w, h, shiftX, shiftY, w, h);
    } else {
      const shiftY = p * h * 0.2 + smoothedDropZoomRef.current * h * 0.03;
      camera.setViewOffset(w, h, 0, shiftY, w, h);
    }
  });

  return null;
}

function InteractiveStage({
  activeItems,
  amounts,
  isOrbitingRef,
  dropPulseKey,
  hasDropped,
  storyProgressRef,
}) {
  const stageRef = useRef(null);
  const liquidSurfaceYRef = useRef(0);
  const submergedVolumeMapRef = useRef({});
  const splashRipplesRef = useRef([]);
  const bounceEnergyRef = useRef(0);

  useEffect(() => {
    if (!hasDropped) {
      submergedVolumeMapRef.current = {};
    }
  }, [hasDropped]);

  useEffect(() => {
    if (dropPulseKey > 0) {
      bounceEnergyRef.current = 1;
    }
  }, [dropPulseKey]);

  useFrame((state, delta) => {
    if (!stageRef.current) return;
    const dt = Math.min(delta, 0.05);

    const targetRotY = isOrbitingRef.current ? 0 : state.pointer.x * 0.14;
    const targetRotX = isOrbitingRef.current ? 0 : -state.pointer.y * 0.06;
    const lerpAmt = Math.min(1, dt * 4.5);
    stageRef.current.rotation.y += (targetRotY - stageRef.current.rotation.y) * lerpAmt;
    stageRef.current.rotation.x += (targetRotX - stageRef.current.rotation.x) * lerpAmt;

    if (bounceEnergyRef.current > 0.005) {
      bounceEnergyRef.current *= Math.pow(0.06, dt);
      const wave = Math.sin((1 - bounceEnergyRef.current) * Math.PI * 3.5);
      const squash = bounceEnergyRef.current * wave * 0.042;
      stageRef.current.scale.set(1 + squash, 1 - squash * 1.15, 1 + squash);
    } else if (stageRef.current.scale.x !== 1) {
      stageRef.current.scale.set(1, 1, 1);
    }
  });

  return (
    <group ref={stageRef} position={[0, -0.78, 0]}>
      <Physics gravity={[0, -9.81, 0]} timeStep={1 / 60}>
        <GlassBowl storyProgressRef={storyProgressRef} />

        {INGREDIENTS.map((item) => {
          const amount = amounts[item.id] || 0;
          if (item.physics.kind === 'liquid') return null;

          const count = amount > 0 ? getTargetParticleCount(item, amount) : 0;

          if (INSTANCED_SHAPES.has(item.physics.shape)) {
            return (
              <InstancedFoodGroup
                key={item.id}
                item={item}
                count={count}
                liquidSurfaceYRef={liquidSurfaceYRef}
                submergedVolumeMapRef={submergedVolumeMapRef}
                splashRipplesRef={splashRipplesRef}
                hasDropped={hasDropped}
              />
            );
          }

          return (
            <SculptedFoodGroup
              key={item.id}
              item={item}
              count={count}
              liquidSurfaceYRef={liquidSurfaceYRef}
              submergedVolumeMapRef={submergedVolumeMapRef}
              splashRipplesRef={splashRipplesRef}
              hasDropped={hasDropped}
            />
          );
        })}
      </Physics>

      <Liquid3D
        activeItems={activeItems}
        hasDropped={hasDropped}
        liquidSurfaceYRef={liquidSurfaceYRef}
        submergedVolumeMapRef={submergedVolumeMapRef}
        splashRipplesRef={splashRipplesRef}
      />

      <StudioEnvironmentProps storyProgressRef={storyProgressRef} />

      <ContactShadows
        position={[0, -0.02, 0]}
        opacity={0.55}
        scale={14}
        blur={2.6}
        far={3.4}
        resolution={512}
        color="#1C0F06"
      />
    </group>
  );
}

/**
 * Soft diffused Washi-paper scroll daylight key + warm cedar ground bounce.
 */
function SumieScrollLightingRig() {
  return (
    <>
      <ambientLight intensity={0.62} color="#F3E5D0" />
      <hemisphereLight args={['#FAF2E6', '#4E3321', 0.65]} />

      {/* Warm Natural Key Spotlight casting soft tabletop shadows */}
      <spotLight
        position={[0.8, 6.8, 2.1]}
        angle={0.54}
        penumbra={0.86}
        intensity={2.5}
        color="#FFF4E0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0005}
      />

      {/* Pale-Ivory Moon & Sky Back Rim Fill */}
      <directionalLight position={[4.5, 4.4, -3.5]} intensity={0.72} color="#F8F2E8" />
    </>
  );
}

export function BowlScene3D({
  amounts,
  activeItems,
  dockProgressRef,
  storyProgressRef,
  dropPhase = 'suspended',
}) {
  const isOrbitingRef = useRef(false);
  const prevTotalRef = useRef(0);
  const dropPulseRef = useRef(0);
  const prevPhaseRef = useRef(dropPhase);
  const hasDropped = dropPhase === 'dropping' || dropPhase === 'landed';

  const currentTotal = useMemo(
    () => Object.values(amounts).reduce((sum, val) => sum + (val || 0), 0),
    [amounts]
  );

  if (currentTotal > prevTotalRef.current) {
    dropPulseRef.current += 1;
  }
  prevTotalRef.current = currentTotal;

  if (dropPhase === 'dropping' && prevPhaseRef.current !== 'dropping') {
    dropPulseRef.current += 1;
  }
  prevPhaseRef.current = dropPhase;

  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 3.85, 8.6], fov: 43, near: 0.1, far: 45 }}
        gl={{ antialias: true, alpha: false, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <color attach="background" args={['#E5CEB2']} />
        <fog attach="fog" args={['#EAD8C1', 12, 34]} />

        <CameraDockRig
          dockProgressRef={dockProgressRef}
          storyProgressRef={storyProgressRef}
          dropPhase={dropPhase}
          isOrbitingRef={isOrbitingRef}
        />

        <SumieScrollLightingRig />

        <Environment resolution={256} frames={1}>
          <group rotation={[-Math.PI / 3, 0, 1]}>
            <Lightformer
              form="rect"
              intensity={2.5}
              color="#FFF4E0"
              scale={[8, 4, 1]}
              position={[0, 6, -2]}
            />
            <Lightformer
              form="circle"
              intensity={1.7}
              color="#F8F2E8"
              scale={[4, 4, 1]}
              position={[5, 3, -2]}
            />
            <Lightformer
              form="rect"
              intensity={1.3}
              color="#F7DFD8"
              scale={[5, 3, 1]}
              position={[-5, 3, 1]}
            />
            <Lightformer
              form="ring"
              intensity={0.7}
              color="#4E3321"
              scale={[12, 12, 1]}
              position={[0, -4, 0]}
            />
          </group>
        </Environment>

        <Suspense fallback={null}>
          <InteractiveStage
            activeItems={activeItems}
            amounts={amounts}
            isOrbitingRef={isOrbitingRef}
            dropPulseKey={dropPulseRef.current}
            hasDropped={hasDropped}
            storyProgressRef={storyProgressRef}
          />
        </Suspense>

        <OrbitControls
          makeDefault
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          minPolarAngle={0.15}
          maxPolarAngle={Math.PI / 2 - 0.08}
          target={[0, 0.36, 0]}
          onStart={() => {
            isOrbitingRef.current = true;
          }}
          onEnd={() => {
            isOrbitingRef.current = false;
          }}
        />
      </Canvas>
    </div>
  );
}
