// Duskline Angler — a day of fishing from dawn to night.
// Cast with a power meter, read the bobber (nibbles lie, the plunge is real),
// then fight the fish on a tension line. Sell catches, upgrade gear, chase
// the day's target across four spots as the light changes the species mix.
import { ANGLER, DAY_LENGTH, DAY_TARGET_BASE, SPOTS, VIEW, ZONES } from './config.js';
import { SPECIES, fishValue, pickSpecies, rollWeight } from './species.js';
import { World, makeRng, paletteAt } from './world.js';
import { Cast } from './cast.js';
import { Fight } from './fight.js';
import { CatchLog } from './log.js';
import { Shop } from './shop.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawAngler, drawFish } from './render-fish.js';
import { drawDock, drawRipplesAndSplashes, drawScenery, drawSky, drawWater } from './render-water.js';
import {
  drawBanner, drawCatchCard, drawDayEnd, drawHintBar, drawHud, drawPanel,
  drawPowerMeter, drawTensionMeter,
} from './render-ui.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

class Game {
  constructor(ctx) {
    this.ctx = ctx;
    this.rand = makeRng(seed * 7919 + 13);
    this.world = new World(this.rand);
    this.cast = new Cast();
    this.fight = null;
    this.log = new CatchLog();
    this.shop = new Shop();
    this.sound = new SoundBank();
    this.spotIdx = 0;
    this.tab = 'log';
    this.clock = 0.04;               // day fraction 0..1
    this.day = 1;
    this.target = DAY_TARGET_BASE;
    this.state = 'idle';             // idle|charging|flying|waiting|fighting|caught|dayend
    this.banner = null;              // {text, sub, t, color}
    this.pendingBanner = null;       // shown after the catch card is dismissed
    this.lastWeather = 'clear';
    this.catchCard = null;           // {entry, t}
    this.hitboxes = [];
    this.hooked = null;              // {species, kg} chosen at bite time
    this.reelClickT = 0;
    this.dayEndValue = 0;
    this.dayEndCount = 0;
    this.dayEndTarget = this.target;
    this.input = new Input(ctx.canvas, this);
    if (shot) this.setupShot(shot);
  }

  get spot() { return SPOTS[this.spotIdx]; }
  get palette() { return paletteAt(this.clock); }

  // ---- input callbacks -------------------------------------------------
  onActionDown() {
    this.sound.ensure();
    if (this.state === 'idle') {
      this.cast.startCharge();
      this.state = 'charging';
    } else if (this.state === 'waiting') {
      const result = this.cast.tryHook(this.rand);
      if (result === 'hooked') this.startFight();
      else if (result === 'scared') {
        this.banner = { text: 'Too soon!', sub: 'You yanked at a nibble and scared it off.', t: 0, color: '#ff9a8a' };
        this.sound.splashBig();
        this.world.splash(this.cast.bobber.x, VIEW.waterY + 6, 10, 0.7);
        this.resetCast();
      }
    } else if (this.state === 'caught') {
      this.catchCard = null;
      this.state = 'idle';
      if (this.pendingBanner) {
        this.banner = { ...this.pendingBanner, t: 0 };
        this.pendingBanner = null;
      }
    } else if (this.state === 'dayend') {
      this.state = 'idle';
    }
  }

  onActionUp() {
    if (this.state === 'charging') {
      this.cast.release(this.shop.stat('rod'), this.spot);
      this.state = 'flying';
      this.sound.castWhoosh();
    }
  }

