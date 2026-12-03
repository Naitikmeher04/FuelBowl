import * as THREE from 'three';

/**
 * Procedural 3D Geometries, CanvasTexture PBR Albedo/Bump Maps, and Materials
 * for every FuelBowl/MyFuel ingredient. Singleton cached for 60fps GPU efficiency.
 */

const assetCache = new Map();

function makeCanvas(size = 128) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { canvas: c, ctx: c.getContext('2d'), size };
}

function toTexture(canvas, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createOatTextures() {
  const { canvas, ctx, size } = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#F6E8CF');
  grad.addColorStop(0.5, '#E2C493');
  grad.addColorStop(1, '#BA8E56');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i += 1) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * size;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 86, 40, 0.16)' : 'rgba(255, 250, 238, 0.18)';
    ctx.fillRect(x, y, 4, 1.5);
  }
  ctx.strokeStyle = 'rgba(128, 82, 36, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, size * 0.5);
  ctx.quadraticCurveTo(size * 0.5, size * 0.42, size - 16, size * 0.5);
  ctx.stroke();

  const { canvas: bCan, ctx: bCtx } = makeCanvas(128);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#303030';
  bCtx.lineWidth = 5;
  bCtx.beginPath();
  bCtx.moveTo(16, size * 0.5);
  bCtx.quadraticCurveTo(size * 0.5, size * 0.42, size - 16, size * 0.5);
  bCtx.stroke();
  for (let i = 0; i < 120; i += 1) {
    const x = (Math.sin(i * 19.1) * 0.5 + 0.5) * size;
    const y = (Math.cos(i * 43.7) * 0.5 + 0.5) * size;
    bCtx.fillStyle = i % 2 === 0 ? '#A8A8A8' : '#585858';
    bCtx.fillRect(x, y, 3, 2);
  }

  return { map: toTexture(canvas, true), bumpMap: toTexture(bCan, false) };
}

function createBananaCapTexture() {
  const { canvas, ctx, size } = makeCanvas(128);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.49);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(0.55, '#FEF3C7');
  grad.addColorStop(0.84, '#FDE047');
  grad.addColorStop(0.95, '#CA8A04');
  grad.addColorStop(1, '#A16207');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(180, 128, 28, 0.16)';
  for (let a = 0; a < 3; a += 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((a * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.ellipse(16, 0, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(110, 62, 16, 0.72)';
  [
    [cx - 10, cy - 8],
    [cx + 12, cy - 5],
    [cx + 1, cy + 12],
    [cx - 5, cy + 6],
    [cx + 7, cy + 7],
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  return toTexture(canvas, true);
}

function createBerryBumpTexture(seedCount = 64) {
  const { canvas, ctx, size } = makeCanvas(128);
  ctx.fillStyle = '#888888';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < seedCount; i += 1) {
    const x = ((i * 37) % 116) + 6;
    const y = ((i * 53) % 116) + 6;
    ctx.fillStyle = '#303030';
    ctx.beginPath();
    ctx.ellipse(x, y, 2.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, false);
}

function createStrawberryTexture() {
  const { canvas, ctx, size } = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#2D5A3C');
  grad.addColorStop(0.16, '#2D5A3C');
  grad.addColorStop(0.22, '#FB7185');
  grad.addColorStop(0.55, '#E11D48');
  grad.addColorStop(1, '#9F1239');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#FEF08A';
  for (let i = 0; i < 68; i += 1) {
    const x = ((i * 41) % 118) + 5;
    const y = 32 + ((i * 29) % 88);
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, true);
}

function createNutGrooveTexture(baseHex, darkHex, lines = 18) {
  const { canvas, ctx, size } = makeCanvas(128);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = darkHex;
  ctx.lineWidth = 2;
  for (let i = 0; i < lines; i += 1) {
    const x = (i / lines) * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 6, size * 0.35, x - 6, size * 0.65, x, size);
    ctx.stroke();
  }

  const { canvas: bCan, ctx: bCtx } = makeCanvas(128);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 2.5;
  for (let i = 0; i < lines; i += 1) {
    const x = (i / lines) * size;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.bezierCurveTo(x + 6, size * 0.35, x - 6, size * 0.65, x, size);
    bCtx.stroke();
  }

  return { map: toTexture(canvas, true), bumpMap: toTexture(bCan, false) };
}

function createPepitaTexture() {
  const { canvas, ctx, size } = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#B9D7B2');
  grad.addColorStop(0.14, '#2D5A3C');
  grad.addColorStop(0.5, '#3E7A52');
  grad.addColorStop(0.86, '#2D5A3C');
  grad.addColorStop(1, '#B9D7B2');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return toTexture(canvas, true);
}

function createBlueberryTexture() {
  const { canvas, ctx, size } = makeCanvas(128);
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#141136');
  grad.addColorStop(0.16, '#3730A3');
  grad.addColorStop(0.55, '#4338CA');
  grad.addColorStop(1, '#1E1B4B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 90; i += 1) {
    const x = (Math.sin(i * 15.7) * 0.5 + 0.5) * size;
    const y = 22 + (Math.cos(i * 31.3) * 0.5 + 0.5) * (size - 26);
    ctx.fillStyle = 'rgba(199, 210, 254, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(canvas, true);
}

function buildCurvedOatGeometry() {
  const geom = new THREE.SphereGeometry(0.085, 14, 10);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) * 1.35;
    let y = pos.getY(i) * 0.24;
    const z = pos.getZ(i) * 0.85;
    y += (x * x + z * z) * 1.6;
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildRoundedMangoCube() {
  const geom = new THREE.BoxGeometry(0.145, 0.145, 0.145, 4, 4, 4);
  const pos = geom.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const len = v.length();
    if (len > 0) {
      const target = 0.085;
      v.lerp(v.clone().normalize().multiplyScalar(target), 0.35);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
  }
  geom.computeVertexNormals();
  return geom;
}

function buildTeardropGeometry(rx = 0.085, ry = 0.13, rz = 0.045) {
  const points = [];
  const segs = 14;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const angle = t * Math.PI;
    const taper = Math.pow(1 - t * 0.45, 0.75);
    const r = Math.sin(angle) * taper;
    const y = (t - 0.5) * 2;
    points.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geom = new THREE.LatheGeometry(points, 16);
  geom.scale(rx, ry, rz);
  geom.computeVertexNormals();
  return geom;
}

function buildCashewGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, -0.055, 0),
    new THREE.Vector3(-0.02, -0.09, 0),
    new THREE.Vector3(0.065, -0.04, 0),
    new THREE.Vector3(0.08, 0.045, 0),
    new THREE.Vector3(0.02, 0.085, 0),
  ]);
  const geom = new THREE.TubeGeometry(curve, 16, 0.036, 10, false);
  geom.computeVertexNormals();
  return geom;
}

