import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getFoodAsset } from '../three/foodAssets';
import { SumieBackdrop } from './SumieBackdrop';

/**
 * Compute smooth scroll-driven vertical drop with power3.out fall and gentle damped spring bounce.
 * Fully reversible on scroll-up.
 */
export function computeDropMotion(progress, startP, endP, dropHeight = 4.5) {
  if (progress <= startP) {
    return { yOffset: dropHeight, visible: false, shadowOpacity: 0, shadowScale: 0.3 };
  }
  const t = Math.min(1, Math.max(0, (progress - startP) / (endP - startP)));

  let yOffset = 0;
  if (t < 0.72) {
    const fallT = t / 0.72;
    const eased = 1 - Math.pow(1 - fallT, 3);
    yOffset = dropHeight * (1 - eased);
  } else {
    const bounceT = (t - 0.72) / 0.28;
    yOffset = Math.abs(Math.sin(bounceT * Math.PI)) * Math.exp(-bounceT * 2.8) * 0.24;
  }

  const fade = Math.min(1, t / 0.16);
  const shadowOpacity = fade * Math.max(0.08, 1 - yOffset / (dropHeight * 0.65));
  const shadowScale = 0.45 + 0.55 * Math.max(0, 1 - yOffset / dropHeight);

  return { yOffset, visible: t > 0.005, shadowOpacity, shadowScale };
}

/**
 * Procedural Japanese dark cedar / toasted hinoki wood CanvasTexture
 * with fine straight grain (#3B2618 to #4E3321) and satin lacquer finish maps.
 */
function createJapaneseCedarTextures() {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');

  const baseG = ctx.createLinearGradient(0, 0, size, size);
  baseG.addColorStop(0, '#3B2618');
  baseG.addColorStop(0.5, '#4E3321');
  baseG.addColorStop(1, '#3B2618');
  ctx.fillStyle = baseG;
  ctx.fillRect(0, 0, size, size);

  rctx.fillStyle = '#585858'; // ~0.35 satin lacquer roughness
  rctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const plankCount = 8;
  const plankH = size / plankCount;

  for (let p = 0; p < plankCount; p += 1) {
    const y0 = p * plankH;
    ctx.fillStyle = p % 2 === 0 ? 'rgba(78, 51, 33, 0.24)' : 'rgba(46, 28, 16, 0.28)';
    ctx.fillRect(0, y0, size, plankH);

    // Fine straight Japanese cedar / hinoki grain
    for (let g = 0; g < 86; g += 1) {
      const gy = y0 + ((g + 0.5) / 86) * plankH;
      const isDark = (g + p) % 3 === 0;
      const subtleWave = Math.sin(g * 0.4 + p) * 1.1;

      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(size * 0.33, gy + subtleWave, size * 0.66, gy - subtleWave, size, gy);
      ctx.strokeStyle = isDark ? 'rgba(28, 16, 9, 0.34)' : 'rgba(118, 78, 48, 0.16)';
      ctx.lineWidth = isDark ? 1.4 : 1.0;
      ctx.stroke();

      bctx.beginPath();
      bctx.moveTo(0, gy);
      bctx.lineTo(size, gy);
      bctx.strokeStyle = isDark ? '#6B6B6B' : '#929292';
      bctx.lineWidth = 1.2;
      bctx.stroke();
    }

    if (p > 0) {
      ctx.fillStyle = 'rgba(18, 10, 5, 0.62)';
      ctx.fillRect(0, y0 - 1.2, size, 2.4);
      bctx.fillStyle = '#363636';
      bctx.fillRect(0, y0 - 1.5, size, 3);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rc);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

/**
 * Woven bamboo / natural linen table runner mat texture (#D8CCB8).
 */
function createBambooMatTextures() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#D8CCB8';
  ctx.fillRect(0, 0, size, size);

  // Fine bamboo slat weave & linen threads
  for (let y = 0; y < size; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(165, 148, 120, 0.34)' : 'rgba(245, 238, 224, 0.25)';
    ctx.fillRect(0, y, size, 2.5);
  }
  for (let x = 0; x < size; x += 24) {
    ctx.fillStyle = 'rgba(120, 102, 78, 0.26)';
    ctx.fillRect(x, 0, 2, size);
  }

  // Dark indigo-cedar border trim
  ctx.strokeStyle = '#2B221C';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 6) {
    bctx.fillStyle = y % 12 === 0 ? '#606060' : '#A4A4A4';
    bctx.fillRect(0, y, size, 2.5);
  }
  const bumpMap = new THREE.CanvasTexture(bc);

  return { map, bumpMap };
}

function createSoftGlowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 232, 194, 0.22)');
  g.addColorStop(0.55, 'rgba(217, 170, 96, 0.08)');
  g.addColorStop(1, 'rgba(24, 28, 36, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPropShadowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(18, 10, 4, 0.72)');
  g.addColorStop(0.6, 'rgba(18, 10, 4, 0.32)');
  g.addColorStop(1, 'rgba(18, 10, 4, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCedarTableGeometry() {
  const r = 8.4;
  const pts = [
    new THREE.Vector2(0, -0.58),
    new THREE.Vector2(r - 0.18, -0.58),
    new THREE.Vector2(r - 0.04, -0.52),
    new THREE.Vector2(r, -0.4),
    new THREE.Vector2(r, -0.22),
    new THREE.Vector2(r - 0.05, -0.17),
    new THREE.Vector2(r - 0.18, -0.15),
    new THREE.Vector2(0, -0.15),
  ];
  const geom = new THREE.LatheGeometry(pts, 72);
  geom.computeVertexNormals();
  return geom;
}

function createLacquerCoasterGeometry() {
  const r = 1.38;
  const pts = [
    new THREE.Vector2(0, -0.125),
    new THREE.Vector2(r + 0.04, -0.125),
    new THREE.Vector2(r + 0.06, -0.09),
    new THREE.Vector2(r + 0.04, -0.03),
    new THREE.Vector2(r, -0.01),
    new THREE.Vector2(r - 0.05, -0.005),
    new THREE.Vector2(0, -0.005),
  ];
  const geom = new THREE.LatheGeometry(pts, 64);
  geom.computeVertexNormals();
  return geom;
}

function createJapaneseCarafeGeometry() {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.45, 0),
    new THREE.Vector2(0.48, 0.12),
    new THREE.Vector2(0.43, 0.72),
    new THREE.Vector2(0.31, 1.15),
    new THREE.Vector2(0.28, 1.44),
    new THREE.Vector2(0.31, 1.54),
    new THREE.Vector2(0.28, 1.54),
    new THREE.Vector2(0.25, 1.42),
    new THREE.Vector2(0.28, 1.13),
    new THREE.Vector2(0.4, 0.71),
    new THREE.Vector2(0.43, 0.08),
    new THREE.Vector2(0, 0.08),
  ];
  const geom = new THREE.LatheGeometry(pts, 40);
  geom.computeVertexNormals();
  return geom;
}

function createCeramicHoneyPotGeometry() {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.34, 0.12),
    new THREE.Vector2(0.36, 0.34),
    new THREE.Vector2(0.3, 0.5),
    new THREE.Vector2(0.23, 0.56),
    new THREE.Vector2(0.26, 0.6),
    new THREE.Vector2(0.21, 0.6),
    new THREE.Vector2(0.19, 0.54),
    new THREE.Vector2(0.29, 0.34),
    new THREE.Vector2(0.26, 0.1),
    new THREE.Vector2(0, 0.07),
  ];
  const geom = new THREE.LatheGeometry(pts, 32);
  geom.computeVertexNormals();
  return geom;
}

function createRakuRamekinGeometry() {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.34, 0),
    new THREE.Vector2(0.47, 0.15),
    new THREE.Vector2(0.5, 0.3),
    new THREE.Vector2(0.44, 0.3),
    new THREE.Vector2(0.41, 0.16),
    new THREE.Vector2(0.31, 0.05),
    new THREE.Vector2(0, 0.05),
  ];
  const geom = new THREE.LatheGeometry(pts, 36);
  // Subtle organic hand-thrown Raku rim undulation
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0.2) {
      const ang = Math.atan2(z, x);
      const wave = Math.sin(ang * 3) * 0.012 + Math.cos(ang * 5) * 0.006;
      pos.setY(i, y + wave);
    }
  }
  geom.computeVertexNormals();
  return geom;
}