  onKey(code) {
    this.sound.ensure();
    if (code === 'KeyM') {
      this.sound.muted = !this.sound.muted;
      this.banner = { text: this.sound.muted ? '🔇 Sound off' : '🔊 Sound on', sub: '', t: 0, color: '#f4ecd9' };
    } else if (code === 'KeyL' || code === 'Tab') {
      this.tab = this.tab === 'log' ? 'shop' : 'log';
    } else if (code === 'KeyB') {
      this.tab = 'shop';
    } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
      this.switchSpot(Number(code.slice(-1)) - 1);
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      this.switchSpot((this.spotIdx + 1) % SPOTS.length);
    } else if (code === 'ArrowLeft' || code === 'KeyA') {
      this.switchSpot((this.spotIdx + SPOTS.length - 1) % SPOTS.length);
    }
  }

  onPanelClick(x, y) {
    for (const hit of this.hitboxes) {
      if (x < hit.x || x > hit.x + hit.w || y < hit.y || y > hit.y + hit.h) continue;
      this.sound.ensure();
      if (hit.action === 'spot') this.switchSpot(hit.index);
      else if (hit.action === 'tab') { this.tab = hit.tab; this.sound.nibble(); }
      else if (hit.action === 'buy') {
        const result = this.shop.buy(hit.track, this.log);
        if (result === 'bought') {
          this.sound.coin();
          this.banner = { text: `✨ ${this.shop.current(hit.track).name}`, sub: 'Equipped for your next cast.', t: 0, color: '#3ec6b8' };
        } else if (result === 'broke') {
          this.sound.denied();
          this.banner = { text: 'Not enough coin', sub: 'Land a few more fish first.', t: 0, color: '#ff9a8a' };
        }
      }
      return true;
    }
    return false;
  }

  switchSpot(i) {
    if (i === this.spotIdx) return;
    if (this.state === 'fighting' || this.state === 'flying') return;
    this.spotIdx = i;
    this.resetCast();
    this.state = 'idle';
    this.banner = { text: this.spot.name, sub: this.spot.blurb, t: 0, color: '#f4ecd9' };
    this.sound.plip();
  }

  resetCast() {
    this.cast.reset();
    this.fight = null;
    this.hooked = null;
  }

  // ---- flow ------------------------------------------------------------
  startFight() {
    const species = pickSpecies(
      this.spot, this.palette.phase.id, this.cast.zone,
      this.shop.rareBoost(this.spot), this.rand,
    );
    const kg = rollWeight(species, this.rand);
    this.hooked = { species, kg };
    this.fight = new Fight(
      species, kg, this.cast.bobber.x,
      this.shop.stat('rod'), this.shop.stat('line'), this.rand,
    );
    this.state = 'fighting';
    this.banner = { text: 'HOOKED!', sub: 'Hold to reel — ease off when it surges!', t: 0, color: '#f2b64f' };
    this.sound.hookSet();
    this.world.splash(this.cast.bobber.x, VIEW.waterY + 6, 20, 1.1);
  }

  landFish() {
    const { species, kg } = this.hooked;
    const value = fishValue(species, kg);
    const isNewSpecies = !this.log.speciesSeen.has(species.id);
    const isPersonalBest = !this.log.best || kg > this.log.best.kg;
    const entry = this.log.record(species, kg, value, this.spot.name, this.palette.phase.name, this.day);
    if (isNewSpecies && this.log.totalCount > 1) {
      this.pendingBanner = {
        text: `📖 New species: ${species.name}!`,
        sub: `Logbook: ${this.log.speciesSeen.size} of 10 species found.`,
        t: 0, color: '#3ec6b8',
      };
    } else if (isPersonalBest && this.log.totalCount > 1) {
      this.pendingBanner = {
        text: '🏆 Personal best!',
        sub: `${kg.toFixed(2)} kg — your heaviest fish yet.`,
        t: 0, color: '#f2b64f',
      };
    }
    this.catchCard = { entry, t: 0 };
    this.state = 'caught';
    this.sound.landed(species.rarity <= 2.5);
    this.world.splash(ANGLER.x + 120, VIEW.waterY + 8, 26, 1.3);
    this.resetCast();
    this.state = 'caught';
  }

  endDay() {
    this.dayEndValue = this.log.dayValue;
    this.dayEndCount = this.log.dayCount;
    this.dayEndTarget = this.target;
    this.day++;
    this.target = Math.round(DAY_TARGET_BASE * Math.pow(1.45, this.day - 1));
    this.clock = 0.02;
    this.log.newDay();
    this.resetCast();
    this.catchCard = null;
    this.state = 'dayend';
  }

  update(dt) {
    this.world.update(dt);
    if (this.world.weather !== this.lastWeather && this.state === 'idle') {
      this.lastWeather = this.world.weather;
      const notes = {
        clear: ['☀️ Skies clearing', 'Calm water, patient fish.'],
        breeze: ['🍃 A breeze picks up', 'Ripples stir the surface — bites come a little sooner.'],
        drizzle: ['🌦 Light drizzle', 'Rain rings the water. Fish feed boldly now!'],
      };
      const [text, sub] = notes[this.world.weather];
      this.banner = { text, sub, t: 0, color: '#f4ecd9' };
    } else {
      this.lastWeather = this.world.weather;
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > 2.1) this.banner = null;
    }
    if (this.catchCard) this.catchCard.t += dt;

    if (this.state !== 'dayend' && !shot) {
      this.clock += dt / DAY_LENGTH;
      if (this.clock >= 1) { this.endDay(); return; }
    }

    if (this.state === 'charging') {
      this.cast.updateCharge(dt);
    } else if (this.state === 'flying') {
      if (this.cast.updateFlight(dt) === 'landed') {
        this.state = 'waiting';
        this.cast.armBite(this.spot, this.shop.stat('bait'), this.world.weather, this.rand);
        this.sound.plip();
        this.world.splash(this.cast.bobber.x, VIEW.waterY + 5, 12, 0.8);
        this.banner = {
          text: `${ZONES[this.cast.zone]}`,
          sub: 'Watch the bobber… nibbles lie, the plunge is real.',
          t: 0, color: '#f4ecd9',
        };
      }
    } else if (this.state === 'waiting') {
      const event = this.cast.updateWait(dt, this.rand);
      if (event === 'nibble') {
        this.sound.nibble();
        this.world.ripple(this.cast.bobber.x, VIEW.waterY + 7, 30);
      } else if (event === 'bite') {
        this.sound.biteAlarm();
        this.world.splash(this.cast.bobber.x, VIEW.waterY + 6, 14, 0.9);
        this.banner = { text: 'HOOK! 🎣', sub: 'SPACE / click — now!', t: 0, color: '#ff7a5c' };
      } else if (event === 'escaped') {
        this.banner = { text: 'It got away…', sub: 'Strike the instant the bobber plunges.', t: 0, color: '#ff9a8a' };
        this.resetCast();
        this.state = 'idle';
      }
    } else if (this.state === 'fighting') {
      const reeling = this.input.held;
      const event = this.fight.update(dt, reeling);
      if (reeling) {
        this.reelClickT -= dt;
        if (this.reelClickT <= 0) { this.sound.reelClick(); this.reelClickT = 0.09; }
      }
      if (event === 'warning') {
        this.world.splash(this.fight.x, VIEW.waterY + 6, 12, 0.9);
        this.sound.nibble();
      } else if (event === 'surge') {
        this.sound.surge();
        this.world.splash(this.fight.x, VIEW.waterY + 6, 24, 1.4);
      } else if (event === 'landed') {
        this.landFish();
      } else if (event === 'snapped') {
        this.sound.snap();
        this.banner = {
          text: '💥 Line snapped!',
          sub: `The ${this.hooked.species.name} took your hook. Ease off in surges.`,
          t: 0, color: '#ff7a5c',
        };
        this.world.splash(this.fight.x, VIEW.waterY + 6, 22, 1.2);
        this.resetCast();
        this.state = 'idle';
      }
      if (this.state === 'fighting' && this.rand() < dt * 6) {
        this.world.ripple(this.fight.x, VIEW.waterY + 8, 40);
      }
    }
    this.input.endFrame();
  }

  // ---- rendering ---------------------------------------------------------
  draw() {
    const ctx = this.ctx;
    const pal = this.palette;
    drawSky(ctx, pal, this.world);
    drawWater(ctx, pal, this.world, this.spot);
    drawScenery(ctx, pal, this.world, this.spot);
    drawRipplesAndSplashes(ctx, this.world);
    drawDock(ctx, pal);

    const bend = this.state === 'fighting' ? Math.min(1, this.fight.tension / 110)
      : this.state === 'charging' ? this.cast.power / 260 : 0.08;
    const tip = drawAngler(ctx, ANGLER.x, ANGLER.dockY, this.world.t, bend,
      this.state === 'fighting' && this.input.held);

    this.drawLineAndBobber(ctx, tip);
    if (this.state === 'fighting') this.drawFightingFish(ctx);
    if (this.state === 'charging') {
      const reach = this.cast.reach(this.shop.stat('rod'), this.spot);
      this.drawCastPreview(ctx, tip, reach);
      drawPowerMeter(ctx, this, reach);
    }
    if (this.state === 'fighting') drawTensionMeter(ctx, this);

    drawHud(ctx, this, pal);
    drawPanel(ctx, this);
    drawCatchCard(ctx, this);
    if (this.state === 'dayend') drawDayEnd(ctx, this);
    if (this.banner && this.state !== 'caught') {
      drawBanner(ctx, this.banner.text, this.banner.sub, this.banner.t, this.banner.color);
    }
    drawHintBar(ctx, this.hint());
  }

  hint() {
    switch (this.state) {
      case 'idle': return 'Hold SPACE / mouse to charge your cast · 1–4 change spot · L log/shop · M mute';
      case 'charging': return 'Release to cast — deeper water, bigger fish';
      case 'flying': return '…';
      case 'waiting': return this.cast.phase === 'bite'
        ? 'HOOK NOW! SPACE / click!'
        : 'Wait for the plunge… striking at a nibble scares the fish';
      case 'fighting': return 'Hold to reel · release to ease tension · never reel through a surge';
      case 'caught': return 'SPACE to cast again · check the shop (B) for upgrades';
      case 'dayend': return 'SPACE to start the new day';
      default: return '';
    }
  }

  drawCastPreview(ctx, tip, reach) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const flight = 0.75 + this.cast.power / 160;
    const vx = (reach.x - tip.x) / flight;
    const vy = (VIEW.waterY - tip.y) / flight - 0.5 * 620 * flight;
    for (let i = 1; i <= 14; i++) {
      const t = (i / 14) * flight;
      const x = tip.x + vx * t;
      const y = tip.y + vy * t + 0.5 * 620 * t * t;
      ctx.globalAlpha = 0.75 - i * 0.04;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#f2b64f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(reach.x, VIEW.waterY + 7, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawLineAndBobber(ctx, tip) {
    const b = this.cast.bobber;
    ctx.save();
    if (this.state === 'idle' || this.state === 'caught' || this.state === 'dayend') {
      // Line hangs slack from the rod tip.
      ctx.strokeStyle = 'rgba(240,246,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x + 8, tip.y + 52, tip.x + 2, tip.y + 92 + Math.sin(this.world.t * 2) * 3);
      ctx.stroke();
      this.drawBobber(ctx, tip.x + 2, tip.y + 96 + Math.sin(this.world.t * 2) * 3, 0);
    } else if (this.state === 'charging') {
      ctx.strokeStyle = 'rgba(240,246,255,0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo(tip.x - 26, tip.y + 30, tip.x - 44, tip.y + 66);
      ctx.stroke();
      this.drawBobber(ctx, tip.x - 44, tip.y + 70, 0);
    } else {
      const target = this.state === 'fighting'
        ? { x: this.fight.x - 10, y: this.fight.y - 6 }
        : { x: b.x, y: b.y };
      const tension = this.state === 'fighting' ? this.fight.tensionFrac : 0.25;
      const sag = (1 - tension) * 46;
      ctx.strokeStyle = this.state === 'fighting' && this.fight.danger
        ? 'rgba(255,110,80,0.95)' : 'rgba(240,246,255,0.85)';
      ctx.lineWidth = this.state === 'fighting' ? 2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag - 30, target.x, target.y);
      ctx.stroke();
      if (this.state !== 'fighting') {
        const dipY = this.cast.dip * 13;
        const bobY = VIEW.waterY + 4 + Math.sin(this.world.t * 2.6) * 2 + dipY;
        this.drawBobber(ctx, b.x, this.state === 'flying' ? b.y : bobY, this.cast.dip);
        if (this.cast.phase === 'bite') {
          const pulse = 1 + Math.sin(this.world.t * 14) * 0.18;
          ctx.strokeStyle = '#ff7a5c';
          ctx.lineWidth = 3.4;
          ctx.beginPath();
          ctx.ellipse(b.x, VIEW.waterY + 7, 34 * pulse, 11 * pulse, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#ff7a5c';
          ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('!', b.x, VIEW.waterY - 34);
        }
      }
    }
    ctx.restore();
  }

  drawBobber(ctx, x, y, dip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(this.world.t * 3) * 0.12 + dip * 0.5);
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(20,26,40,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#e4572e';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
    ctx.fillStyle = '#f2b64f';
    ctx.beginPath(); ctx.arc(0, -19, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  drawFightingFish(ctx) {
    const f = this.fight;
    const size = 74 + Math.min(90, f.kg * 13);
    const leapTilt = f.leap > 0 ? Math.sin(f.leap * Math.PI) * -0.55 : Math.sin(this.world.t * 9) * 0.1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(leapTilt);
    ctx.translate(-f.x, -f.y);
    drawFish(ctx, f.species, f.x, f.y, size, -1, this.world.t * 1.6);
    ctx.restore();
    if (f.surgeState === 'warning') {
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('…!', f.x, f.y - 56);
    }
  }

  // ---- deterministic screenshot setups -----------------------------------
  setupShot(name) {
    const byId = (id) => SPECIES.find((s) => s.id === id);
    const seedLog = (rows) => {
      for (const [id, kg, spot, phase] of rows) {
        const sp = byId(id);
        this.log.record(sp, kg, fishValue(sp, kg), spot, phase, 1);
      }
    };
    if (name === 'cover') {
      this.clock = 0.74;                 // dusk
      this.spotIdx = 3;                  // Lantern Cove
      this.tab = 'log';
      seedLog([
        ['perch', 0.82, 'Old Pier', 'Morning'],
        ['bream', 1.24, 'Old Pier', 'Morning'],
        ['trout', 1.86, 'Deepwater Lake', 'Midday'],
        ['pike', 2.64, 'Reed Estuary', 'Midday'],
        ['eel', 0.94, 'Reed Estuary', 'Dusk'],
        ['perch', 0.67, 'Old Pier', 'Dusk'],
        ['koi', 2.18, 'Lantern Cove', 'Dusk'],
      ]);
      this.shop.tier = { rod: 1, line: 1, bait: 1 };
      const species = byId('koi');
      this.hooked = { species, kg: 2.9 };
      this.fight = new Fight(species, 2.9, 640, this.shop.stat('rod'), this.shop.stat('line'), this.rand);
      this.fight.tension = 52;
      this.fight.leap = 0.42;
      this.fight.y = VIEW.waterY - 38;
      this.state = 'fighting';
      this.banner = { text: 'HOOKED!', sub: 'A Lantern Koi on the line!', t: 0.4, color: '#f2b64f' };
      this.world.splash(640, VIEW.waterY + 6, 22, 1.3);
    } else if (name === 'cast') {
      this.clock = 0.24;                 // morning
      this.spotIdx = 0;
      this.tab = 'log';
      seedLog([['perch', 0.74, 'Old Pier', 'Morning'], ['minnow', 0.21, 'Old Pier', 'Morning']]);
      this.cast.startCharge();
      this.cast.power = 68;
      this.state = 'charging';
    } else if (name === 'fight') {
      this.clock = 0.9;                  // night
      this.spotIdx = 2;                  // Deepwater Lake
      this.tab = 'log';
      seedLog([
        ['trout', 2.2, 'Deepwater Lake', 'Dusk'],
        ['catfish', 4.6, 'Deepwater Lake', 'Night'],
        ['bream', 1.1, 'Old Pier', 'Morning'],
        ['pike', 3.1, 'Reed Estuary', 'Dusk'],
      ]);
      this.shop.tier = { rod: 2, line: 1, bait: 2 };
      const species = byId('sturgeon');
      this.hooked = { species, kg: 7.4 };
      this.fight = new Fight(species, 7.4, 700, this.shop.stat('rod'), this.shop.stat('line'), this.rand);
      this.fight.tension = 84;
      this.fight.surgeState = 'surging';
      this.fight.leap = 0.5;
      this.fight.y = VIEW.waterY - 46;
      this.state = 'fighting';
      this.banner = { text: 'SURGE!', sub: 'Ease off or the line snaps!', t: 0.3, color: '#ff7a5c' };
      this.world.splash(700, VIEW.waterY + 6, 28, 1.6);
    } else if (name === 'shop') {
      this.clock = 0.7;                  // dusk
      this.spotIdx = 1;
      this.tab = 'shop';
      seedLog([
        ['pike', 3.42, 'Reed Estuary', 'Dusk'],
        ['trout', 1.54, 'Deepwater Lake', 'Midday'],
        ['perch', 0.91, 'Old Pier', 'Morning'],
        ['bream', 1.38, 'Old Pier', 'Morning'],
        ['eel', 1.12, 'Reed Estuary', 'Dusk'],
      ]);
      this.shop.tier = { rod: 1, line: 0, bait: 1 };
      this.state = 'idle';
      this.banner = { text: 'Reed Estuary', sub: 'Spend the day’s earnings on better gear.', t: 0.5, color: '#f4ecd9' };
    }
    this.world.t = 12.5; // fixed animation phase for stable shots
  }
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = new Game(ctx);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) game.update(dt);
  else { game.world.update(dt * 0.35); game.input.endFrame(); }
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
