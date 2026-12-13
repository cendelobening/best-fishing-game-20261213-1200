// Casting and the bite: charge a power meter, the bobber flies on a parabola,
// then fish investigate — soft nibbles first, then one committed bite. Hooking
// during a nibble usually scares the fish; the real bite has a short window.
import { ANGLER, VIEW } from './config.js';

export class Cast {
  constructor() {
    this.phase = 'idle'; // idle | charging | flying | waiting | nibble | bite
    this.power = 0;
    this.powerDir = 1;
    this.bobber = { x: ANGLER.rodTipX, y: ANGLER.rodTipY, vx: 0, vy: 0 };
    this.landX = 0;
    this.zone = 0;
    this.timer = 0;
    this.nibblesLeft = 0;
    this.dip = 0;        // bobber dip depth 0..1 for rendering
    this.biteWindow = 0; // seconds left to hook
  }

  get active() { return this.phase !== 'idle'; }

  startCharge() {
    this.phase = 'charging';
    this.power = 0;
    this.powerDir = 1;
  }

  updateCharge(dt) {
    this.power += this.powerDir * dt * 95;
    if (this.power >= 100) { this.power = 100; this.powerDir = -1; }
    if (this.power <= 0) { this.power = 0; this.powerDir = 1; }
  }

  // Distance the current power would reach with this rod, and its depth zone.
  reach(rodStat, spot) {
    const frac = Math.min(1, (this.power / 100) * rodStat);
    const x = 330 + frac * 590;
    const depth = Math.min(1, frac + spot.deep);
    const zone = depth < 0.38 ? 0 : depth < 0.72 ? 1 : 2;
    return { x, zone, frac };
  }

  release(rodStat, spot) {
    const { x, zone } = this.reach(rodStat, spot);
    this.landX = x;
    this.zone = zone;
    const b = this.bobber;
    b.x = ANGLER.rodTipX;
    b.y = ANGLER.rodTipY;
    const flight = 0.75 + this.power / 160;
    b.vx = (x - b.x) / flight;
    b.vy = (VIEW.waterY - b.y) / flight - 0.5 * 620 * flight;
    this.phase = 'flying';
  }

  // Returns 'landed' on the frame the bobber hits water.
  updateFlight(dt) {
    const b = this.bobber;
    b.vy += 620 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= VIEW.waterY + 4 && b.vy > 0) {
      b.y = VIEW.waterY + 4;
      this.phase = 'waiting';
      return 'landed';
    }
    return null;
  }

  // Schedule the bite sequence once the bobber is in. Better bait, livelier
  // spots and drizzle all shorten the wait.
  armBite(spot, baitStat, weather, rand) {
    const base = 2.2 + rand() * 5.5;
    const weatherBoost = weather === 'drizzle' ? 1.35 : weather === 'breeze' ? 1.12 : 1;
    this.timer = base / (spot.bite * baitStat * weatherBoost);
    this.nibblesLeft = Math.floor(rand() * 3); // 0..2 teasing nibbles
    this.dip = 0;
  }

  // Returns 'nibble' | 'bite' | 'escaped' events for sound/particles.
  updateWait(dt, rand) {
    this.dip = Math.max(0, this.dip - dt * 2.6);
    if (this.phase === 'bite') {
      this.dip = 1;
      this.biteWindow -= dt;
      if (this.biteWindow <= 0) { this.phase = 'waiting'; return 'escaped'; }
      return null;
    }
    this.timer -= dt;
    if (this.timer > 0) return null;
    if (this.nibblesLeft > 0) {
      this.nibblesLeft--;
      this.phase = 'nibble';
      this.dip = 0.45;
      this.timer = 0.55 + rand() * 1.5;
      return 'nibble';
    }
    this.phase = 'bite';
    this.dip = 1;
    this.biteWindow = 0.95;
    return 'bite';
  }

  // Player pressed hook. Returns 'hooked' | 'scared' | 'nothing'.
  tryHook(rand) {
    if (this.phase === 'bite') return 'hooked';
    if (this.phase === 'nibble' || this.phase === 'waiting') {
      return rand() < 0.72 ? 'scared' : 'nothing';
    }
    return 'nothing';
  }

  reset() {
    this.phase = 'idle';
    this.power = 0;
    this.dip = 0;
    this.bobber.x = ANGLER.rodTipX;
    this.bobber.y = ANGLER.rodTipY;
  }
}