function createCedarFruitDishGeometry() {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.32, 0),
    new THREE.Vector2(0.5, 0.09),
    new THREE.Vector2(0.54, 0.17),
    new THREE.Vector2(0.49, 0.17),
    new THREE.Vector2(0.44, 0.09),
    new THREE.Vector2(0.3, 0.04),
    new THREE.Vector2(0, 0.04),
  ];
  const geom = new THREE.LatheGeometry(pts, 36);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Traditional Japanese Hinoki / Dark Cedar Tabletop, Woven Bamboo Runner Mat,
 * Japanese Craft Props (Bamboo Carafe, Amber Ceramic Honey Pot + Dipper, Cedar Fruit Dish,
 * Black Raku Ramekin, Carved Spoon on Ceramic Hashioki), and Animated Sumi-e Scroll Backdrop.
 */
export function StudioEnvironmentProps({ storyProgressRef }) {
  const rimGlowRef = useRef(null);

  const carafeGroupRef = useRef(null);
  const carafeShadowRef = useRef(null);
  const honeyJarGroupRef = useRef(null);
  const honeyShadowRef = useRef(null);
  const fruitDishGroupRef = useRef(null);
  const fruitShadowRef = useRef(null);
  const ramekinGroupRef = useRef(null);
  const ramekinShadowRef = useRef(null);
  const spoonGroupRef = useRef(null);
  const spoonShadowRef = useRef(null);

  const smoothedProgressRef = useRef(0);

  const {
    cedarMap,
    cedarRoughness,
    cedarBump,
    matMap,
    matBump,
    glowTex,
    shadowTex,
    tableGeom,
    coasterGeom,
    carafeGeom,
    honeyPotGeom,
    ramekinGeom,
    fruitDishGeom,
    spoonBowlGeom,
    almondAsset,
    walnutAsset,
    oatAsset,
    strawberryAsset,
    blueberryAsset,
    bananaAsset,
  } = useMemo(() => {
    const cedar = createJapaneseCedarTextures();
    const mat = createBambooMatTextures();
    const sBowl = new THREE.SphereGeometry(0.16, 20, 14);
    sBowl.scale(1.35, 0.35, 0.92);

    return {
      cedarMap: cedar.map,
      cedarRoughness: cedar.roughnessMap,
      cedarBump: cedar.bumpMap,
      matMap: mat.map,
      matBump: mat.bumpMap,
      glowTex: createSoftGlowTexture(),
      shadowTex: createPropShadowTexture(),
      tableGeom: createCedarTableGeometry(),
      coasterGeom: createLacquerCoasterGeometry(),
      carafeGeom: createJapaneseCarafeGeometry(),
      honeyPotGeom: createCeramicHoneyPotGeometry(),
      ramekinGeom: createRakuRamekinGeometry(),
      fruitDishGeom: createCedarFruitDishGeometry(),
      spoonBowlGeom: sBowl,
      almondAsset: getFoodAsset('almond'),
      walnutAsset: getFoodAsset('walnut'),
      oatAsset: getFoodAsset('oat-flake'),
      strawberryAsset: getFoodAsset('strawberry'),
      blueberryAsset: getFoodAsset('blueberry'),
      bananaAsset: getFoodAsset('banana'),
    };
  }, []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Scroll-driven sequential prop drops
    const targetP = storyProgressRef?.current ?? 1;
    smoothedProgressRef.current += (targetP - smoothedProgressRef.current) * Math.min(1, dt * 10);
    const p = smoothedProgressRef.current;

    const bowlDrop = computeDropMotion(p, 0.08, 0.22);
    if (rimGlowRef.current) {
      rimGlowRef.current.opacity = 0.72 * bowlDrop.shadowOpacity;
    }

    const carafeDrop = computeDropMotion(p, 0.25, 0.39);
    if (carafeGroupRef.current) {
      carafeGroupRef.current.visible = carafeDrop.visible;
      carafeGroupRef.current.position.y = -0.15 + carafeDrop.yOffset;
    }
    if (carafeShadowRef.current) {
      carafeShadowRef.current.visible = carafeDrop.visible;
      carafeShadowRef.current.scale.setScalar(carafeDrop.shadowScale * 1.25);
      carafeShadowRef.current.material.opacity = carafeDrop.shadowOpacity * 0.72;
    }

    const honeyDrop = computeDropMotion(p, 0.28, 0.42);
    if (honeyJarGroupRef.current) {
      honeyJarGroupRef.current.visible = honeyDrop.visible;
      honeyJarGroupRef.current.position.y = -0.15 + honeyDrop.yOffset;
    }
    if (honeyShadowRef.current) {
      honeyShadowRef.current.visible = honeyDrop.visible;
      honeyShadowRef.current.scale.setScalar(honeyDrop.shadowScale * 0.92);
      honeyShadowRef.current.material.opacity = honeyDrop.shadowOpacity * 0.7;
    }

    const fruitDrop = computeDropMotion(p, 0.44, 0.58);
    if (fruitDishGroupRef.current) {
      fruitDishGroupRef.current.visible = fruitDrop.visible;
      fruitDishGroupRef.current.position.y = -0.15 + fruitDrop.yOffset;
    }
    if (fruitShadowRef.current) {
      fruitShadowRef.current.visible = fruitDrop.visible;
      fruitShadowRef.current.scale.setScalar(fruitDrop.shadowScale * 1.28);
      fruitShadowRef.current.material.opacity = fruitDrop.shadowOpacity * 0.72;
    }

    const ramekinDrop = computeDropMotion(p, 0.62, 0.76);
    if (ramekinGroupRef.current) {
      ramekinGroupRef.current.visible = ramekinDrop.visible;
      ramekinGroupRef.current.position.y = -0.15 + ramekinDrop.yOffset;
    }
    if (ramekinShadowRef.current) {
      ramekinShadowRef.current.visible = ramekinDrop.visible;
      ramekinShadowRef.current.scale.setScalar(ramekinDrop.shadowScale * 1.25);
      ramekinShadowRef.current.material.opacity = ramekinDrop.shadowOpacity * 0.72;
    }

    const spoonDrop = computeDropMotion(p, 0.79, 0.92);
    if (spoonGroupRef.current) {
      spoonGroupRef.current.visible = spoonDrop.visible;
      spoonGroupRef.current.position.y = -0.125 + spoonDrop.yOffset;
    }
    if (spoonShadowRef.current) {
      spoonShadowRef.current.visible = spoonDrop.visible;
      spoonShadowRef.current.scale.set(spoonDrop.shadowScale * 1.4, spoonDrop.shadowScale * 0.65, 1);
      spoonShadowRef.current.material.opacity = spoonDrop.shadowOpacity * 0.62;
    }
  });

  return (
    <group>
      {/* === JAPANESE DARK CEDAR / TOASTED HINOKI WOOD TABLETOP === */}
      <mesh geometry={tableGeom} receiveShadow castShadow>
        <meshStandardMaterial
          map={cedarMap}
          roughnessMap={cedarRoughness}
          bumpMap={cedarBump}
          bumpScale={0.01}
          roughness={0.35}
          metalness={0.05}
        />
      </mesh>

      {/* Subtle Woven Bamboo / Linen Table Runner Mat (#D8CCB8) under Centerpiece */}
      <mesh position={[0, -0.138, 0]} receiveShadow castShadow>
        <boxGeometry args={[3.5, 0.022, 4.9]} />
        <meshStandardMaterial
          map={matMap}
          bumpMap={matBump}
          bumpScale={0.008}
          roughness={0.78}
          metalness={0.02}
        />
      </mesh>

      {/* Soft Lantern Glow on Runner Mat */}
      <mesh position={[0, -0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.5, 5.5]} />
        <meshBasicMaterial ref={rimGlowRef} map={glowTex} transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Sleek Dark Cedar Lacquer Coaster Stand (dai) grounding the Glass Bowl at y = -0.005 */}
      <mesh geometry={coasterGeom} receiveShadow castShadow>
        <meshStandardMaterial
          color="#321F13"
          map={cedarMap}
          roughnessMap={cedarRoughness}
          roughness={0.32}
          metalness={0.06}
        />
      </mesh>

      {/* === ANIMATED TRADITIONAL JAPANESE SUMI-E & WATERCOLOR SCROLL BACKDROP === */}
      <SumieBackdrop />

      {/* === CHAPTER 2 (32%): JAPANESE GLASS & BAMBOO-LID CARAFE + AMBER CERAMIC HONEY POT === */}
      <mesh ref={carafeShadowRef} position={[-2.95, -0.147, -2.05]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={carafeGroupRef} position={[-2.95, -0.15, -2.05]} rotation={[0, 0.35, 0]} visible={false}>
        <mesh position={[0, 0.54, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.42, 0.9, 32]} />
          <meshPhysicalMaterial color="#F8F6F0" roughness={0.28} clearcoat={0.35} />
        </mesh>
        <mesh geometry={carafeGeom} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#E0F2FE"
            transparent
            opacity={0.36}
            roughness={0.22}
            metalness={0.04}
            ior={1.46}
            clearcoat={0.9}
            depthWrite={false}
          />
        </mesh>
        {/* Natural Bamboo Lid Stopper */}
        <mesh position={[0, 1.54, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.27, 0.14, 28]} />
          <meshStandardMaterial color="#C8A878" roughness={0.62} metalness={0.02} />
        </mesh>
        <mesh position={[0, 1.62, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 0.06, 20]} />
          <meshStandardMaterial color="#B08D58" roughness={0.65} />
        </mesh>
      </group>

      {/* Amber Ceramic Honey Pot with Wooden Honey Dipper */}
      <mesh ref={honeyShadowRef} position={[-1.85, -0.147, -1.85]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={honeyJarGroupRef} position={[-1.85, -0.15, -1.85]} rotation={[0, -0.25, 0]} visible={false}>
        {/* Glazed amber ceramic pot */}
        <mesh geometry={honeyPotGeom} castShadow receiveShadow>
          <meshPhysicalMaterial
            color="#B46522"
            roughness={0.26}
            metalness={0.04}
            clearcoat={0.82}
            clearcoatRoughness={0.14}
          />
        </mesh>
        {/* Washi cream ceramic glaze rim collar */}
        <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.235, 0.022, 10, 32]} />
          <meshStandardMaterial color="#E6D5B8" roughness={0.45} />
        </mesh>
        {/* Golden honey pool inside pot */}
        <mesh position={[0, 0.48, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 24]} />
          <meshPhysicalMaterial color="#F59E0B" roughness={0.08} clearcoat={1} />
        </mesh>
        {/* Wooden honey dipper resting inside pot */}
        <group position={[0.04, 0.62, 0.02]} rotation={[0.18, 0.2, -0.32]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.02, 0.024, 0.68, 12]} />
            <meshStandardMaterial color="#9C6B3B" roughness={0.65} />
          </mesh>
          {[-0.18, -0.22, -0.26].map((dy, idx) => (
            <mesh key={idx} position={[0, dy, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.055, 0.015, 8, 16]} />
              <meshStandardMaterial color="#B87A40" roughness={0.5} />
            </mesh>
          ))}
        </group>
      </group>

      {/* === CHAPTER 3 (50%): FRONT-LEFT CEDAR FRUIT DISH WITH FRESH FRUITS === */}
      <mesh ref={fruitShadowRef} position={[-2.45, -0.147, 1.35]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={fruitDishGroupRef} position={[-2.45, -0.15, 1.35]} visible={false}>
        <mesh geometry={fruitDishGeom} castShadow receiveShadow>
          <meshStandardMaterial color="#4E3321" roughness={0.38} metalness={0.05} />
        </mesh>

        {[
          [-0.18, 0.14, 0.1, 0.3, 0.2, 1.25],
          [0.16, 0.14, -0.12, -0.35, 1.1, 1.2],
          [0.02, 0.16, -0.02, 0.15, 2.2, 1.3],
        ].map(([x, y, z, rx, ry, s], idx) => (
          <mesh
            key={`prop-straw-${idx}`}
            position={[x, y, z]}
            rotation={[rx, ry, 0.2]}
            scale={s}
            geometry={strawberryAsset.geometry}
            material={strawberryAsset.material}
            castShadow
          />
        ))}

        {[
          [-0.22, 0.11, -0.14, 1.15],
          [0.24, 0.11, 0.12, 1.1],
          [-0.04, 0.11, 0.25, 1.18],
          [0.08, 0.12, -0.24, 1.08],
        ].map(([x, y, z, s], idx) => (
          <mesh
            key={`prop-blue-${idx}`}
            position={[x, y, z]}
            scale={s}
            geometry={blueberryAsset.geometry}
            material={blueberryAsset.material}
            castShadow
          />
        ))}

        {[
          [0.2, 0.12, 0.24, 0.4, 0.2],
          [-0.25, 0.13, 0.0, -0.3, 0.8],
        ].map(([x, y, z, rx, rz], idx) => (
          <mesh
            key={`prop-ban-${idx}`}
            position={[x, y, z]}
            rotation={[rx, 0.4, rz]}
            scale={0.95}
            geometry={bananaAsset.geometry}
            material={bananaAsset.material}
            castShadow
          />
        ))}
      </group>

      {/* === CHAPTER 4 (68%): BACK-RIGHT BLACK RAKU CERAMIC RAMEKIN WITH NUTS & OATS === */}
      <mesh ref={ramekinShadowRef} position={[2.95, -0.147, -1.85]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={ramekinGroupRef} position={[2.95, -0.15, -1.85]} visible={false}>
        <mesh geometry={ramekinGeom} castShadow receiveShadow>
          <meshStandardMaterial color="#1D1B1E" roughness={0.78} metalness={0.08} />
        </mesh>
        {/* Subtle bronze-iron glaze Raku rim accent */}
        <mesh position={[0, 0.295, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.47, 0.02, 10, 36]} />
          <meshStandardMaterial color="#4A3728" roughness={0.55} metalness={0.18} />
        </mesh>

        {[
          [-0.14, 0.13, 0.08, 0.4, 0.2],
          [0.14, 0.14, -0.1, -0.5, 0.8],
          [0.02, 0.16, 0.15, 0.2, 1.3],
          [-0.1, 0.14, -0.15, -0.3, 2.1],
        ].map(([x, y, z, rx, ry], idx) => (
          <mesh
            key={`prop-almond-${idx}`}
            position={[x, y, z]}
            rotation={[Math.PI / 2 + rx, ry, 0.2]}
            geometry={almondAsset.geometry}
            material={almondAsset.material}
            castShadow
          />
        ))}
        {[
          [0.0, 0.18, 0.0, 0.2, 0.4],
          [-0.18, 0.15, 0.18, -0.3, 1.1],
          [0.18, 0.15, 0.14, 0.3, 2.0],
        ].map(([x, y, z, rx, ry], idx) => (
          <mesh
            key={`prop-walnut-${idx}`}
            position={[x, y, z]}
            rotation={[rx, ry, 0.1]}
            geometry={walnutAsset.geometry}
            material={walnutAsset.material}
            castShadow
          />
        ))}
        {[
          [-0.22, 0.11, -0.05, 0.2],
          [0.2, 0.12, 0.06, 1.1],
          [0.0, 0.12, -0.22, 2.0],
          [-0.04, 0.13, 0.24, 0.7],
          [0.14, 0.11, -0.2, 1.6],
        ].map(([x, y, z, ry], idx) => (
          <mesh
            key={`prop-oat-${idx}`}
            position={[x, y, z]}
            rotation={[0.1, ry, 0.08]}
            geometry={oatAsset.geometry}
            material={oatAsset.material}
            castShadow
          />
        ))}
      </group>

      {/* === CHAPTER 5 (85%): CARVED WOODEN TASTING SPOON ON CERAMIC HASHIOKI === */}
      <mesh ref={spoonShadowRef} position={[2.45, -0.147, 1.05]} rotation={[-Math.PI / 2, 0, -0.68]} visible={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTex} transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={spoonGroupRef} position={[2.22, -0.125, 1.15]} rotation={[0.04, -0.68, 0]} visible={false}>
        {/* Small ceramic spoon rest (hashioki) */}
        <mesh position={[0.38, -0.015, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.14, 0.045, 0.28]} />
          <meshPhysicalMaterial color="#D8CCB8" roughness={0.35} clearcoat={0.45} />
        </mesh>
        {/* Japanese carved wooden tasting spoon */}
        <mesh position={[0, 0.025, 0]} geometry={spoonBowlGeom} castShadow receiveShadow>
          <meshStandardMaterial color="#5A3822" roughness={0.36} metalness={0.04} />
        </mesh>
        <mesh position={[0.58, 0.048, 0]} rotation={[0, 0, Math.PI / 2 - 0.03]} castShadow>
          <cylinderGeometry args={[0.022, 0.032, 0.98, 14]} />
          <meshStandardMaterial color="#5A3822" roughness={0.36} metalness={0.04} />
        </mesh>
      </group>
    </group>
  );
}
