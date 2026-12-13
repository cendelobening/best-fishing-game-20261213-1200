// Scene rendering: blended sky, sun/moon, clouds, layered hills, per-spot
// scenery (pier / reeds / lake pines / cove rocks + lanterns), animated water
// with sparkle and reflections, shadow fish, ripples and splash particles.
import { VIEW } from './config.js';
import { drawFish } from './render-fish.js';

const W = VIEW.panelX; // scene width (panel sits to the right)
const WY = VIEW.waterY;

export function drawSky(ctx, pal, world) {
  const g = ctx.createLinearGradient(0, 0, 0, WY);
  g.addColorStop(0, pal.sky[0]);
  g.addColorStop(0.62, pal.sky[1]);
  g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WY);

  if (pal.stars > 0.03) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 173.3) % W;
      const sy = (i * 97.7) % (WY * 0.72);
      const tw = 0.5 + 0.5 * Math.sin(world.t * 2 + i * 1.7);
      ctx.globalAlpha = pal.stars * (0.25 + 0.65 * tw);
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun or moon with a soft halo.
  const sunX = W * 0.72;
  const sunY = 56 + pal.sunY * (WY - 120);
  const haloScale = pal.phase.id === 'night' ? 0.45 : 1;
  for (const [radius, alpha] of [[130, 0.07], [84, 0.11], [52, 0.17]]) {
    const a = alpha * haloScale;
    ctx.globalAlpha = a;
    ctx.fillStyle = pal.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pal.phase.id === 'night' ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (pal.phase.id === 'night') {
    ctx.fillStyle = pal.sky[0];
    ctx.beginPath();
    ctx.arc(sunX + 13, sunY - 7, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clouds.
  ctx.fillStyle = pal.light > 0.9 ? 'rgba(255,255,255,0.88)' : 'rgba(255,230,220,0.5)';
  for (const c of world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x - 34 * c.s, c.y + 5 * c.s, 34 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 36 * c.s, c.y + 4 * c.s, 38 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Birds (daytime only).
  if (pal.light > 0.7) {
    ctx.strokeStyle = 'rgba(30,40,60,0.65)';
    ctx.lineWidth = 2;
    for (const b of world.birds) {
      const flap = Math.sin(world.t * 6 + b.ph) * 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y + flap);
      ctx.quadraticCurveTo(b.x - 2, b.y - 3, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 2, b.y - 3, b.x + 8, b.y + flap);
      ctx.stroke();
    }
  }

  // Layered hills.
  hillLayer(ctx, pal.hillFar, WY - 66, 46, 0.011, 1.3);
  hillLayer(ctx, pal.hillNear, WY - 26, 34, 0.017, 4.1);
}

function hillLayer(ctx, color, baseY, amp, freq, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 16) {
    const y = baseY - Math.abs(Math.sin(x * freq + seed)) * amp - Math.sin(x * freq * 2.7 + seed) * amp * 0.3;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, WY);
  ctx.closePath();
  ctx.fill();
}

export function drawWater(ctx, pal, world, spot) {
  const g = ctx.createLinearGradient(0, WY, 0, VIEW.h);
  g.addColorStop(0, pal.water);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WY, W, VIEW.h - WY);

  // Sun glitter path.
  const sunX = W * 0.72;
  ctx.fillStyle = pal.sun;
  for (let i = 0; i < 46; i++) {
    const row = (i * 29) % 210;
    const y = WY + 8 + row;
    const spread = 26 + row * 0.55;
    const x = sunX + Math.sin(i * 12.9 + world.t * 1.4) * spread;
    const len = 12 + ((i * 37) % 30);
    ctx.globalAlpha = (0.05 + 0.16 * pal.light) * (0.6 + 0.4 * Math.sin(world.t * 3 + i * 2.3));
    ctx.fillRect(x - len / 2, y, len, 2.2);
  }
  ctx.globalAlpha = 1;

  // Moving surface wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 7; row++) {
    const y = WY + 12 + row * 34;
    ctx.globalAlpha = 0.16 - row * 0.016;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const yy = y + Math.sin(x * 0.045 + world.t * (1.6 + row * 0.22) + row * 2) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Underwater shadow fish cruising by.
  for (const s of world.shadows) {
    ctx.save();
    ctx.globalAlpha = 0.16 + pal.light * 0.1;
    ctx.fillStyle = '#06263d';
    ctx.translate(s.x, s.y + Math.sin(world.t * 2 + s.ph) * 3);
    ctx.scale(s.dir, 1);
    const L = 54 * s.s, H = 15 * s.s;
    const wag = Math.sin(world.t * 6 + s.ph) * 5 * s.s;
    ctx.beginPath();
    ctx.moveTo(L * 0.5, 0);
    ctx.quadraticCurveTo(0, -H, -L * 0.42, 0);
    ctx.quadraticCurveTo(0, H, L * 0.5, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-L * 0.4, 0);
    ctx.lineTo(-L * 0.68, -H * 0.9 + wag);
    ctx.lineTo(-L * 0.68, H * 0.9 + wag);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Depth-zone guides (faint dashed lines where zones change).
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.setLineDash([4, 7]);
  ctx.lineWidth = 1.4;
  for (const fx of [0.38, 0.72]) {
    const x = 330 + (fx - spot.deep) * 590;
    if (x > 300 && x < W - 8) {
      ctx.beginPath();
      ctx.moveTo(x, WY + 6);
      ctx.lineTo(x, VIEW.h - 44);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
}

export function drawRipplesAndSplashes(ctx, world) {
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${r.alpha.toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const p of world.splashes) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Foreground set dressing per spot, drawn over the water's near edge.
export function drawScenery(ctx, pal, world, spot) {
  const t = world.t;
  if (spot.id === 'pier') {
    // Moored rowboat bobbing right of the dock.
    const bx = 806, by = WY + 16 + Math.sin(t * 1.3) * 3;
    ctx.fillStyle = '#7a4a30';
    ctx.beginPath();
    ctx.moveTo(bx - 62, by);
    ctx.lineTo(bx + 62, by);
    ctx.lineTo(bx + 44, by + 24);
    ctx.lineTo(bx - 44, by + 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#96603e';
    ctx.fillRect(bx - 62, by - 5, 124, 7);
    ctx.fillStyle = '#5c3823';
    ctx.fillRect(bx - 30, by + 4, 60, 5);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bx, by + 28, 66, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (spot.id === 'estuary') {
    drawReeds(ctx, t, 300, 26);
    drawReeds(ctx, t, 880, 34);
    drawReeds(ctx, t, 620, 18);
  } else if (spot.id === 'lake') {
    // Pine silhouettes on the far shore.
    ctx.fillStyle = pal.hillNear;
    for (let i = 0; i < 12; i++) {
      const px = 330 + i * 54 + ((i * 29) % 17);
      const ph = 44 + ((i * 41) % 30);
      pineTree(ctx, px, WY - 8, ph);
    }
    drawReeds(ctx, t, 905, 22);
  } else if (spot.id === 'cove') {
    // Rocks + paper lanterns on posts (they glow as light fades).
    ctx.fillStyle = '#4c4a58';
    for (const [rx, rw, rh] of [[700, 130, 52], [838, 110, 70], [596, 84, 36]]) {
      ctx.beginPath();
      ctx.moveTo(rx - rw / 2, WY + 26);
      ctx.lineTo(rx - rw * 0.28, WY + 26 - rh);
      ctx.lineTo(rx + rw * 0.16, WY + 20 - rh);
      ctx.lineTo(rx + rw / 2, WY + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#605e6e';
      ctx.beginPath();
      ctx.moveTo(rx - rw * 0.28, WY + 26 - rh);
      ctx.lineTo(rx + rw * 0.16, WY + 20 - rh);
      ctx.lineTo(rx + rw * 0.3, WY + 2);
      ctx.lineTo(rx - rw * 0.1, WY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4c4a58';
    }
    for (const lx of [742, 884]) lantern(ctx, lx, WY - 64, t, pal);
  }
  if (spot.id !== 'cove' && pal.light < 0.85) lantern(ctx, 96, WY - 96, t, pal);
}

function pineTree(ctx, x, baseY, h) {
  ctx.fillRect(x - 2.5, baseY - h * 0.22, 5, h * 0.22);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const y = baseY - h * (0.18 + i * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x, y - h * 0.4);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawReeds(ctx, t, cx, n) {
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = cx + ((i * 47) % 130) - 65;
    const h = 62 + ((i * 31) % 58);
    const sway = Math.sin(t * 1.4 + i * 1.3) * 6;
    ctx.strokeStyle = i % 3 ? '#4a7d4f' : '#6da35e';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, WY + 30);
    ctx.quadraticCurveTo(x + sway * 0.4, WY + 30 - h * 0.6, x + sway, WY + 30 - h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a4a30';
      ctx.beginPath();
      ctx.ellipse(x + sway, WY + 22 - h, 4.5, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function lantern(ctx, x, y, t, pal) {
  const glow = Math.max(0, 1.05 - pal.light);
  ctx.strokeStyle = '#3a2f28';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, WY + 22);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 26, y);
  ctx.stroke();
  const lx = x + 26, ly = y + 20 + Math.sin(t * 1.8 + x) * 2;
  if (glow > 0.05) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66);
    g.addColorStop(0, `rgba(255,190,90,${0.55 * glow})`);
    g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 70, ly - 70, 140, 140);
  }
  ctx.fillStyle = glow > 0.2 ? '#ffd9a0' : '#e8ddc8';
  ctx.beginPath();
  ctx.ellipse(lx, ly, 13, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c2e';
  ctx.lineWidth = 1.6;
  for (const dy of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.ellipse(lx, ly + dy, 13 - Math.abs(dy) * 0.55, 4, 0, 0, Math.PI);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2f28';
  ctx.fillRect(lx - 5, ly - 20, 10, 5);
}

// The wooden dock the angler stands on, plus a bucket and tackle box.
export function drawDock(ctx, pal) {
  const top = WY;
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(0, top, 292, 13);
  ctx.fillStyle = '#75522e';
  for (let x = 6; x < 292; x += 34) ctx.fillRect(x, top, 3, 13);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, top, 292, 3);
  ctx.fillStyle = '#5c4023';
  for (const px of [26, 128, 238, 278]) ctx.fillRect(px, top + 10, 13, 74);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (const px of [26, 128, 238, 278]) ctx.fillRect(px, top + 46, 13, 38);
  // Bucket with a caught fish tail poking out.
  ctx.fillStyle = '#b8452e';
  ctx.beginPath();
  ctx.moveTo(56, top - 30);
  ctx.lineTo(92, top - 30);
  ctx.lineTo(87, top);
  ctx.lineTo(61, top);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#93351f';
  ctx.fillRect(54, top - 35, 40, 7);
  // Tackle box.
  ctx.fillStyle = '#3d6b6e';
  ctx.fillRect(104, top - 22, 44, 22);
  ctx.fillStyle = '#2c4f52';
  ctx.fillRect(104, top - 27, 44, 7);
  ctx.fillStyle = '#c8ccd4';
  ctx.fillRect(121, top - 16, 10, 6);
  if (pal.light < 0.9) {
    ctx.fillStyle = 'rgba(255,210,130,0.10)';
    ctx.fillRect(0, top - 130, 292, 130);
  }
}

// Re-exported so main can draw the hooked fish with the same painter.
export { drawFish };
