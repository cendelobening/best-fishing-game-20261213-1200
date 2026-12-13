// HUD, right-hand panel (spots + catch log + gear shop), meters, catch card
// and banners. Clickable regions are pushed into game.hitboxes each frame.
import { GEAR, SPOTS, VIEW, ZONES } from './config.js';
import { drawFish } from './render-fish.js';

const INK = '#f4ecd9';
const DIM = '#b9c4d4';
const PANEL_BG = 'rgba(16,24,40,0.92)';
const CARD_BG = 'rgba(28,40,62,0.95)';
const GOLD = '#f2b64f';
const TEAL = '#3ec6b8';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = INK, weight = 600, align = 'left') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, g, pal) {
  ctx.fillStyle = 'rgba(10,16,30,0.88)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.hudH);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, VIEW.hudH - 3, VIEW.w, 3);

  text(ctx, '🌅 DUSKLINE ANGLER', 16, 27, 21, GOLD, 800);
  text(ctx, `Day ${g.day}`, 268, 27, 17, INK, 700);

  // Clock: sun-track bar with phase name.
  const cx = 340, cw = 190;
  text(ctx, `${phaseIcon(pal.phase.id)} ${pal.phase.name}`, cx, 16, 13, DIM, 700);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, cx, 28, cw, 9, 4); ctx.fill();
  const grad = ctx.createLinearGradient(cx, 0, cx + cw, 0);
  grad.addColorStop(0, '#c96f4a'); grad.addColorStop(0.35, '#7ec8e3');
  grad.addColorStop(0.7, '#b5446e'); grad.addColorStop(1, '#2c4a8a');
  ctx.fillStyle = grad;
  roundRect(ctx, cx, 28, cw * Math.min(1, g.clock), 9, 4); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx + cw * Math.min(1, g.clock), 32.5, 6, 0, Math.PI * 2); ctx.fill();

  text(ctx, `🎣 Caught: ${g.log.dayCount}`, 566, 27, 17, INK, 700);
  text(ctx, `⚖ ${g.log.dayWeight.toFixed(1)} kg`, 706, 27, 16, DIM, 600);
  text(ctx, `Day value $${g.log.dayValue} / $${g.target}`, 806, 27, 16,
    g.log.dayValue >= g.target ? TEAL : INK, 700);
  text(ctx, `💰 $${g.log.wallet}`, VIEW.w - 16, 27, 19, GOLD, 800, 'right');
}

function phaseIcon(id) {
  return { dawn: '🌄', morn: '🌤', noon: '☀️', dusk: '🌇', night: '🌙' }[id] || '🕐';
}

export function drawPanel(ctx, g) {
  const x = VIEW.panelX, w = VIEW.panelW;
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(x, VIEW.hudH, w, VIEW.h - VIEW.hudH);
  ctx.fillStyle = 'rgba(242,182,79,0.5)';
  ctx.fillRect(x, VIEW.hudH, 2, VIEW.h - VIEW.hudH);
  g.hitboxes.length = 0;

  // Spot selector (2x2).
  text(ctx, 'FISHING SPOT', x + 16, VIEW.hudH + 22, 12, DIM, 800);
  SPOTS.forEach((spot, i) => {
    const bx = x + 14 + (i % 2) * 152;
    const by = VIEW.hudH + 36 + Math.floor(i / 2) * 44;
    const active = i === g.spotIdx;
    ctx.fillStyle = active ? '#2c5f6e' : CARD_BG;
    roundRect(ctx, bx, by, 146, 38, 8); ctx.fill();
    if (active) { ctx.strokeStyle = TEAL; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, `${spot.key}  ${spot.name}`, bx + 10, by + 19, 13.5, active ? '#fff' : DIM, 700);
    g.hitboxes.push({ x: bx, y: by, w: 146, h: 38, action: 'spot', index: i });
  });
  text(ctx, SPOTS[g.spotIdx].blurb, x + 16, VIEW.hudH + 140, 12, DIM, 500);

  // Tabs.
  const tabY = VIEW.hudH + 158;
  for (const [id, label] of [['log', '📒 Catch Log'], ['shop', '🛒 Gear Shop']]) {
    const bx = x + 14 + (id === 'shop' ? 152 : 0);
    const active = g.tab === id;
    ctx.fillStyle = active ? GOLD : CARD_BG;
    roundRect(ctx, bx, tabY, 146, 36, 8); ctx.fill();
    text(ctx, label, bx + 73, tabY + 18, 14.5, active ? '#2a1e08' : DIM, 800, 'center');
    g.hitboxes.push({ x: bx, y: tabY, w: 146, h: 36, action: 'tab', tab: id });
  }

  if (g.tab === 'log') drawLogTab(ctx, g, tabY + 48);
  else drawShopTab(ctx, g, tabY + 48);
}