function buildWalnutGeometry() {
  const geom = new THREE.SphereGeometry(0.105, 16, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i) * 1.15;
    let y = pos.getY(i) * 0.72;
    const z = pos.getZ(i) * 0.92;
    const cleft = Math.exp(-x * x * 180) * 0.035;
    const crinkle = Math.sin(x * 45) * Math.cos(z * 45) * 0.012;
    y -= cleft - crinkle;
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildBlueberryGeometry() {
  const geom = new THREE.SphereGeometry(0.082, 16, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    let y = pos.getY(i) * 0.88;
    const z = pos.getZ(i);
    if (y > 0.04) {
      const r2 = x * x + z * z;
      if (r2 < 0.0025) y -= 0.015;
    }
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildStrawberryGeometry() {
  const geom = new THREE.SphereGeometry(0.11, 16, 14);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    const y = pos.getY(i) * 1.12;
    let z = pos.getZ(i);
    const t = (y / 0.123 + 1) * 0.5;
    const taper = 0.48 + t * 0.62;
    x *= taper;
    z *= taper * 0.85;
    pos.setXYZ(i, x, y, z);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildPeanutButterSwirlGeometry() {
  const profile = [
    new THREE.Vector2(0.001, -0.055),
    new THREE.Vector2(0.115, -0.055),
    new THREE.Vector2(0.145, -0.025),
    new THREE.Vector2(0.132, 0.015),
    new THREE.Vector2(0.095, 0.048),
    new THREE.Vector2(0.055, 0.078),
    new THREE.Vector2(0.022, 0.105),
    new THREE.Vector2(0.004, 0.125),
  ];
  const geom = new THREE.LatheGeometry(profile, 28);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const theta = Math.atan2(z, x);
    const tNorm = Math.max(0, (y + 0.055) / 0.18);
    const rib = r > 0.01 ? 1 + Math.sin(theta * 3 + tNorm * 7.5) * 0.14 : 1;
    const tipBend = Math.pow(tNorm, 2.3) * 0.038;
    pos.setXYZ(i, x * rib + tipBend, y, z * rib + tipBend * 0.5);
  }
  geom.computeVertexNormals();
  return geom;
}

function buildHoneyDropletGeometry() {
  const pts = [
    new THREE.Vector2(0.001, -0.052),
    new THREE.Vector2(0.036, -0.044),
    new THREE.Vector2(0.048, -0.018),
    new THREE.Vector2(0.038, 0.018),
    new THREE.Vector2(0.018, 0.052),
    new THREE.Vector2(0.002, 0.075),
  ];
  const geom = new THREE.LatheGeometry(pts, 18);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Retrieve cached { geometry, material, colliderRadius, colliderShape } for any ingredient shape.
 */
export function getFoodAsset(shape, itemColor) {
  const key = `${shape}-${shape === 'protein-powder' ? itemColor : 'std'}`;
  if (assetCache.has(key)) return assetCache.get(key);

  let asset;

  switch (shape) {
    case 'oat-flake': {
      const { map, bumpMap } = createOatTextures();
      asset = {
        geometry: buildCurvedOatGeometry(),
        material: new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.008,
          roughness: 0.78,
          metalness: 0.02,
        }),
        colliderRadius: 0.068,
      };
      break;
    }

    case 'muesli-cluster': {
      const { map, bumpMap } = createNutGrooveTexture('#C99055', 'rgba(105, 55, 20, 0.38)', 14);
      const geom = new THREE.DodecahedronGeometry(0.088, 1);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const n = 1 + Math.sin(i * 4.3) * 0.16;
        pos.setXYZ(i, pos.getX(i) * n, pos.getY(i) * n * 0.78, pos.getZ(i) * n);
      }
      geom.computeVertexNormals();
      asset = {
        geometry: geom,
        material: new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.015,
          roughness: 0.72,
        }),
        colliderRadius: 0.082,
      };
      break;
    }

    case 'quinoa-flake': {
      const { map, bumpMap } = createOatTextures();
      const geom = new THREE.CylinderGeometry(0.066, 0.066, 0.024, 14);
      asset = {
        geometry: geom,
        material: new THREE.MeshStandardMaterial({
          color: '#FFF5E0',
          map,
          bumpMap,
          bumpScale: 0.006,
          roughness: 0.76,
        }),
        colliderRadius: 0.056,
      };
      break;
    }

    case 'chia-speck': {
      const { map } = createNutGrooveTexture('#38302C', 'rgba(215, 210, 205, 0.32)', 8);
      const geom = new THREE.SphereGeometry(0.038, 10, 8);
      geom.scale(1.25, 0.65, 0.85);
      asset = {
        geometry: geom,
        material: new THREE.MeshStandardMaterial({
          map,
          roughness: 0.45,
        }),
        colliderRadius: 0.038,
      };
      break;
    }

    case 'banana': {
      const capTex = createBananaCapTexture();
      const geom = new THREE.CylinderGeometry(0.145, 0.145, 0.048, 20);
      const sideMat = new THREE.MeshStandardMaterial({
        color: '#EAB308',
        roughness: 0.52,
      });
      const capMat = new THREE.MeshStandardMaterial({
        map: capTex,
        roughness: 0.44,
      });
      asset = {
        geometry: geom,
        material: [sideMat, capMat, capMat],
        colliderRadius: 0.095,
      };
      break;
    }

    case 'blueberry': {
      const map = createBlueberryTexture();
      asset = {
        geometry: buildBlueberryGeometry(),
        material: new THREE.MeshStandardMaterial({
          map,
          roughness: 0.7,
          metalness: 0.04,
        }),
        colliderRadius: 0.078,
      };
      break;
    }

    case 'strawberry': {
      const map = createStrawberryTexture();
      const bumpMap = createBerryBumpTexture(68);
      asset = {
        geometry: buildStrawberryGeometry(),
        material: new THREE.MeshPhysicalMaterial({
          map,
          bumpMap,
          bumpScale: 0.008,
          roughness: 0.24,
          clearcoat: 0.65,
          clearcoatRoughness: 0.2,
        }),
        colliderRadius: 0.095,
      };
      break;
    }

    case 'apple': {
      const geom = new THREE.CylinderGeometry(0.135, 0.135, 0.095, 12, 1, false, 0, Math.PI * 0.7);
      const skinMat = new THREE.MeshPhysicalMaterial({
        color: '#DC2626',
        roughness: 0.26,
        clearcoat: 0.55,
      });
      const fleshMat = new THREE.MeshStandardMaterial({
        color: '#FFFBEB',
        roughness: 0.42,
      });
      asset = {
        geometry: geom,
        material: [skinMat, fleshMat, fleshMat],
        colliderRadius: 0.09,
      };
      break;
    }

    case 'mango': {
      asset = {
        geometry: buildRoundedMangoCube(),
        material: new THREE.MeshPhysicalMaterial({
          color: '#F59E0B',
          emissive: '#D97706',
          emissiveIntensity: 0.12,
          roughness: 0.26,
          clearcoat: 0.5,
          sheen: 0.6,
          sheenColor: new THREE.Color('#FEF08A'),
        }),
        colliderRadius: 0.088,
      };
      break;
    }

    case 'almond': {
      const { map, bumpMap } = createNutGrooveTexture('#9A5628', 'rgba(65, 28, 10, 0.5)', 16);
      asset = {
        geometry: buildTeardropGeometry(0.082, 0.125, 0.048),
        material: new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.012,
          roughness: 0.62,
        }),
        colliderRadius: 0.072,
      };
      break;
    }

    case 'walnut': {
      const { map, bumpMap } = createNutGrooveTexture('#7C4722', 'rgba(42, 20, 8, 0.58)', 22);
      asset = {
        geometry: buildWalnutGeometry(),
        material: new THREE.MeshStandardMaterial({
          map,
          bumpMap,
          bumpScale: 0.018,
          roughness: 0.72,
        }),
        colliderRadius: 0.09,
      };
      break;
    }

    case 'cashew': {
      asset = {
        geometry: buildCashewGeometry(),
        material: new THREE.MeshStandardMaterial({
          color: '#F4DCB4',
          roughness: 0.4,
        }),
        colliderRadius: 0.075,
      };
      break;
    }

    case 'pepita': {
      const map = createPepitaTexture();
      asset = {
        geometry: buildTeardropGeometry(0.062, 0.095, 0.025),
        material: new THREE.MeshStandardMaterial({
          map,
          roughness: 0.56,
        }),
        colliderRadius: 0.052,
      };
      break;
    }

    case 'raisin': {
      const { bumpMap } = createNutGrooveTexture('#5B2342', 'rgba(20, 6, 14, 0.7)', 18);
      const geom = new THREE.SphereGeometry(0.062, 12, 10);
      geom.scale(1.22, 0.82, 0.94);
      asset = {
        geometry: geom,
        material: new THREE.MeshStandardMaterial({
          color: '#5B2342',
          bumpMap,
          bumpScale: 0.014,
          roughness: 0.48,
        }),
        colliderRadius: 0.056,
      };
      break;
    }

    case 'pb-dollop': {
      asset = {
        geometry: buildPeanutButterSwirlGeometry(),
        material: new THREE.MeshPhysicalMaterial({
          color: '#C6813E',
          emissive: '#5C2F0E',
          emissiveIntensity: 0.06,
          roughness: 0.28,
          metalness: 0.02,
          clearcoat: 0.4,
          clearcoatRoughness: 0.2,
        }),
        colliderRadius: 0.1,
      };
      break;
    }

    case 'honey-droplet': {
      asset = {
        geometry: buildHoneyDropletGeometry(),
        material: new THREE.MeshPhysicalMaterial({
          color: '#F59E0B',
          attenuationColor: '#D97706',
          attenuationDistance: 0.65,
          transmission: 0.78,
          ior: 1.49,
          thickness: 0.35,
          roughness: 0.08,
          clearcoat: 1,
          clearcoatRoughness: 0.05,
        }),
        colliderRadius: 0.048,
      };
      break;
    }

    case 'protein-powder': {
      const geom = new THREE.DodecahedronGeometry(0.025, 0);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const wobble = 1 + Math.sin(i * 5.7) * 0.24;
        pos.setXYZ(
          i,
          pos.getX(i) * 1.25 * wobble,
          pos.getY(i) * 0.78 * wobble,
          pos.getZ(i) * 0.96 * wobble
        );
      }
      geom.computeVertexNormals();
      asset = {
        geometry: geom,
        material: new THREE.MeshStandardMaterial({
          color: itemColor || '#F3E5C8',
          roughness: 0.95,
          metalness: 0.0,
        }),
        colliderRadius: 0.024,
      };
      break;
    }

    default: {
      asset = {
        geometry: new THREE.SphereGeometry(0.075, 12, 10),
        material: new THREE.MeshStandardMaterial({ color: '#D4A373', roughness: 0.6 }),
        colliderRadius: 0.075,
      };
    }
  }

  assetCache.set(key, asset);
  return asset;
}
