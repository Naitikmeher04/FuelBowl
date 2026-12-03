import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Aged Japanese Washi Paper Sky & Soft Taupe-Rose Mist Wash (#F3E5D0 -> #E5CEB2, #C9B2A2)
 * with subtle mulberry paper fibers.
 */
function createWashiSkyTexture() {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#F3E5D0');
  g.addColorStop(0.45, '#EEDBC2');
  g.addColorStop(0.78, '#E5CEB2');
  g.addColorStop(1, '#DFC4A6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Soft misty taupe-rose ink washes (#C9B2A2)
  const mistBlooms = [
    [w * 0.22, h * 0.34, w * 0.34, 'rgba(201, 178, 162, 0.32)'],
    [w * 0.72, h * 0.28, w * 0.3, 'rgba(201, 178, 162, 0.24)'],
    [w * 0.48, h * 0.58, w * 0.45, 'rgba(201, 178, 162, 0.36)'],
    [w * 0.85, h * 0.65, w * 0.28, 'rgba(186, 160, 144, 0.3)'],
  ];
  mistBlooms.forEach(([x, y, r, color]) => {
    const rg = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(229, 206, 178, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  });

  // Subtle washi mulberry paper fiber texture
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 650; i += 1) {
    const x = ((i * 197) % w) + ((i % 7) - 3) * 2;
    const y = (i * 131) % h;
    const len = 8 + (i % 16);
    const ang = ((i * 53) % 360) * (Math.PI / 180);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.26)' : 'rgba(155, 128, 104, 0.1)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang + 0.3) * len * 0.5,
      y + Math.sin(ang + 0.3) * len * 0.5,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Large translucent pale-ivory Full Moon (#F8F2E8) with subtle ink-wash crescent shading.
 */
function createFullMoonTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // Outer warm aura halo
  const halo = ctx.createRadialGradient(cx, cy, size * 0.22, cx, cy, size * 0.49);
  halo.addColorStop(0, 'rgba(248, 242, 232, 0.72)');
  halo.addColorStop(0.45, 'rgba(248, 242, 232, 0.28)');
  halo.addColorStop(1, 'rgba(243, 229, 208, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Moon disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.31, 0, Math.PI * 2);
  ctx.clip();

  const discG = ctx.createRadialGradient(cx + 12, cy - 10, 8, cx, cy, size * 0.33);
  discG.addColorStop(0, 'rgba(255, 252, 246, 0.96)');
  discG.addColorStop(0.75, 'rgba(248, 242, 232, 0.92)');
  discG.addColorStop(1, 'rgba(229, 214, 194, 0.75)');
  ctx.fillStyle = discG;
  ctx.fillRect(0, 0, size, size);

  // Subtle sumi-e ink-wash crescent shading inside moon
  const shadeG = ctx.createRadialGradient(cx - 26, cy + 20, 6, cx - 18, cy + 16, size * 0.28);
  shadeG.addColorStop(0, 'rgba(182, 160, 144, 0.26)');
  shadeG.addColorStop(0.65, 'rgba(182, 160, 144, 0.1)');
  shadeG.addColorStop(1, 'rgba(182, 160, 144, 0)');
  ctx.fillStyle = shadeG;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Misty Snow-Capped Mountain Ridges (#D8C8BA + crisp white snow peaks) & Small Pine-Tree Islet.
 */
function createMountainsTexture() {
  const w = 1536;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const drawRidge = (pts, fillGrad, strokeColor, snowCaps) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.lineTo(x, y);
      else {
        const [px, py] = pts[i - 1];
        ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    });
    ctx.lineTo(w, h);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, h * 0.15, 0, h * 0.92);
    fillGrad.forEach(([stop, col]) => g.addColorStop(stop, col));
    ctx.fillStyle = g;
    ctx.fill();

    // Soft ink-wash ridge contour
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else {
        const [px, py] = pts[i - 1];
        ctx.quadraticCurveTo(px, py, (px + x) * 0.5, (py + y) * 0.5);
      }
    });
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Crisp white snow peaks
    snowCaps.forEach(([sx, sy, sw, sh]) => {
      const sg = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      sg.addColorStop(0, 'rgba(255, 252, 247, 0.95)');
      sg.addColorStop(0.55, 'rgba(248, 242, 232, 0.72)');
      sg.addColorStop(1, 'rgba(216, 200, 186, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - sw * 0.65, sy + sh);
      ctx.quadraticCurveTo(sx - sw * 0.15, sy + sh * 0.55, sx, sy + sh * 0.85);
      ctx.quadraticCurveTo(sx + sw * 0.25, sy + sh * 0.55, sx + sw * 0.7, sy + sh);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  };

  // Far misty snow peaks
  drawRidge(
    [
      [0, 320],
      [140, 230],
      [270, 265],
      [430, 165],
      [590, 255],
      [760, 180],
      [940, 270],
      [1130, 145],
      [1310, 240],
      [1450, 195],
      [1536, 275],
    ],
    [
      [0, 'rgba(216, 200, 186, 0.72)'],
      [0.65, 'rgba(201, 178, 162, 0.48)'],
      [1, 'rgba(229, 206, 178, 0)'],
    ],
    'rgba(128, 110, 98, 0.35)',
    [
      [430, 168, 145, 95],
      [760, 182, 130, 88],
      [1130, 148, 165, 110],
    ]
  );

  // Mid-ground mountain range with deeper charcoal ink wash
  drawRidge(
    [
      [0, 390],
      [120, 305],
      [260, 340],
      [390, 270],
      [560, 355],
      [740, 295],
      [920, 365],
      [1080, 285],
      [1240, 345],
      [1410, 290],
      [1536, 360],
    ],
    [
      [0, 'rgba(176, 156, 142, 0.85)'],
      [0.62, 'rgba(201, 178, 162, 0.56)'],
      [1, 'rgba(229, 206, 178, 0)'],
    ],
    'rgba(78, 65, 58, 0.45)',
    [
      [390, 274, 115, 72],
      [740, 298, 105, 65],
      [1080, 288, 120, 76],
    ]
  );

  // Small pine-tree islet across the misty horizon (left-of-center)
  const ix = 540;
  const iy = 428;
  ctx.fillStyle = 'rgba(48, 40, 36, 0.82)';
  ctx.beginPath();
  ctx.ellipse(ix, iy, 68, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  const pines = [
    [ix - 34, iy - 6, 34],
    [ix - 12, iy - 8, 48],
    [ix + 12, iy - 7, 42],
    [ix + 34, iy - 5, 30],
  ];
  pines.forEach(([px, py, ph]) => {
    ctx.strokeStyle = 'rgba(31, 26, 23, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 2, py - ph);
    ctx.stroke();

    for (let b = 0; b < 4; b += 1) {
      const by = py - ph * (0.35 + b * 0.19);
      const bw = (4 - b) * 6.5;
      ctx.fillStyle = 'rgba(36, 34, 30, 0.78)';
      ctx.beginPath();
      ctx.ellipse(px + (b % 2 === 0 ? -3 : 4), by, bw, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Soft mist veil along mountain foothills so base dissolves into water
  const mistG = ctx.createLinearGradient(0, h * 0.68, 0, h);
  mistG.addColorStop(0, 'rgba(232, 214, 192, 0)');
  mistG.addColorStop(0.65, 'rgba(232, 214, 192, 0.72)');
  mistG.addColorStop(1, 'rgba(229, 206, 178, 0)');
  ctx.fillStyle = mistG;
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Multi-tiered dark ink-wash Traditional Japanese Pagoda resting on a snowy rocky outcrop.
 */
function createPagodaCliffTexture(flipped = false) {
  const w = 640;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  if (flipped) {
    ctx.translate(0, h);
    ctx.scale(1, -1);
    ctx.globalAlpha = 0.36;
  }

  // Snowy rocky cliff outcrop on the lower-right base
  const cliffG = ctx.createLinearGradient(w * 0.15, h * 0.64, w * 0.85, h * 0.96);
  cliffG.addColorStop(0, '#362E2A');
  cliffG.addColorStop(0.5, '#1F1A17');
  cliffG.addColorStop(1, 'rgba(31, 26, 23, 0)');
  ctx.fillStyle = cliffG;

  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.9);
  ctx.lineTo(w * 0.22, h * 0.74);
  ctx.lineTo(w * 0.35, h * 0.69);
  ctx.lineTo(w * 0.68, h * 0.68);
  ctx.lineTo(w * 0.84, h * 0.77);
  ctx.lineTo(w * 0.92, h * 0.9);
  ctx.closePath();
  ctx.fill();

  // Soft white snow resting on the rocky outcrop
  ctx.fillStyle = 'rgba(248, 242, 232, 0.88)';
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.74);
  ctx.quadraticCurveTo(w * 0.38, h * 0.67, w * 0.56, h * 0.69);
  ctx.quadraticCurveTo(w * 0.72, h * 0.67, w * 0.82, h * 0.76);
  ctx.quadraticCurveTo(w * 0.58, h * 0.73, w * 0.24, h * 0.74);
  ctx.fill();

  // Multi-tiered Japanese Pagoda silhouette (#1F1A17 sumi-e ink + snow-dusted eaves)
  const px = w * 0.52;
  const baseY = h * 0.69;

  // Spire finial (sōrin)
  ctx.strokeStyle = '#1F1A17';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px, baseY - 315);
  ctx.lineTo(px, baseY - 385);
  ctx.stroke();

  const tiers = [
    { y: baseY - 12, bodyW: 94, roofW: 162, roofH: 26, bodyH: 48 },
    { y: baseY - 82, bodyW: 80, roofW: 144, roofH: 24, bodyH: 42 },
    { y: baseY - 146, bodyW: 66, roofW: 124, roofH: 22, bodyH: 38 },
    { y: baseY - 204, bodyW: 54, roofW: 104, roofH: 20, bodyH: 34 },
    { y: baseY - 258, bodyW: 42, roofW: 86, roofH: 20, bodyH: 30 },
  ];

  tiers.forEach((tier) => {
    // Timber core
    ctx.fillStyle = '#2B231F';
    ctx.fillRect(px - tier.bodyW * 0.5, tier.y - tier.bodyH, tier.bodyW, tier.bodyH);

    // Subtle vermilion-ochre lantern warmth inside tier window
    ctx.fillStyle = 'rgba(200, 75, 67, 0.35)';
    ctx.fillRect(px - tier.bodyW * 0.16, tier.y - tier.bodyH * 0.68, tier.bodyW * 0.32, tier.bodyH * 0.42);

    // Curved upturned pagoda roof eave
    const ry = tier.y - tier.bodyH;
    const hw = tier.roofW * 0.5;
    ctx.fillStyle = '#1F1A17';
    ctx.beginPath();
    ctx.moveTo(px - hw, ry + 6);
    ctx.quadraticCurveTo(px - hw * 0.45, ry - 4, px, ry - tier.roofH);
    ctx.quadraticCurveTo(px + hw * 0.45, ry - 4, px + hw, ry + 6);
    ctx.quadraticCurveTo(px + hw * 0.72, ry + 11, px, ry + 7);
    ctx.quadraticCurveTo(px - hw * 0.72, ry + 11, px - hw, ry + 6);
    ctx.closePath();
    ctx.fill();

    // Delicate snow highlight along top edge of pagoda eave
    ctx.strokeStyle = 'rgba(248, 242, 232, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px - hw * 0.92, ry + 3);
    ctx.quadraticCurveTo(px - hw * 0.45, ry - 6, px, ry - tier.roofH + 1);
    ctx.quadraticCurveTo(px + hw * 0.45, ry - 6, px + hw * 0.92, ry + 3);
    ctx.stroke();
  });

  // Small windswept ink-wash pine beside pagoda
  ctx.strokeStyle = '#1F1A17';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px - 88, baseY + 6);
  ctx.quadraticCurveTo(px - 115, baseY - 40, px - 135, baseY - 78);
  ctx.stroke();

  ctx.fillStyle = 'rgba(31, 26, 23, 0.85)';
  [
    [px - 132, baseY - 82, 34, 9],
    [px - 108, baseY - 62, 28, 8],
    [px - 146, baseY - 58, 26, 7],
  ].forEach(([bx, by, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, -0.1, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Foreground-Left Gnarled Sumi-e Plum/Sakura Tree Trunk & Rocky Cliff Base (#1F1A17).
 */
function createLeftTreeAndCliffTexture() {
  const w = 1024;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Rocky Sumi-e cliff at lower-left
  const cliffG = ctx.createLinearGradient(0, h * 0.65, w * 0.48, h);
  cliffG.addColorStop(0, '#2B2420');
  cliffG.addColorStop(0.55, '#1F1A17');
  cliffG.addColorStop(1, 'rgba(31, 26, 23, 0.92)');
  ctx.fillStyle = cliffG;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.66);
  ctx.lineTo(w * 0.16, h * 0.63);
  ctx.lineTo(w * 0.34, h * 0.72);
  ctx.lineTo(w * 0.45, h * 0.86);
  ctx.lineTo(w * 0.56, h);
  ctx.closePath();
  ctx.fill();

  // Snow & mineral highlights on rocky cliff ledges
  ctx.fillStyle = 'rgba(243, 229, 208, 0.58)';
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h * 0.66);
  ctx.quadraticCurveTo(w * 0.18, h * 0.62, w * 0.32, h * 0.72);
  ctx.quadraticCurveTo(w * 0.18, h * 0.7, w * 0.04, h * 0.66);
  ctx.fill();

  // Expressive gnarled dark charcoal-black ink-wash main trunk sweeping from bottom-left across upper frame
  const drawInkBranch = (points, startW, endW) => {
    const steps = 42;
    for (let i = 0; i < steps; i += 1) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const sample = (t) => {
        const it = 1 - t;
        const [p0, p1, p2, p3] = points;
        const x =
          it * it * it * p0[0] +
          3 * it * it * t * p1[0] +
          3 * it * t * t * p2[0] +
          t * t * t * p3[0];
        const y =
          it * it * it * p0[1] +
          3 * it * it * t * p1[1] +
          3 * it * t * t * p2[1] +
          t * t * t * p3[1];
        return [x, y];
      };
      const [x0, y0] = sample(t0);
      const [x1, y1] = sample(t1);
      const lw = startW + (endW - startW) * t0 + Math.sin(t0 * 24) * (startW * 0.08);
      ctx.strokeStyle = t0 > 0.7 ? 'rgba(31, 26, 23, 0.92)' : '#1F1A17';
      ctx.lineWidth = Math.max(2, lw);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Organic dry-brush & ink-bleed edge
      if (i % 3 === 0) {
        ctx.strokeStyle = 'rgba(61, 50, 44, 0.42)';
        ctx.lineWidth = Math.max(1, lw * 0.35);
        ctx.beginPath();
        ctx.moveTo(x0 + 4, y0 - 3);
        ctx.lineTo(x1 - 2, y1 + 3);
        ctx.stroke();
      }
    }
  };

  // Main gnarled sweeping trunk
  drawInkBranch(
    [
      [w * 0.13, h * 0.84],
      [w * 0.06, h * 0.52],
      [w * 0.25, h * 0.28],
      [w * 0.68, h * 0.14],
    ],
    76,
    11
  );

  // Secondary upward crooked limb
  drawInkBranch(
    [
      [w * 0.15, h * 0.48],
      [w * 0.22, h * 0.25],
      [w * 0.34, h * 0.18],
      [w * 0.52, h * 0.09],
    ],
    34,
    6
  );

  // Lower arching sub-branch reaching toward mid-left
  drawInkBranch(
    [
      [w * 0.23, h * 0.36],
      [w * 0.41, h * 0.33],
      [w * 0.56, h * 0.24],
      [w * 0.78, h * 0.29],
    ],
    22,
    4
  );

  // Subtle coral blossom clusters directly anchored on the main trunk forks
  const anchorClusters = [
    [w * 0.34, h * 0.22, 18],
    [w * 0.52, h * 0.17, 22],
    [w * 0.68, h * 0.16, 20],
    [w * 0.63, h * 0.27, 16],
  ];
  anchorClusters.forEach(([cx, cy, count]) => {
    for (let i = 0; i < count; i += 1) {
      const ang = i * 2.39996;
      const rad = Math.sqrt(i / count) * 48;
      const bx = cx + Math.cos(ang) * rad;
      const by = cy + Math.sin(ang) * rad * 0.7;
      const palette = i % 3 === 0 ? '#C84B43' : i % 3 === 1 ? '#E07A72' : '#F7DFD8';
      ctx.fillStyle = palette;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(bx, by, 7 + (i % 5) * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Overhanging swaying Sumi-e branch with vermilion-coral & blush-pink watercolor blossoms
 * (#C84B43, #E07A72, #F7DFD8).
 */
function createSwayingBlossomBranchTexture(variant = 0) {
  const w = 512;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Expressive dark charcoal twig from left anchor across panel
  ctx.strokeStyle = '#1F1A17';
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(12, h * 0.45);
  ctx.bezierCurveTo(w * 0.32, h * (0.28 + variant * 0.06), w * 0.64, h * 0.55, w * 0.92, h * 0.38);
  ctx.stroke();

  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.38);
  ctx.quadraticCurveTo(w * 0.48, h * 0.2, w * 0.68, h * 0.18);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(w * 0.52, h * 0.46);
  ctx.quadraticCurveTo(w * 0.66, h * 0.68, w * 0.84, h * 0.65);
  ctx.stroke();

  const drawFlower = (fx, fy, radius, tone) => {
    ctx.save();
    ctx.translate(fx, fy);
    for (let p = 0; p < 5; p += 1) {
      const a = (p * Math.PI * 2) / 5 + tone * 0.4;
      ctx.save();
      ctx.rotate(a);
      const rg = ctx.createRadialGradient(0, -radius * 0.55, 1, 0, -radius * 0.55, radius * 0.68);
      if (tone === 0) {
        rg.addColorStop(0, 'rgba(247, 223, 216, 0.95)');
        rg.addColorStop(0.65, 'rgba(224, 122, 114, 0.92)');
        rg.addColorStop(1, 'rgba(200, 75, 67, 0.82)');
      } else if (tone === 1) {
        rg.addColorStop(0, 'rgba(255, 245, 242, 0.95)');
        rg.addColorStop(0.6, 'rgba(247, 223, 216, 0.9)');
        rg.addColorStop(1, 'rgba(224, 122, 114, 0.78)');
      } else {
        rg.addColorStop(0, 'rgba(224, 122, 114, 0.96)');
        rg.addColorStop(0.75, 'rgba(200, 75, 67, 0.94)');
        rg.addColorStop(1, 'rgba(155, 48, 42, 0.82)');
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.62, radius * 0.44, radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Ink stamen center
    ctx.fillStyle = '#3B1815';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const flowerCoords = [
    [130, 145, 20, 2],
    [175, 125, 23, 0],
    [225, 140, 18, 1],
    [275, 102, 24, 0],
    [325, 84, 21, 1],
    [345, 175, 22, 2],
    [388, 152, 25, 0],
    [422, 196, 19, 1],
    [458, 150, 17, 2],
    [315, 228, 21, 0],
    [372, 246, 20, 1],
    [425, 240, 18, 2],
  ];
  flowerCoords.forEach(([fx, fy, r, tone], idx) => {
    drawFlower(fx, fy + ((idx + variant) % 3) * 6 - 6, r, (tone + variant) % 3);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft drifting watercolor mist ribbon texture.
 */
function createInkMistTexture() {
  const w = 512;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  for (let i = 0; i < 6; i += 1) {
    const cx = w * (0.18 + i * 0.13);
    const cy = h * (0.45 + (i % 2 === 0 ? -0.06 : 0.08));
    const rx = w * 0.24;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    rg.addColorStop(0, 'rgba(246, 237, 224, 0.42)');
    rg.addColorStop(0.5, 'rgba(229, 206, 178, 0.24)');
    rg.addColorStop(1, 'rgba(229, 206, 178, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1.6, 0.38);
    ctx.translate(-cx, -cy);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft blush-pink & coral watercolor petal texture for falling petals.
 */
function createWatercolorPetalTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;

  ctx.beginPath();
  ctx.moveTo(cx, size * 0.88);
  ctx.bezierCurveTo(size * 0.14, size * 0.65, size * 0.14, size * 0.18, cx - 5, size * 0.14);
  ctx.lineTo(cx, size * 0.24);
  ctx.lineTo(cx + 5, size * 0.14);
  ctx.bezierCurveTo(size * 0.86, size * 0.18, size * 0.86, size * 0.65, cx, size * 0.88);
  ctx.closePath();

  const g = ctx.createRadialGradient(cx, size * 0.45, 2, cx, size * 0.5, size * 0.44);
  g.addColorStop(0, '#F7DFD8');
  g.addColorStop(0.65, '#E07A72');
  g.addColorStop(1, '#C84B43');
  ctx.fillStyle = g;
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const SWAYING_BRANCHES = [
  { pos: [-5.9, 2.55, -9.4], size: [4.2, 3.1], rotZ: -0.05, speed: 0.72, phase: 0.2, variant: 0 },
  { pos: [-2.8, 3.05, -9.3], size: [3.8, 2.8], rotZ: -0.1, speed: 0.64, phase: 1.4, variant: 1 },
  { pos: [-5.0, 1.55, -9.5], size: [3.6, 2.6], rotZ: 0.08, speed: 0.8, phase: 2.6, variant: 2 },
  { pos: [-0.9, 2.75, -9.45], size: [3.3, 2.4], rotZ: -0.14, speed: 0.68, phase: 3.5, variant: 0 },
];

/**
 * Animated Multi-Layer Parallax Traditional Japanese Sumi-e Ink-Wash & Watercolor Scroll Painting.
 */
export function SumieBackdrop() {
  const skyRef = useRef(null);
  const mountainRef = useRef(null);
  const branchRefs = useRef([]);
  const mistRefs = useRef([]);
  const petalsRef = useRef(null);
  const waterUniformsRef = useRef(null);

  const {
    washiSkyTex,
    moonTex,
    mountainsTex,
    pagodaTex,
    pagodaReflectTex,
    leftTreeTex,
    branchTextures,
    mistTex,
    petalTex,
  } = useMemo(
    () => ({
      washiSkyTex: createWashiSkyTexture(),
      moonTex: createFullMoonTexture(),
      mountainsTex: createMountainsTexture(),
      pagodaTex: createPagodaCliffTexture(false),
      pagodaReflectTex: createPagodaCliffTexture(true),
      leftTreeTex: createLeftTreeAndCliffTexture(),
      branchTextures: [
        createSwayingBlossomBranchTexture(0),
        createSwayingBlossomBranchTexture(1),
        createSwayingBlossomBranchTexture(2),
      ],
      mistTex: createInkMistTexture(),
      petalTex: createWatercolorPetalTexture(),
    }),
    []
  );

  // Shimmering watercolor lake surface + pagoda reflection shader
  const waterMaterial = useMemo(() => {
    const uniforms = {
      uTime: { value: 0 },
      uReflectTex: { value: pagodaReflectTex },
    };
    waterUniformsRef.current = uniforms;

    return new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform sampler2D uReflectTex;
        varying vec2 vUv;

        void main() {
          // Soft horizontal lake wash (#E5CEB2 -> #C9B2A2)
          vec3 waterBase = mix(vec3(0.86, 0.78, 0.68), vec3(0.76, 0.67, 0.61), smoothstep(0.1, 0.85, vUv.y));

          // Subtle horizontal ripple waves
          float wave1 = sin(vUv.y * 85.0 - uTime * 1.45 + vUv.x * 8.0) * 0.5 + 0.5;
          float wave2 = cos(vUv.y * 140.0 + uTime * 1.15 - vUv.x * 12.0) * 0.5 + 0.5;
          float shimmer = (wave1 * 0.6 + wave2 * 0.4);

          vec3 col = waterBase + vec3(0.055, 0.045, 0.035) * shimmer;

          // Sample soft inverted pagoda reflection positioned on lower-right side of water plane
          vec2 rUv = vec2((vUv.x - 0.63) * 3.8 + 0.5, (vUv.y - 0.08) * 1.35);
          rUv.x += (wave1 - 0.5) * 0.028 * (1.0 - vUv.y * 0.5);
          if (rUv.x > 0.02 && rUv.x < 0.98 && rUv.y > 0.02 && rUv.y < 0.98) {
            vec4 refl = texture2D(uReflectTex, rUv);
            float rippleFade = 0.55 + 0.45 * wave2;
            col = mix(col, refl.rgb, refl.a * 0.65 * rippleFade);
          }

          // Feather top mist & outer left/right edges smoothly into aged washi sky
          float edgeX = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
          float edgeY = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.78, 1.0, vUv.y));
          gl_FragColor = vec4(col, 0.78 * edgeX * edgeY);
        }
      `,
    });
  }, [pagodaReflectTex]);

  // Drifting watercolor sakura petals
  const { petalPositions, petalSeeds } = useMemo(() => {
    const count = 64;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -9.5 + ((i * 41) % 100) * 0.18;
      positions[i * 3 + 1] = -0.8 + ((i * 29) % 52) * 0.11;
      positions[i * 3 + 2] = -6.2 - ((i * 23) % 50) * 0.09;
      seeds[i * 3] = (i * 0.83) % (Math.PI * 2);
      seeds[i * 3 + 1] = 0.18 + (i % 5) * 0.05;
      seeds[i * 3 + 2] = positions[i * 3];
    }
    return { petalPositions: positions, petalSeeds: seeds };
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    // Gentle pointer parallax depth on mountains & sky
    if (mountainRef.current) {
      mountainRef.current.position.x = THREE.MathUtils.lerp(
        mountainRef.current.position.x,
        -state.pointer.x * 0.28,
        Math.min(1, dt * 3)
      );
    }
    if (skyRef.current) {
      skyRef.current.position.x = THREE.MathUtils.lerp(
        skyRef.current.position.x,
        -state.pointer.x * 0.12,
        Math.min(1, dt * 2.5)
      );
    }

    // Swaying Sumi-e blossom branches
    for (let i = 0; i < SWAYING_BRANCHES.length; i += 1) {
      const mesh = branchRefs.current[i];
      if (!mesh) continue;
      const cfg = SWAYING_BRANCHES[i];
      const sway = Math.sin(t * cfg.speed + cfg.phase) * 0.038 + Math.cos(t * 0.4 + cfg.phase) * 0.015;
      mesh.rotation.z = cfg.rotZ + sway;
    }

    // Shimmering lake water shader time update
    if (waterUniformsRef.current) {
      waterUniformsRef.current.uTime.value = t;
    }

    // Slow-drifting watercolor mist bands across distant mountains
    for (let i = 0; i < mistRefs.current.length; i += 1) {
      const m = mistRefs.current[i];
      if (!m) continue;
      const dir = i % 2 === 0 ? 1 : -1;
      const span = 6.5;
      const baseX = i === 0 ? -3.0 : i === 1 ? 2.5 : -0.5;
      m.position.x = baseX + Math.sin(t * (0.08 + i * 0.03) + i * 1.9) * span * 0.35 * dir;
    }

    // Drifting watercolor sakura petals flowing gently down-right from upper-left canopy
    const pPts = petalsRef.current;
    if (pPts) {
      const pos = pPts.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const phase = petalSeeds[i * 3];
        const fallSpeed = petalSeeds[i * 3 + 1];
        let y = pos.getY(i) - fallSpeed * dt;
        let x = pos.getX(i) + (0.14 + Math.sin(t * 0.8 + phase) * 0.16) * dt;
        if (y < -1.1 || x > 10.5) {
          y = 4.6 + (i % 7) * 0.15;
          x = -8.8 + ((i * 19) % 100) * 0.14;
        }
        pos.setY(i, y);
        pos.setX(i, x);
      }
      pos.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Layer 1 (z = -18): Warm Aged Washi Paper Sky & Mist */}
      <mesh ref={skyRef} position={[0, 2.2, -18]}>
        <planeGeometry args={[48, 22]} />
        <meshBasicMaterial map={washiSkyTex} depthWrite={false} fog={false} />
      </mesh>

      {/* Layer 2 (z = -17): Upper-Right Translucent Pale-Ivory Full Moon (#F8F2E8) */}
      <mesh position={[5.6, 2.95, -17]}>
        <planeGeometry args={[3.9, 3.9]} />
        <meshBasicMaterial map={moonTex} transparent depthWrite={false} fog={false} />
      </mesh>

      {/* Layer 3 (z = -15.4): Mid-Ground Misty Snow-Capped Mountain Ridges & Pine Islet */}
      <mesh ref={mountainRef} position={[0, 1.05, -15.4]}>
        <planeGeometry args={[34, 10.2]} />
        <meshBasicMaterial map={mountainsTex} transparent depthWrite={false} fog={false} />
      </mesh>

      {/* Layer 4 (z = -14.2 & -13.1): Slow-Drifting Watercolor Mist Bands */}
      {[
        { pos: [-3.0, 0.35, -14.2], scale: [13, 2.2, 1], opacity: 0.72 },
        { pos: [2.5, 1.05, -13.6], scale: [11, 1.9, 1], opacity: 0.62 },
        { pos: [-0.5, -0.35, -12.9], scale: [15, 2.0, 1], opacity: 0.68 },
      ].map((m, idx) => (
        <mesh
          key={`mist-${idx}`}
          ref={(el) => {
            mistRefs.current[idx] = el;
          }}
          position={m.pos}
          scale={m.scale}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={mistTex} transparent opacity={m.opacity} depthWrite={false} fog={false} />
        </mesh>
      ))}

      {/* Layer 5 (z = -12.6): Calm Reflective Watercolor Lake Water Surface + Shimmer Shader */}
      <mesh position={[0.4, -0.78, -12.6]} material={waterMaterial}>
        <planeGeometry args={[28, 3.4]} />
      </mesh>

      {/* Layer 6 (z = -11.9): Lower-Right Traditional Japanese Pagoda & Snowy Rocky Outcrop */}
      <mesh position={[5.7, 0.85, -11.9]}>
        <planeGeometry args={[5.4, 5.4]} />
        <meshBasicMaterial map={pagodaTex} transparent depthWrite={false} fog={false} />
      </mesh>

      {/* Layer 7 (z = -9.8): Foreground-Left Gnarled Sumi-e Plum/Sakura Tree & Rocky Cliff */}
      <mesh position={[-5.35, 1.35, -9.8]}>
        <planeGeometry args={[9.2, 8.6]} />
        <meshBasicMaterial map={leftTreeTex} transparent depthWrite={false} fog={false} />
      </mesh>

      {/* Layer 8 (z = -9.3..-9.5): Gently Swaying Watercolor Blossom Branches */}
      {SWAYING_BRANCHES.map((cfg, idx) => (
        <mesh
          key={`sumie-branch-${idx}`}
          ref={(el) => {
            branchRefs.current[idx] = el;
          }}
          position={cfg.pos}
          rotation={[0, 0, cfg.rotZ]}
        >
          <planeGeometry args={cfg.size} />
          <meshBasicMaterial
            map={branchTextures[cfg.variant]}
            transparent
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}

      {/* Layer 9: Soft Drifting Blush-Pink & Coral Watercolor Sakura Petals */}
      <points ref={petalsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={petalPositions.length / 3}
            array={petalPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={petalTex}
          size={0.18}
          color="#FFFFFF"
          transparent
          opacity={0.86}
          sizeAttenuation
          depthWrite={false}
          fog={false}
        />
      </points>
    </group>
  );
}