function drawLogTab(ctx, g, top) {
  const x = VIEW.panelX;
  // Day ledger summary.
  ctx.fillStyle = CARD_BG;
  roundRect(ctx, x + 14, top, 300, 86, 10); ctx.fill();
  text(ctx, `TODAY'S LEDGER — DAY ${g.day}`, x + 28, top + 18, 12, DIM, 800);
  text(ctx, `${g.log.dayCount} fish · ${g.log.dayWeight.toFixed(1)} kg`, x + 28, top + 42, 17, INK, 700);
  text(ctx, `$${g.log.dayValue}`, x + 286, top + 42, 24, GOLD, 800, 'right');
  const frac = Math.min(1, g.log.dayValue / g.target);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x + 28, top + 62, 272, 10, 5); ctx.fill();
  ctx.fillStyle = frac >= 1 ? TEAL : GOLD;
  if (frac > 0) { roundRect(ctx, x + 28, top + 62, 272 * frac, 10, 5); ctx.fill(); }
  text(ctx, frac >= 1 ? '✓ Day target reached!' : `Target $${g.target} before night ends`,
    x + 28, top + 82, 11.5, frac >= 1 ? TEAL : DIM, 600);

  let y = top + 112;
  if (g.log.entries.length === 0) {
    text(ctx, 'No catches yet — cast a line!', x + 16, y + 10, 14, DIM, 600);
    text(ctx, 'Hold SPACE to charge, release to cast.', x + 16, y + 34, 12.5, DIM, 500);
  }
  for (const e of g.log.entries.slice(0, 8)) {
    ctx.fillStyle = e.species.colors[0];
    ctx.beginPath(); ctx.arc(x + 26, y + 12, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, e.species.name, x + 42, y + 12, 14.5, INK, 700);
    text(ctx, `${e.kg.toFixed(2)} kg · ${e.spot}`, x + 42, y + 30, 11.5, DIM, 500);
    text(ctx, `$${e.value}`, x + 300, y + 16, 16, GOLD, 800, 'right');
    y += 41;
  }
  const footY = VIEW.h - 44;
  text(ctx, `Species found ${g.log.speciesSeen.size}/10`, x + 16, footY, 12.5, DIM, 600);
  if (g.log.best) {
    text(ctx, `Best: ${g.log.best.species.name} ${g.log.best.kg.toFixed(1)} kg`,
      x + 312, footY, 12.5, DIM, 600, 'right');
  }
}

function drawShopTab(ctx, g, top) {
  const x = VIEW.panelX;
  text(ctx, `Wallet  💰 $${g.log.wallet}`, x + 16, top + 6, 16, GOLD, 800);
  text(ctx, 'catches sell instantly', x + 312, top + 6, 11.5, DIM, 500, 'right');
  let y = top + 26;
  for (const track of ['rod', 'line', 'bait']) {
    const def = GEAR[track];
    const cur = g.shop.current(track);
    const next = g.shop.next(track);
    ctx.fillStyle = CARD_BG;
    roundRect(ctx, x + 14, y, 300, 104, 10); ctx.fill();
    text(ctx, `${def.icon} ${def.label}`, x + 28, y + 20, 15, INK, 800);
    // Tier pips.
    for (let i = 0; i < def.tiers.length; i++) {
      ctx.fillStyle = i <= g.shop.tier[track] ? TEAL : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(x + 236 + i * 18, y + 20, 6, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, cur.name, x + 28, y + 44, 15.5, GOLD, 700);
    text(ctx, cur.note, x + 28, y + 64, 12, DIM, 500);
    if (next) {
      const afford = g.log.wallet >= next.price;
      text(ctx, `Next: ${next.name}`, x + 28, y + 88, 12.5, DIM, 600);
      ctx.fillStyle = afford ? TEAL : 'rgba(255,255,255,0.14)';
      roundRect(ctx, x + 196, y + 72, 104, 26, 7); ctx.fill();
      text(ctx, `BUY  $${next.price}`, x + 248, y + 85, 13.5, afford ? '#06231f' : DIM, 800, 'center');
      g.hitboxes.push({ x: x + 196, y: y + 72, w: 104, h: 26, action: 'buy', track });
    } else {
      text(ctx, '★ Best in class', x + 28, y + 88, 12.5, TEAL, 700);
    }
    y += 116;
  }
  text(ctx, 'Rod = cast + control · Line = tension limit', x + 16, y + 4, 11.5, DIM, 500);
  text(ctx, 'Bait = faster bites, rarer fish', x + 16, y + 22, 11.5, DIM, 500);
}

// Power meter while charging; predicted landing zone labelled.
export function drawPowerMeter(ctx, g, reach) {
  const x = 330, y = VIEW.h - 96, w = 420, h = 20;
  ctx.fillStyle = 'rgba(10,16,30,0.78)';
  roundRect(ctx, x - 14, y - 34, w + 28, 74, 12); ctx.fill();
  text(ctx, `CAST POWER — lands in the ${ZONES[reach.zone]}`, x, y - 18, 14, INK, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, TEAL); grad.addColorStop(0.65, GOLD); grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (g.cast.power > 0) { roundRect(ctx, x, y, w * g.cast.power / 100, h, 8); ctx.fill(); }
  // Zone ticks.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const fx of [0.38, 0.72]) ctx.fillRect(x + w * fx - 1, y - 3, 2, h + 6);
  text(ctx, 'release to cast!', x + w, y - 18, 12.5, DIM, 600, 'right');
}

// Tension meter during the fight, with the line's safe limit marked.
export function drawTensionMeter(ctx, g) {
  const f = g.fight;
  const x = 300, y = VIEW.h - 96, w = 480, h = 22;
  ctx.fillStyle = 'rgba(10,16,30,0.78)';
  roundRect(ctx, x - 14, y - 36, w + 28, 78, 12); ctx.fill();
  const label = f.surgeState === 'surging' ? '⚠ SURGE! Ease off!'
    : f.surgeState === 'warning' ? '…it is about to run…'
    : 'LINE TENSION — hold to reel, release to ease';
  text(ctx, label, x, y - 19, 14.5, f.danger ? '#ff7a5c' : INK, 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const frac = Math.min(1, f.tension / 140);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, TEAL); grad.addColorStop(0.55, GOLD); grad.addColorStop(1, '#e4572e');
  ctx.fillStyle = grad;
  if (frac > 0) { roundRect(ctx, x, y, w * frac, h, 8); ctx.fill(); }
  const limitX = x + w * (f.limit / 140);
  ctx.fillStyle = '#ff4d4d';
  ctx.fillRect(limitX - 1.5, y - 5, 3, h + 10);
  text(ctx, 'snap limit', limitX, y + h + 13, 11, '#ff9a8a', 700, 'center');
  text(ctx, `${Math.round(f.tension)}`, x + w, y - 19, 14, f.danger ? '#ff7a5c' : DIM, 800, 'right');
}

// Big centre banner (HOOK!, SURGE!, escaped...) with a pop scale.
export function drawBanner(ctx, str, sub, t, color = GOLD) {
  const pop = 1 + Math.max(0, 0.35 - t * 0.9);
  ctx.save();
  ctx.translate(VIEW.panelX / 2, 150);
  ctx.scale(pop, pop);
  ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(8,12,24,0.75)';
  ctx.strokeText(str, 0, 0);
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 0);
  if (sub) text(ctx, sub, 0, 44, 17, '#fff', 700, 'center');
  ctx.restore();
}

