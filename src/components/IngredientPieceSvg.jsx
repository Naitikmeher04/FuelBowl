import React, { useMemo } from 'react';

const thumbnailCache = new Map();

function drawStudioBackdrop(ctx, size) {
  const bg = ctx.createRadialGradient(size * 0.42, size * 0.35, 4, size * 0.5, size * 0.5, size * 0.72);
  bg.addColorStop(0, '#3D424D');
  bg.addColorStop(0.65, '#262930');
  bg.addColorStop(1, '#181A1F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
}

function setShadow(ctx, blur = 7, y = 4) {
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = 1;
  ctx.shadowOffsetY = y;
}

function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function drawOatFlake(ctx, x, y, rx, ry, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  setShadow(ctx, 6, 3);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
  g.addColorStop(0, '#F7ECD5');
  g.addColorStop(0.55, '#E2C391');
  g.addColorStop(1, '#B3874D');
  ctx.fillStyle = g;
  ctx.fill();
  clearShadow(ctx);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(128, 84, 38, 0.6)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-rx * 0.68, 0.5);
  ctx.quadraticCurveTo(0, -2, rx * 0.68, 0);
  ctx.strokeStyle = 'rgba(116, 72, 30, 0.5)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawBananaCoin(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  setShadow(ctx, 8, 4);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.04, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#D6AE3E';
  ctx.fill();
  clearShadow(ctx);

  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.9, r * 0.8, 0, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(-r * 0.15, -r * 0.15, 1, 0, 0, r * 0.9);
  g.addColorStop(0, '#FFFBEB');
  g.addColorStop(0.55, '#FEF08A');
  g.addColorStop(1, '#EAB308');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.fillStyle = 'rgba(130, 78, 20, 0.6)';
  [
    [-3, -2],
    [3.5, -1],
    [0, 3.5],
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawBlueberry(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  setShadow(ctx, 8, 4);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
  g.addColorStop(0, '#7280EE');
  g.addColorStop(0.45, '#3730A3');
  g.addColorStop(1, '#151242');
  ctx.fillStyle = g;
  ctx.fill();
  clearShadow(ctx);

  const bloom = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r * 0.9);
  bloom.addColorStop(0, 'rgba(219, 228, 255, 0.38)');
  bloom.addColorStop(1, 'rgba(219, 228, 255, 0)');
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#131036';
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const ang = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 0.34 : r * 0.14;
    const px = Math.cos(ang) * rad;
    const py = -r * 0.38 + Math.sin(ang) * rad * 0.65;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStrawberry(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  setShadow(ctx, 8, 4);
  ctx.beginPath();
  ctx.moveTo(-r * 0.88, -r * 0.45);
  ctx.bezierCurveTo(-r * 1.0, r * 0.3, -r * 0.36, r * 1.08, 0, r * 1.12);
  ctx.bezierCurveTo(r * 0.36, r * 1.08, r * 1.0, r * 0.3, r * 0.88, -r * 0.45);
  ctx.quadraticCurveTo(0, -r * 0.68, -r * 0.88, -r * 0.45);
  ctx.closePath();

  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.2, 2, 0, r * 0.2, r * 1.1);
  g.addColorStop(0, '#FB7185');
  g.addColorStop(0.5, '#E11D48');
  g.addColorStop(1, '#881337');
  ctx.fillStyle = g;
  ctx.fill();
  clearShadow(ctx);

  ctx.beginPath();
  ctx.moveTo(-r * 0.45, -r * 0.26);
  ctx.quadraticCurveTo(0, r * 0.68, r * 0.45, -r * 0.26);
  ctx.closePath();
  const core = ctx.createRadialGradient(0, r * 0.05, 1, 0, r * 0.1, r * 0.55);
  core.addColorStop(0, '#FFF1F2');
  core.addColorStop(1, 'rgba(225, 29, 72, 0)');
  ctx.fillStyle = core;
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  [
    [-r * 0.45, -r * 0.05],
    [r * 0.45, -r * 0.05],
    [-r * 0.28, r * 0.35],
    [r * 0.28, r * 0.35],
    [0, r * 0.65],
  ].forEach(([sx, sy]) => {
    ctx.beginPath();
    ctx.ellipse(sx, sy, 1.3, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.beginPath();
  ctx.moveTo(-r * 0.52, -r * 0.48);
  ctx.lineTo(-r * 0.18, -r * 0.85);
  ctx.lineTo(0, -r * 0.68);
  ctx.lineTo(r * 0.2, -r * 0.85);
  ctx.lineTo(r * 0.52, -r * 0.48);
  ctx.closePath();
  ctx.fillStyle = '#2E7D32';
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(-r * 0.35, -r * 0.16, r * 0.2, r * 0.09, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fill();
  ctx.restore();
}

function drawAlmond(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  setShadow(ctx, 7, 4);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.22);
  ctx.bezierCurveTo(r * 0.85, -r * 0.4, r * 0.78, r * 0.75, 0, r * 1.18);
  ctx.bezierCurveTo(-r * 0.78, r * 0.75, -r * 0.85, -r * 0.4, 0, -r * 1.22);
  ctx.closePath();

  const g = ctx.createLinearGradient(-r * 0.7, -r, r * 0.7, r);
  g.addColorStop(0, '#CC884F');
  g.addColorStop(0.5, '#965122');
  g.addColorStop(1, '#54270D');
  ctx.fillStyle = g;
  ctx.fill();
  clearShadow(ctx);

  ctx.strokeStyle = 'rgba(65, 28, 8, 0.55)';
  ctx.lineWidth = 1;
  [-0.26, 0, 0.26].forEach((off) => {
    ctx.beginPath();
    ctx.moveTo(off * r * 0.5, -r * 0.8);
    ctx.quadraticCurveTo(off * r * 1.1, 0, off * r * 0.45, r * 0.8);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.ellipse(-r * 0.2, -r * 0.25, r * 0.16, r * 0.42, 0.18, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 234, 204, 0.3)';
  ctx.fill();
  ctx.restore();
}

function drawGlassCup(ctx, size, fillHex, rimHex) {
  const cx = size / 2;
  setShadow(ctx, 10, 5);
  ctx.beginPath();
  ctx.moveTo(24, 24);
  ctx.lineTo(size - 24, 24);
  ctx.lineTo(size - 30, size - 18);
  ctx.quadraticCurveTo(cx, size - 10, 30, size - 18);
  ctx.closePath();
  ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
  ctx.fill();
  clearShadow(ctx);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(27, 44);
  ctx.lineTo(size - 27, 44);
  ctx.lineTo(size - 32, size - 20);
  ctx.quadraticCurveTo(cx, size - 13, 32, size - 20);
  ctx.closePath();
  const liqG = ctx.createLinearGradient(27, 44, size - 27, size - 18);
  liqG.addColorStop(0, fillHex);
  liqG.addColorStop(1, rimHex);
  ctx.fillStyle = liqG;
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(cx, 44, size * 0.25, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();
  ctx.moveTo(31, 30);
  ctx.lineTo(35, size - 24);
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.stroke();
}

function buildIngredientThumbnail(ingredient) {
  const size = 120;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  drawStudioBackdrop(ctx, size);

  switch (ingredient.id) {
    case 'rolled-oats': {
      [
        [44, 72, 22, 13, -0.4],
        [76, 70, 22, 13, 0.35],
        [58, 52, 24, 14, 0.15],
        [36, 48, 20, 12, -0.8],
        [82, 46, 20, 12, 0.7],
        [62, 78, 21, 13, -0.15],
      ].forEach(([x, y, rx, ry, rot]) => drawOatFlake(ctx, x, y, rx, ry, rot));
      break;
    }

    case 'muesli': {
      [
        [42, 72, 20, 13, -0.3],
        [74, 74, 21, 14, 0.4],
        [60, 56, 23, 15, 0.1],
      ].forEach(([x, y, rx, ry, rot]) => drawOatFlake(ctx, x, y, rx, ry, rot));
      drawAlmond(ctx, 45, 44, 13, -0.6);
      ctx.fillStyle = '#5B2342';
      ctx.beginPath();
      ctx.arc(80, 48, 8, 0, Math.PI * 2);
      ctx.arc(54, 78, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'quinoa-flakes': {
      [
        [44, 70, 17],
        [74, 72, 17],
        [58, 52, 19],
        [40, 46, 15],
        [78, 46, 15],
      ].forEach(([x, y, r]) => {
        ctx.save();
        setShadow(ctx, 6, 3);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, r);
        g.addColorStop(0, '#FFFDF5');
        g.addColorStop(1, '#CEAA78');
        ctx.fillStyle = g;
        ctx.fill();
        clearShadow(ctx);
        ctx.beginPath();
        ctx.arc(x, y, r * 0.54, 0.2, Math.PI * 1.75);
        ctx.strokeStyle = 'rgba(155, 112, 65, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'chia-seeds': {
      for (let i = 0; i < 34; i += 1) {
        const ang = i * 2.3999;
        const rad = Math.sqrt((i + 1) / 35) * 38;
        const x = 60 + Math.cos(ang) * rad;
        const y = 62 + Math.sin(ang) * rad * 0.85;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 3 === 0 ? '#4B4540' : '#1E1A18';
        ctx.fill();
        ctx.fillStyle = 'rgba(220,220,220,0.45)';
        ctx.beginPath();
        ctx.arc(-2, -1, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'toned-milk':
      drawGlassCup(ctx, size, '#F8F6F0', '#E8E2D5');
      break;
    case 'almond-milk':
      drawGlassCup(ctx, size, '#EFE5D4', '#DFCFB4');
      break;
    case 'oat-milk':
      drawGlassCup(ctx, size, '#E6D7BE', '#D3BE9E');
      break;
    case 'greek-yogurt':
      drawGlassCup(ctx, size, '#FAF8F5', '#ECE8E1');
      break;

    case 'honey': {
      setShadow(ctx, 10, 5);
      ctx.beginPath();
      ctx.ellipse(60, 82, 34, 14, 0, 0, Math.PI * 2);
      const poolGrad = ctx.createRadialGradient(54, 78, 3, 60, 82, 34);
      poolGrad.addColorStop(0, '#FDE68A');
      poolGrad.addColorStop(0.45, '#F59E0B');
      poolGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = poolGrad;
      ctx.fill();
      clearShadow(ctx);

      ctx.beginPath();
      ctx.moveTo(64, 44);
      ctx.bezierCurveTo(72, 58, 50, 68, 60, 82);
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      const streamG = ctx.createLinearGradient(60, 44, 60, 84);
      streamG.addColorStop(0, '#FBBF24');
      streamG.addColorStop(1, '#D97706');
      ctx.strokeStyle = streamG;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(62, 48);
      ctx.bezierCurveTo(68, 58, 52, 66, 58, 76);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.78)';
      ctx.stroke();

      ctx.save();
      ctx.translate(64, 34);
      ctx.rotate(-0.42);
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(42, 0);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#9C6B3B';
      ctx.stroke();
      for (let g = -10; g <= 8; g += 4.5) {
        ctx.beginPath();
        ctx.ellipse(g, 0, 2.2, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#D97706';
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'whey-isolate':
    case 'plant-protein': {
      const isPlant = ingredient.id === 'plant-protein';
      const mainHex = isPlant ? '#7B4B32' : '#F3E5C8';
      const darkHex = isPlant ? '#4E2D1C' : '#C9B188';
      const lightHex = isPlant ? '#A36B4D' : '#FFF9EB';

      ctx.beginPath();
      ctx.moveTo(78, 72);
      ctx.lineTo(106, 94);
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#94A3B8';
      ctx.stroke();

      setShadow(ctx, 10, 5);
      ctx.beginPath();
      ctx.moveTo(22, 82);
      ctx.quadraticCurveTo(60, 18, 96, 82);
      ctx.quadraticCurveTo(60, 96, 22, 82);
      ctx.closePath();
      const pg = ctx.createRadialGradient(54, 48, 4, 60, 68, 44);
      pg.addColorStop(0, lightHex);
      pg.addColorStop(0.55, mainHex);
      pg.addColorStop(1, darkHex);
      ctx.fillStyle = pg;
      ctx.fill();
      clearShadow(ctx);

      for (let i = 0; i < 28; i += 1) {
        const px = 26 + ((i * 29) % 70);
        const py = 54 + ((i * 19) % 34);
        ctx.fillStyle = i % 2 === 0 ? lightHex : darkHex;
        ctx.beginPath();
        ctx.arc(px, py, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'peanut-butter': {
      setShadow(ctx, 10, 5);
      ctx.beginPath();
      ctx.ellipse(60, 64, 34, 28, -0.15, 0, Math.PI * 2);
      const pb = ctx.createRadialGradient(50, 52, 4, 60, 64, 36);
      pb.addColorStop(0, '#E69F58');
      pb.addColorStop(0.55, '#B66A2D');
      pb.addColorStop(1, '#753910');
      ctx.fillStyle = pb;
      ctx.fill();
      clearShadow(ctx);
      ctx.beginPath();
      ctx.arc(60, 62, 16, -0.4, Math.PI * 1.4);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 232, 185, 0.65)';
      ctx.stroke();
      break;
    }

    case 'banana-slices':
      drawBananaCoin(ctx, 44, 72, 22, -0.2);
      drawBananaCoin(ctx, 76, 68, 22, 0.3);
      drawBananaCoin(ctx, 60, 46, 23, 0.05);
      break;

    case 'blueberries':
      drawBlueberry(ctx, 44, 72, 18);
      drawBlueberry(ctx, 76, 72, 18);
      drawBlueberry(ctx, 60, 48, 19);
      drawBlueberry(ctx, 38, 48, 14);
      break;

    case 'strawberries':
      drawStrawberry(ctx, 46, 62, 24, -0.25);
      drawStrawberry(ctx, 76, 64, 23, 0.32);
      break;

    case 'apple-chunks':
      [
        [44, 68, -0.4],
        [76, 68, 0.45],
        [60, 48, 0.05],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 7, 4);
        ctx.beginPath();
        ctx.moveTo(-22, -8);
        ctx.quadraticCurveTo(0, 26, 22, -8);
        ctx.quadraticCurveTo(0, -2, -22, -8);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        clearShadow(ctx);
        ctx.beginPath();
        ctx.moveTo(-18, -8);
        ctx.quadraticCurveTo(0, 19, 18, -8);
        ctx.quadraticCurveTo(0, -3, -18, -8);
        ctx.fillStyle = '#FFFDF0';
        ctx.fill();
        ctx.restore();
      });
      break;

    case 'mango-cubes':
      [
        [42, 70, -0.2],
        [74, 72, 0.25],
        [58, 46, 0.08],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 8, 4);
        ctx.beginPath();
        ctx.roundRect(-16, -16, 32, 32, 7);
        const mg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 22);
        mg.addColorStop(0, '#FEF08A');
        mg.addColorStop(0.5, '#FBBF24');
        mg.addColorStop(1, '#C2410C');
        ctx.fillStyle = mg;
        ctx.fill();
        clearShadow(ctx);
        ctx.beginPath();
        ctx.moveTo(-9, -9);
        ctx.lineTo(7, -9);
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 253, 232, 0.72)';
        ctx.stroke();
        ctx.restore();
      });
      break;

    case 'almonds':
      drawAlmond(ctx, 42, 68, 20, -0.45);
      drawAlmond(ctx, 76, 68, 20, 0.4);
      drawAlmond(ctx, 60, 46, 21, 0.08);
      break;

    case 'walnuts':
      [
        [46, 66, -0.25],
        [75, 56, 0.3],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 8, 4);
        ctx.beginPath();
        ctx.arc(-8, 0, 14, 0, Math.PI * 2);
        ctx.arc(8, 0, 14, 0, Math.PI * 2);
        const wg = ctx.createRadialGradient(-3, -3, 2, 0, 0, 22);
        wg.addColorStop(0, '#B97A4B');
        wg.addColorStop(0.6, '#7C4722');
        wg.addColorStop(1, '#42200B');
        ctx.fillStyle = wg;
        ctx.fill();
        clearShadow(ctx);
        ctx.strokeStyle = 'rgba(40,18,6,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -12);
        ctx.lineTo(0, 12);
        ctx.stroke();
        ctx.restore();
      });
      break;

    case 'cashews':
      [
        [44, 68, -0.3],
        [74, 66, 0.5],
        [58, 46, 0.1],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 7, 4);
        ctx.beginPath();
        ctx.arc(0, 0, 13, -0.6, Math.PI * 1.25);
        ctx.lineWidth = 12;
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#F4DCB4';
        ctx.stroke();
        clearShadow(ctx);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();
        ctx.restore();
      });
      break;

    case 'pumpkin-seeds':
      [
        [44, 70, -0.4],
        [74, 70, 0.45],
        [60, 50, 0.1],
        [40, 48, -0.7],
        [78, 48, 0.7],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 5, 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 15, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2D5A3C';
        ctx.fill();
        clearShadow(ctx);
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#B9D7B2';
        ctx.stroke();
        ctx.restore();
      });
      break;

    case 'raisins':
      [
        [44, 70, -0.3],
        [72, 70, 0.3],
        [58, 52, 0.1],
        [42, 48, 0.4],
        [76, 48, -0.4],
      ].forEach(([x, y, rot]) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        setShadow(ctx, 6, 3);
        ctx.beginPath();
        ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2);
        const rg = ctx.createRadialGradient(-3, -2, 1, 0, 0, 11);
        rg.addColorStop(0, '#853D62');
        rg.addColorStop(1, '#2E0C1E');
        ctx.fillStyle = rg;
        ctx.fill();
        clearShadow(ctx);
        ctx.restore();
      });
      break;

    default:
      break;
  }

  return c.toDataURL('image/png');
}

/**
 * Photorealistic studio food thumbnail cached per ingredient.
 */
export function IngredientMiniIcon({ ingredient, sizeClass = 'h-10 w-10' }) {
  const src = useMemo(() => {
    if (!thumbnailCache.has(ingredient.id)) {
      thumbnailCache.set(ingredient.id, buildIngredientThumbnail(ingredient));
    }
    return thumbnailCache.get(ingredient.id);
  }, [ingredient]);

  return (
    <img
      src={src}
      alt={ingredient.name}
      className={`${sizeClass} shrink-0 rounded-xl object-cover shadow-md ring-1 ring-white/20`}
      draggable={false}
    />
  );
}
