// Fish and angler rendering. Every species is drawn from its body-plan params
// (length, height, tail fork, markings, whiskers, glow) so the ten fish read
// as ten different animals, in the water, leaping, or on the catch card.

// Draw a fish centred at (x, y), `size` px long, facing `dir` (1 right, -1 left).
export function drawFish(ctx, species, x, y, size, dir, t, alpha = 1) {
  const L = size * species.len;
  const H = size * species.hgt;
  const [body, belly, dark] = species.colors;
  const wag = Math.sin(t * 7 + x * 0.05) * H * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);

  if (species.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    g.addColorStop(0, species.glow + '55');
    g.addColorStop(1, species.glow + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, L * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail fin (fork depth from species).
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.moveTo(-L * 0.38, 0);
  ctx.lineTo(-L * 0.38 - L * 0.34, -H * (0.55 + species.fork * 0.7) + wag);
  ctx.lineTo(-L * 0.38 - L * 0.34 + L * species.fork * 0.22, wag * 0.6);
  ctx.lineTo(-L * 0.38 - L * 0.34, H * (0.55 + species.fork * 0.7) + wag);
  ctx.closePath();
  ctx.fill();

  // Dorsal + pectoral fins.
  ctx.beginPath();
  ctx.moveTo(-L * 0.12, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.08, -H * 0.95, L * 0.26, -H * 0.4);
  ctx.quadraticCurveTo(L * 0.05, -H * 0.3, -L * 0.12, -H * 0.42);
  ctx.fill();
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.16, H * 0.18);
  ctx.quadraticCurveTo(L * 0.02, H * 0.72, -L * 0.14, H * 0.62);
  ctx.quadraticCurveTo(L * 0.02, H * 0.3, L * 0.16, H * 0.18);
  ctx.fill();
  ctx.globalAlpha = alpha;

  // Body: teardrop with a pointed snout.
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, dark);
  grad.addColorStop(0.38, body);
  grad.addColorStop(0.78, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.3, -H * 0.52, -L * 0.05, -H * 0.5);
  ctx.quadraticCurveTo(-L * 0.38, -H * 0.34, -L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.38, H * 0.34, -L * 0.05, H * 0.5);
  ctx.quadraticCurveTo(L * 0.3, H * 0.52, L * 0.52, 0);
  ctx.fill();

  // Markings, clipped to the body.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = dark;
  if (species.mark === 'bars') {
    ctx.globalAlpha = alpha * 0.55;
    for (let i = 0; i < 4; i++) ctx.fillRect(L * (0.28 - i * 0.18), -H * 0.55, L * 0.07, H * 1.1);
  } else if (species.mark === 'spots' || species.mark === 'speckle') {
    ctx.globalAlpha = alpha * 0.6;
    const n = species.mark === 'spots' ? 9 : 16;
    for (let i = 0; i < n; i++) {
      const px = L * 0.4 - ((i * 37) % 80) / 100 * L;
      const py = (((i * 53) % 70) / 100 - 0.35) * H;
      ctx.beginPath();
      ctx.arc(px, py, H * (species.mark === 'spots' ? 0.09 : 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'patches') {
    ctx.fillStyle = species.colors[2];
    ctx.globalAlpha = alpha * 0.9;
    for (const [px, py, r] of [[0.22, -0.18, 0.3], [-0.12, 0.14, 0.36], [-0.3, -0.22, 0.22]]) {
      ctx.beginPath();
      ctx.ellipse(L * px, H * py, H * r, H * r * 0.72, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'plates') {
    ctx.globalAlpha = alpha * 0.7;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(L * (0.3 - i * 0.16), -H * 0.3);
      ctx.lineTo(L * (0.36 - i * 0.16), 0);
      ctx.lineTo(L * (0.3 - i * 0.16), H * 0.3);
      ctx.lineTo(L * (0.24 - i * 0.16), 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.mark === 'crescent') {
    ctx.fillStyle = '#f4e9c8';
    ctx.globalAlpha = alpha * 0.95;
    ctx.beginPath();
    ctx.arc(L * 0.05, -H * 0.05, H * 0.34, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(L * 0.16, -H * 0.05, H * 0.27, Math.PI * 1.6, Math.PI * 0.4, true);
    ctx.fill();
  } else if (species.mark === 'scales') {
    ctx.strokeStyle = dark;
    ctx.globalAlpha = alpha * 0.4;
    ctx.lineWidth = 1.4;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(L * (0.34 - i * 0.14) + (r % 2) * L * 0.07, H * (-0.24 + r * 0.24), H * 0.17, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // Gill curve, eye, mouth, whiskers.
  ctx.strokeStyle = dark;
  ctx.globalAlpha = alpha * 0.65;
  ctx.lineWidth = Math.max(1.2, H * 0.045);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, H * 0.4, -1.1, 1.1);
  ctx.stroke();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#10151f';
  ctx.beginPath();
  ctx.arc(L * 0.38, -H * 0.14, Math.max(1.8, H * 0.075), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(L * 0.4, -H * 0.18, Math.max(0.8, H * 0.03), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = Math.max(1.2, H * 0.04);
  ctx.beginPath();
  ctx.arc(L * 0.47, H * 0.08, H * 0.11, 0.4, 2.2);
  ctx.stroke();
  if (species.whiskers) {
    ctx.lineWidth = Math.max(1.2, H * 0.035);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.48, H * 0.1 * s);
      ctx.quadraticCurveTo(L * 0.72, H * 0.34 * s, L * 0.62, H * 0.66 * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// The angler on the dock: hat, jacket, boots, and a rod that bends under load.
// `bend` 0..1 pulls the rod tip down/forward; returns the live rod-tip point.
export function drawAngler(ctx, x, dockY, t, bend, reeling) {
  const bob = Math.sin(t * 1.6) * 1.6;
  const hipY = dockY - 62 + bob;
  const shoulderY = dockY - 108 + bob;
  ctx.save();
  ctx.lineCap = 'round';

  // Legs + boots.
  ctx.strokeStyle = '#3d4a5c';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, dockY - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 22, dockY - 4); ctx.stroke();
  ctx.fillStyle = '#5c4033';
  ctx.fillRect(x - 24, dockY - 8, 20, 8);
  ctx.fillRect(x + 14, dockY - 8, 22, 8);

  // Jacket torso (slight lean into the fight).
  const lean = bend * 7;
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(x - 17, hipY + 6);
  ctx.quadraticCurveTo(x - 20, shoulderY, x - 6 + lean, shoulderY - 4);
  ctx.lineTo(x + 16 + lean, shoulderY - 2);
  ctx.quadraticCurveTo(x + 20, hipY, x + 15, hipY + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a34a2e';
  ctx.fillRect(x - 17, hipY - 2, 34, 7); // belt line

  // Head + wide-brim hat.
  const headX = x + 4 + lean, headY = shoulderY - 24;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e0a83e';
  ctx.beginPath(); ctx.ellipse(headX, headY - 8, 25, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(headX, headY - 9, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b85c2e';
  ctx.fillRect(headX - 13, headY - 13, 26, 5);

  // Arms to the rod grip; front hand cranks when reeling.
  const gripX = x + 44 + lean, gripY = shoulderY + 16;
  ctx.strokeStyle = '#c65b39';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(x + 10 + lean, shoulderY + 4); ctx.lineTo(gripX, gripY); ctx.stroke();
  const crank = reeling ? Math.sin(t * 16) * 7 : 0;
  ctx.beginPath(); ctx.moveTo(x + 2 + lean, shoulderY + 10); ctx.lineTo(gripX - 12, gripY + 14 + crank); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(gripX, gripY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX - 12, gripY + 14 + crank, 6, 0, Math.PI * 2); ctx.fill();

  // Reel drum.
  ctx.fillStyle = '#8a93a3';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#565f6e';
  ctx.beginPath(); ctx.arc(gripX - 4, gripY + 12, 3.4, 0, Math.PI * 2); ctx.fill();

  // Rod: quadratic curve, tip dragged down by bend.
  const tipX = gripX + 96 - bend * 26;
  const tipY = gripY - 118 + bend * 58;
  const ctrlX = gripX + 62, ctrlY = gripY - 86 + bend * 16;
  ctx.strokeStyle = '#6e4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gripX + 26, gripY - 40 + bend * 8);
  ctx.quadraticCurveTo(ctrlX + 18, ctrlY - 8, tipX, tipY);
  ctx.stroke();
  // Guide rings.
  ctx.fillStyle = '#c8ccd4';
  for (const u of [0.45, 0.7, 0.9]) {
    const px = (1 - u) * (1 - u) * (gripX - 16) + 2 * (1 - u) * u * ctrlX + u * u * tipX;
    const py = (1 - u) * (1 - u) * (gripY + 12) + 2 * (1 - u) * u * ctrlY + u * u * tipY;
    ctx.beginPath(); ctx.arc(px, py + 4, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return { x: tipX, y: tipY };
}