// Catch card: the landed fish, its weight and what the stall paid.
export function drawCatchCard(ctx, g) {
  const c = g.catchCard;
  if (!c) return;
  const w = 400, h = 196;
  const x = VIEW.panelX / 2 - w / 2;
  const y = 168 + Math.max(0, (0.25 - c.t) * 60);
  ctx.fillStyle = 'rgba(12,20,36,0.94)';
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = c.entry.species.rarity <= 2.5 ? GOLD : TEAL;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, c.entry.species.rarity <= 2.5 ? '★ RARE CATCH! ★' : 'CAUGHT!', x + w / 2, y + 28, 15,
    c.entry.species.rarity <= 2.5 ? GOLD : TEAL, 800, 'center');
  drawFish(ctx, c.entry.species, x + w / 2, y + 84, 150, 1, g.world.t);
  text(ctx, c.entry.species.name, x + w / 2, y + 132, 26, INK, 800, 'center');
  text(ctx, `${c.entry.kg.toFixed(2)} kg   ·   sold for $${c.entry.value}   ·   day total $${g.log.dayValue}`,
    x + w / 2, y + 162, 15, DIM, 600, 'center');
  text(ctx, 'press SPACE to cast again', x + w / 2, y + 182, 12, DIM, 500, 'center');
}

export function drawHintBar(ctx, str) {
  ctx.fillStyle = 'rgba(10,16,30,0.72)';
  ctx.fillRect(0, VIEW.h - 34, VIEW.panelX, 34);
  text(ctx, str, VIEW.panelX / 2, VIEW.h - 17, 14, INK, 600, 'center');
}

export function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,22,0.72)';
  ctx.fillRect(0, 0, VIEW.panelX, VIEW.h);
  const w = 460, h = 300;
  const x = VIEW.panelX / 2 - w / 2, y = VIEW.h / 2 - h / 2;
  ctx.fillStyle = 'rgba(16,24,42,0.97)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  const won = g.dayEndValue >= g.dayEndTarget;
  text(ctx, `🌙 Day ${g.day - 1} is done`, x + w / 2, y + 44, 30, INK, 800, 'center');
  text(ctx, won ? 'The stall keeper tips his hat. Target smashed!'
    : 'A quiet day. The fish will be back tomorrow.',
    x + w / 2, y + 80, 15, DIM, 600, 'center');
  text(ctx, `${g.dayEndCount} fish caught`, x + w / 2, y + 128, 19, INK, 700, 'center');
  text(ctx, `Day value  $${g.dayEndValue}  /  $${g.dayEndTarget} target`,
    x + w / 2, y + 162, 19, won ? TEAL : GOLD, 800, 'center');
  text(ctx, `Wallet $${g.log.wallet} · Species found ${g.log.speciesSeen.size}/10`,
    x + w / 2, y + 196, 15, DIM, 600, 'center');
  text(ctx, `Day ${g.day} target: $${g.target} — press SPACE to fish at dawn`,
    x + w / 2, y + 248, 15.5, INK, 700, 'center');
}
