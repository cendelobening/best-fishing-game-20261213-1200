// The fight: reel to pull the fish in, but reeling (and especially reeling
// through a telegraphed surge) spikes line tension. Let tension fall by
// easing off; if it stays over the line's limit, the line snaps.
import { ANGLER, VIEW } from './config.js';

export class Fight {
  constructor(species, kg, startX, rodStat, lineLimit, rand) {
    this.species = species;
    this.kg = kg;
    this.x = startX;                       // fish position on the water
    this.y = VIEW.waterY + 26;
    this.distance = Math.max(60, startX - (ANGLER.x + 90));
    this.tension = 18;
    this.limit = lineLimit;
    this.rodStat = rodStat;
    this.stamina = 0.55 + species.fight * 0.55 + kg * 0.05;
    this.surgeTimer = 1.4 + rand() * 2.2;  // time until next surge telegraph
    this.surgeState = 'calm';              // calm | warning | surging
    this.surgeLeft = 0;
    this.overTime = 0;                     // seconds spent over the limit
    this.leap = 0;                         // 0..1 leap arc for rendering
    this.rand = rand;
    this.time = 0;
  }

  // Returns 'landed' | 'snapped' | 'surge' | 'warning' | null.
  update(dt, reeling) {
    this.time += dt;
    const f = this.species.fight;
    let event = null;

    // Surge cycle: warning splash, then a hard run away from the dock.
    if (this.surgeState === 'calm') {
      this.surgeTimer -= dt * (0.7 + this.stamina * 0.6);
      if (this.surgeTimer <= 0) {
        this.surgeState = 'warning';
        this.surgeLeft = 0.55;
        event = 'warning';
      }
    } else if (this.surgeState === 'warning') {
      this.surgeLeft -= dt;
      if (this.surgeLeft <= 0) {
        this.surgeState = 'surging';
        this.surgeLeft = 0.8 + this.rand() * 0.7;
        this.leap = 0.001;
        event = 'surge';
      }
    } else {
      this.surgeLeft -= dt;
      if (this.surgeLeft <= 0) {
        this.surgeState = 'calm';
        this.surgeTimer = (1.6 + this.rand() * 2.6) / Math.max(0.35, this.stamina);
      }
    }
    if (this.leap > 0) {
      this.leap += dt * 1.7;
      if (this.leap >= 1) this.leap = 0;
    }

    const surging = this.surgeState === 'surging';
    if (reeling) {
      const pull = (46 + this.rodStat * 30) * (1.25 - Math.min(0.75, this.stamina * 0.55));
      this.distance -= pull * dt * (surging ? 0.25 : 1);
      this.tension += dt * (16 + f * 15) * (surging ? 2.5 : 1) / this.rodStat;
      this.stamina -= dt * 0.055;
    } else {
      this.tension -= dt * 34;
      if (surging) this.distance += dt * 55 * f * this.stamina;
      else this.distance += dt * 5 * f;
      this.stamina -= dt * 0.012;
    }
    if (surging && !reeling) this.tension += dt * 7 * f;
    this.tension = Math.max(0, Math.min(140, this.tension));
    this.stamina = Math.max(0.12, this.stamina);
    this.distance = Math.min(640, this.distance);

    // Fish position follows distance; it thrashes near the surface.
    this.x = ANGLER.x + 90 + this.distance;
    const thrash = Math.sin(this.time * (surging ? 13 : 6)) * (surging ? 9 : 4);
    this.y = VIEW.waterY + 24 + thrash - Math.sin(Math.min(1, this.leap) * Math.PI) * 74;

    if (this.tension > this.limit) {
      this.overTime += dt;
      if (this.overTime > 0.45) return 'snapped';
    } else {
      this.overTime = Math.max(0, this.overTime - dt * 2);
    }
    if (this.distance <= 4) return 'landed';
    return event;
  }

  get tensionFrac() { return Math.min(1, this.tension / this.limit); }
  get danger() { return this.tension > this.limit * 0.85; }
}
