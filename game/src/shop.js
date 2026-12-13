// Gear shop: three upgrade tracks (rod / line / bait), four tiers each.
// Buying is instant; the new stat applies to the very next cast.
import { GEAR } from './config.js';

export class Shop {
  constructor() {
    this.tier = { rod: 0, line: 0, bait: 0 };
  }

  stat(track) { return GEAR[track].tiers[this.tier[track]].stat; }
  current(track) { return GEAR[track].tiers[this.tier[track]]; }
  next(track) {
    const t = this.tier[track];
    return t + 1 < GEAR[track].tiers.length ? GEAR[track].tiers[t + 1] : null;
  }

  // Returns 'bought' | 'maxed' | 'broke'.
  buy(track, log) {
    const next = this.next(track);
    if (!next) return 'maxed';
    if (!log.spend(next.price)) return 'broke';
    this.tier[track]++;
    return 'bought';
  }

  // Rare-species multiplier from bait tier (lures attract the odd ones).
  rareBoost(spot) {
    return spot.rare * (0.75 + this.tier.bait * 0.45);
  }
}
