// World simulation: seeded RNG, the day clock with blended phase palettes,
// drifting weather, ripples, splash particles and underwater shadow fish.
import { PHASES, VIEW } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
export function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}

// Palette at a day-fraction, cross-fading into the next phase near its start.
export function paletteAt(clock) {
  let i = 0;
  for (let k = 0; k < PHASES.length; k++) if (clock >= PHASES[k].clock) i = k;
  const cur = PHASES[i];
  const next = PHASES[(i + 1) % PHASES.length];
  const nextClock = i + 1 < PHASES.length ? next.clock : 1;
  const span = nextClock - cur.clock;
  const fade = Math.max(0, Math.min(1, (clock - (nextClock - span * 0.35)) / (span * 0.35)));
  const mix3 = (a, b) => a.map((c, j) => mixHex(c, b[j], fade));
  return {
    phase: fade > 0.5 ? next : cur,
    sky: mix3(cur.sky, next.sky),
    water: mixHex(cur.water[0], next.water[0], fade),
    waterDeep: mixHex(cur.water[1], next.water[1], fade),
    hillFar: mixHex(cur.hillFar, next.hillFar, fade),
    hillNear: mixHex(cur.hillNear, next.hillNear, fade),
    sun: mixHex(cur.sun, next.sun, fade),
    sunY: cur.sunY + (next.sunY - cur.sunY) * fade,
    light: cur.light + (next.light - cur.light) * fade,
    stars: cur.stars + (next.stars - cur.stars) * fade,
  };
}

export class World {
  constructor(rand) {
    this.rand = rand;
    this.t = 0;
    this.ripples = [];    // {x, y, r, max, alpha}
    this.splashes = [];   // {x, y, vx, vy, life}
    this.clouds = Array.from({ length: 7 }, () => ({
      x: rand() * VIEW.panelX, y: 40 + rand() * 150, s: 0.6 + rand() * 1.1, v: 2 + rand() * 5,
    }));
    this.birds = Array.from({ length: 5 }, () => ({
      x: rand() * VIEW.panelX, y: 70 + rand() * 110, v: 14 + rand() * 16, ph: rand() * 9,
    }));
    this.shadows = Array.from({ length: 9 }, () => this.newShadow(true));
    this.weather = 'clear';           // clear | breeze | drizzle
    this.weatherTimer = 45;
  }

  newShadow(anywhere) {
    const r = this.rand;
    return {
      x: anywhere ? 240 + r() * 660 : (r() < 0.5 ? 230 : 930),
      y: VIEW.waterY + 34 + r() * 190,
      dir: r() < 0.5 ? -1 : 1,
      v: 12 + r() * 26,
      s: 0.5 + r() * 1.15,
      ph: r() * 9,
    };
  }

  ripple(x, y, max = 46) {
    this.ripples.push({ x, y, r: 3, max, alpha: 0.55 });
  }

  splash(x, y, n = 16, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (this.rand() - 0.5) * 1.5;
      const sp = (60 + this.rand() * 150) * power;
      this.splashes.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + this.rand() * 0.4 });
    }
    this.ripple(x, y, 34 + power * 26);
  }

  update(dt) {
    this.t += dt;
    for (const c of this.clouds) {
      c.x += c.v * dt * (this.weather === 'breeze' ? 2.4 : 1);
      if (c.x > VIEW.panelX + 140) c.x = -140;
    }
    for (const b of this.birds) {
      b.x += b.v * dt;
      if (b.x > VIEW.panelX + 30) { b.x = -30; b.y = 60 + this.rand() * 120; }
    }
    for (const s of this.shadows) {
      s.x += s.dir * s.v * dt;
      s.y += Math.sin(this.t * 0.7 + s.ph) * 4 * dt;
      if (s.x < 210 || s.x > 945) Object.assign(s, this.newShadow(false));
    }
    this.ripples = this.ripples.filter((r) => {
      r.r += 42 * dt;
      r.alpha *= Math.pow(0.12, dt);
      return r.r < r.max && r.alpha > 0.02;
    });
    this.splashes = this.splashes.filter((p) => {
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      return p.life > 0 && p.y < VIEW.waterY + 26;
    });
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 40 + this.rand() * 50;
      const roll = this.rand();
      this.weather = roll < 0.55 ? 'clear' : roll < 0.85 ? 'breeze' : 'drizzle';
    }
    if (this.weather === 'drizzle' && this.rand() < dt * 7) {
      this.ripple(240 + this.rand() * 690, VIEW.waterY + 6 + this.rand() * 200, 20);
    }
  }
}
