// All drawing: the arena, pebbled ice, house rings, granite stones, brush trail,
// scoreboard, weight meter and overlays. Canvas 2D, no images, everything procedural.
import { SHEET, STONE_RADIUS, TEAMS, VIEW, WEIGHTS } from './config.js';
import { countingStones } from './rules.js';

const SCALE = 40;                 // pixels per metre
const ORIGIN_X = 64;              // pixel of SHEET.left
const CENTRE_Y = 352;             // pixel of the centre line

export function toPx(x, y) {
  return { x: ORIGIN_X + (x - SHEET.left) * SCALE, y: CENTRE_Y - y * SCALE };
}
export function toMetres(px, py) {
  return { x: (px - ORIGIN_X) / SCALE + SHEET.left, y: (CENTRE_Y - py) / SCALE };
}

let icePattern = null;
function makeIcePattern(ctx) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#dceef7';
  g.fillRect(0, 0, 256, 256);
  let seed = 1234567;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 5200; i++) {           // pebble: the frozen droplets stones ride on
    const x = rnd() * 256, y = rnd() * 256, r = 0.6 + rnd() * 1.5;
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,190,215,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  for (let i = 0; i < 46; i++) {             // skate and broom scratches
    g.strokeStyle = `rgba(255,255,255,${0.05 + rnd() * 0.1})`;
    g.lineWidth = 1;
    const x = rnd() * 256, y = rnd() * 256, len = 20 + rnd() * 70, a = rnd() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  icePattern = ctx.createPattern(c, 'repeat');
  return icePattern;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawArena(ctx) {
  const grad = ctx.createRadialGradient(640, 330, 120, 640, 360, 900);
  grad.addColorStop(0, '#1d3557');
  grad.addColorStop(0.55, '#12233d');
  grad.addColorStop(1, '#081426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Floodlight glows over the sheet.
  for (const fx of [240, 640, 1040]) {
    const glow = ctx.createRadialGradient(fx, 150, 10, fx, 150, 330);
    glow.addColorStop(0, 'rgba(190,225,255,0.20)');
    glow.addColorStop(1, 'rgba(190,225,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 340, -60, 680, 620);
  }
  // Crowd speckle in the dark stands.
  let seed = 987654;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 700; i++) {
    const x = rnd() * VIEW.width;
    const y = rnd() < 0.72 ? 96 + rnd() * 46 : 566 + rnd() * 40;
    ctx.fillStyle = `rgba(${170 + rnd() * 70},${190 + rnd() * 50},${220 + rnd() * 35},${0.12 + rnd() * 0.3})`;
    ctx.fillRect(x, y, 2.4, 2.4);
  }
}

const BOARD_WORDS = ['AURORA ICE', 'BUTTON & BROOM', 'NORTHLIGHT', 'PEBBLE & POLISH', 'HOUSE RULES', 'HAMMER TIME'];

export function drawBoards(ctx) {
  const top = toPx(SHEET.left, SHEET.halfWidth).y - 30;
  const bottom = toPx(SHEET.left, -SHEET.halfWidth).y + 6;
  for (const y of [top, bottom]) {
    for (let i = 0; i < 6; i++) {
      const x = 52 + i * 198;
      const colours = ['#0e4d64', '#7a1f2b', '#14532d', '#5b3a8e', '#8a5a12', '#173f6e'];
      ctx.fillStyle = colours[i];
      roundRect(ctx, x, y, 190, 24, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '700 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(BOARD_WORDS[i], x + 95, y + 13);
    }
  }
}

export function drawIce(ctx) {
  const tl = toPx(SHEET.left, SHEET.halfWidth);
  const br = toPx(SHEET.right, -SHEET.halfWidth);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#dceef7';
  roundRect(ctx, tl.x - 8, tl.y - 8, br.x - tl.x + 16, br.y - tl.y + 16, 14);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, tl.x - 8, tl.y - 8, br.x - tl.x + 16, br.y - tl.y + 16, 14);
  ctx.clip();
  ctx.fillStyle = icePattern || makeIcePattern(ctx);
  ctx.fillRect(tl.x - 8, tl.y - 8, br.x - tl.x + 16, br.y - tl.y + 16);
  const sheen = ctx.createLinearGradient(tl.x, tl.y, br.x, br.y);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,140,190,0.16)');
  ctx.fillStyle = sheen;
  ctx.fillRect(tl.x - 8, tl.y - 8, br.x - tl.x + 16, br.y - tl.y + 16);
  drawHouse(ctx);
  drawLines(ctx);
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,60,100,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, tl.x - 8, tl.y - 8, br.x - tl.x + 16, br.y - tl.y + 16, 14);
  ctx.stroke();
}

function ring(ctx, radiusM, colour) {
  const c = toPx(SHEET.teeX, 0);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(c.x, c.y, radiusM * SCALE, 0, Math.PI * 2);
  ctx.fill();
}

export function drawHouse(ctx) {
  ring(ctx, SHEET.houseRadius, '#1d5fa8');       // 12-foot blue
  ring(ctx, SHEET.ring8, '#f4f8fb');             // 8-foot white
  ring(ctx, SHEET.ring4, '#c1272d');             // 4-foot red
  ring(ctx, SHEET.buttonRadius, '#f4f8fb');      // the button
  const c = toPx(SHEET.teeX, 0);
  ctx.strokeStyle = 'rgba(10,40,80,0.35)';
  ctx.lineWidth = 1.5;
  for (const r of [SHEET.houseRadius, SHEET.ring8, SHEET.ring4]) {
    ctx.beginPath(); ctx.arc(c.x, c.y, r * SCALE, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#123a63';
  ctx.beginPath(); ctx.arc(c.x, c.y, 3.2, 0, Math.PI * 2); ctx.fill();
}

export function drawLines(ctx) {
  const top = toPx(0, SHEET.halfWidth).y;
  const bottom = toPx(0, -SHEET.halfWidth).y;
  const vline = (xM, colour, width, dash = []) => {
    const x = toPx(xM, 0).x;
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
    ctx.setLineDash([]);
  };
  // Centre line the whole sheet.
  ctx.strokeStyle = 'rgba(18,58,99,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(toPx(SHEET.left, 0).x, CENTRE_Y);
  ctx.lineTo(toPx(SHEET.right, 0).x, CENTRE_Y);
  ctx.stroke();
  vline(SHEET.nearHogX, 'rgba(193,39,45,0.75)', 7);
  vline(SHEET.farHogX, 'rgba(193,39,45,0.85)', 9);
  vline(SHEET.teeX, 'rgba(18,58,99,0.55)', 3);
  vline(SHEET.backX, 'rgba(18,58,99,0.7)', 4);
  // Side lines.
  ctx.strokeStyle = 'rgba(18,58,99,0.65)';
  ctx.lineWidth = 3;
  for (const yM of [SHEET.halfWidth, -SHEET.halfWidth]) {
    const y = toPx(0, yM).y;
    ctx.beginPath();
    ctx.moveTo(toPx(SHEET.left, 0).x, y);
    ctx.lineTo(toPx(SHEET.right, 0).x, y);
    ctx.stroke();
  }
  // The hack: two rubber footholds the deliverer pushes from.
  const hack = toPx(SHEET.hackX, 0);
  ctx.fillStyle = '#243447';
  for (const dy of [-16, 6]) {
    roundRect(ctx, hack.x - 20, hack.y + dy, 26, 10, 4);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(18,58,99,0.75)';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', toPx(SHEET.farHogX, 0).x, top + 16);
  ctx.fillText('BACK LINE', toPx(SHEET.backX, 0).x, top + 16);
  ctx.fillText('HACK', hack.x - 4, bottom - 10);
}

export function drawStone(ctx, stone, highlight = false) {
  const p = toPx(stone.x, stone.y);
  const r = STONE_RADIUS * SCALE;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.fillStyle = 'rgba(15,45,80,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + 5, r * 0.98, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();
  if (highlight) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  const granite = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.15, p.x, p.y, r);
  granite.addColorStop(0, '#8d99a6');
  granite.addColorStop(0.55, '#5c6875');
  granite.addColorStop(1, '#39434e');
  ctx.fillStyle = granite;
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  // Granite speckle.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  let seed = stone.id * 7919;
  for (let i = 0; i < 22; i++) {
    seed = (seed * 16807) % 2147483647;
    const a = (seed / 2147483647) * Math.PI * 2;
    seed = (seed * 16807) % 2147483647;
    const d = (seed / 2147483647) * r * 0.82;
    ctx.fillRect(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 1.6, 1.6);
  }
  ctx.strokeStyle = 'rgba(20,28,38,0.8)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(p.x, p.y, r - 0.8, 0, Math.PI * 2); ctx.stroke();
  // Coloured handle: a bar across the top, turned by the stone's rotation.
  ctx.translate(p.x, p.y);
  ctx.rotate(stone.angle);
  ctx.fillStyle = team.handleDark;
  roundRect(ctx, -r * 0.78, -r * 0.34, r * 1.56, r * 0.68, r * 0.3);
  ctx.fill();
  const handleGrad = ctx.createLinearGradient(0, -r * 0.34, 0, r * 0.34);
  handleGrad.addColorStop(0, team.handle);
  handleGrad.addColorStop(1, team.handleDark);
  ctx.fillStyle = handleGrad;
  roundRect(ctx, -r * 0.72, -r * 0.3, r * 1.44, r * 0.6, r * 0.28);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -r * 0.6, -r * 0.24, r * 1.2, r * 0.16, r * 0.08);
  ctx.fill();
  ctx.fillStyle = '#e8edf2';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBrushTrail(ctx, trail) {
  // The polished path the brooms leave: pale, glossy, wider than the stone.
  for (let i = 1; i < trail.length; i++) {
    const a = toPx(trail[i - 1].x, trail[i - 1].y);
    const b = toPx(trail[i].x, trail[i].y);
    const fade = i / trail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + fade * 0.30})`;
    ctx.lineWidth = 20 + fade * 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

export function drawBroom(ctx, xM, yM, wiggle, team) {
  const p = toPx(xM, yM);
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(wiggle) * 9);
  ctx.rotate(Math.sin(wiggle) * 0.16);
  // Shaft angling back toward the sweeper.
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-58, -34); ctx.stroke();
  // Brush head with bristles.
  ctx.fillStyle = TEAMS[team].handle;
  roundRect(ctx, -7, -17, 14, 34, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,220,170,0.9)';
  ctx.lineWidth = 1.6;
  for (let i = -14; i <= 14; i += 4) {
    ctx.beginPath(); ctx.moveTo(6, i); ctx.lineTo(13, i + Math.sin(wiggle + i) * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawAimPreview(ctx, path, team) {
  ctx.save();
  ctx.fillStyle = TEAMS[team].glow;
  for (let i = 4; i < path.length; i += 5) {
    const p = toPx(path[i].x, path[i].y);
    const r = 2 + (i / path.length) * 3.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  }
  if (path.length > 1) {
    const end = path[path.length - 1];
    const p = toPx(end.x, end.y);
    ctx.strokeStyle = TEAMS[team].handle;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, STONE_RADIUS * SCALE, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y); ctx.lineTo(p.x + 7, p.y);
    ctx.moveTo(p.x, p.y - 7); ctx.lineTo(p.x, p.y + 7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    const p = toPx(pt.x, pt.y);
    ctx.fillStyle = `rgba(255,255,255,${Math.max(0, pt.life) * 0.85})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHammerIcon(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = colour;
  roundRect(ctx, -3, -2, 6, 17, 2);
  ctx.fill();
  roundRect(ctx, -10, -11, 20, 9, 3);
  ctx.fill();
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,36,0.88)';
  roundRect(ctx, 34, 14, 1212, 76, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,0.4)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Title block.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f7fc';
  ctx.font = '800 25px Georgia, serif';
  ctx.fillText('BUTTON & BROOM', 54, 40);
  ctx.fillStyle = '#9fc6e8';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText('Aurora Curling Club · top-down championship', 55, 66);
  // Team rows with hammer, stones left and total score.
  for (let team = 0; team < 2; team++) {
    const x = 430 + team * 330;
    const active = state.phase !== 'title' && state.turnTeam === team && state.phase !== 'matchOver';
    ctx.fillStyle = active ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, x, 24, 312, 56, 9);
    ctx.fill();
    ctx.fillStyle = TEAMS[team].handle;
    ctx.beginPath(); ctx.arc(x + 24, 52, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x + 24, 52, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f7fc';
    ctx.font = '700 17px Georgia, serif';
    ctx.fillText(TEAMS[team].name + (team === 0 ? ' (you)' : ' (CPU)'), x + 46, 40);
    if (state.hammer === team) {
      drawHammerIcon(ctx, x + 210, 40, '#ffd166');
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 11px Georgia, serif';
      ctx.fillText('HAMMER', x + 224, 40);
    }
    // Stones remaining as little handles.
    const left = 8 - state.thrown[team];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i < left ? TEAMS[team].handle : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(x + 52 + i * 17, 66, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Georgia, serif';
    ctx.fillText(String(state.scores[team]), x + 300, 56);
  }
  // End indicator.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(`END ${Math.min(state.end, state.endsTotal)} / ${state.endsTotal}`, 1168, 40);
  ctx.fillStyle = '#9fc6e8';
  ctx.font = '600 12px Georgia, serif';
  const counting = countingStones(state.stones);
  const live = counting.length
    ? `shot rock: ${TEAMS[counting[0].stone.team].short}`
    : 'house is empty';
  ctx.fillText(live, 1168, 66);
  ctx.restore();
}

export function drawEndGrid(ctx, state) {
  // Club-style end-by-end score grid, bottom right.
  const x = 952, y = 606, cellW = 52, rowH = 26;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,36,0.85)';
  roundRect(ctx, x - 8, y - 8, cellW * (state.endsTotal + 1) + 16, rowH * 3 + 16, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,0.35)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 13px Georgia, serif';
  ctx.fillStyle = '#9fc6e8';
  for (let e = 0; e < state.endsTotal; e++) ctx.fillText(String(e + 1), x + cellW * (e + 1) + cellW / 2 - 26, y + rowH / 2);
  for (let team = 0; team < 2; team++) {
    const ry = y + rowH * (team + 1);
    ctx.fillStyle = TEAMS[team].handle;
    ctx.beginPath(); ctx.arc(x + 18, ry + rowH / 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 15px Georgia, serif';
    for (let e = 0; e < state.endsTotal; e++) {
      const v = state.endScores[e] ? state.endScores[e][team] : null;
      ctx.fillStyle = v ? '#ffffff' : 'rgba(255,255,255,0.35)';
      ctx.fillText(v === null ? '·' : String(v), x + cellW * (e + 1) + cellW / 2 - 26, ry + rowH / 2);
    }
  }
  ctx.restore();
}

export function drawControlBar(ctx, state) {
  const y = 606;
  ctx.save();
  ctx.fillStyle = 'rgba(6,18,36,0.88)';
  roundRect(ctx, 34, y, 900, 100, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,0.4)';
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText(state.banner, 54, y + 22);
  ctx.fillStyle = '#cfe6f7';
  ctx.font = '600 14.5px Georgia, serif';
  ctx.fillText(state.message, 54, y + 44);
  // Weight meter with named zones.
  const mx = 54, mw = 540, my = y + 86;
  const minS = 3.1, maxS = 7.4;
  const grad = ctx.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#3fa7d6');
  grad.addColorStop(0.45, '#59c135');
  grad.addColorStop(0.75, '#f4b41a');
  grad.addColorStop(1, '#d7263d');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, mx, my - 9, mw, 18, 9);
  ctx.fill();
  const frac = Math.max(0, Math.min(1, (state.aim.speed - minS) / (maxS - minS)));
  ctx.fillStyle = grad;
  roundRect(ctx, mx, my - 9, Math.max(18, mw * frac), 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 11px Georgia, serif';
  ctx.textAlign = 'center';
  WEIGHTS.forEach((w, i) => {
    const wx = mx + ((w.speed - minS) / (maxS - minS)) * mw;
    ctx.fillRect(wx, my - 12, 2, 24);
    ctx.fillText(w.name, wx, my - 18 - (i % 2) * 12);
  });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + mw * frac, my, 8, 0, Math.PI * 2);
  ctx.fill();
  // Curl dial.
  const cx = 668, cy = y + 54;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.aim.curl * 1.9);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 21, -0.4, 1.7);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(21 * Math.cos(1.7), 21 * Math.sin(1.7));
  ctx.lineTo(21 * Math.cos(1.7) - 9, 21 * Math.sin(1.7) + 3);
  ctx.lineTo(21 * Math.cos(1.7) + 2, 21 * Math.sin(1.7) + 10);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#cfe6f7';
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'center';
  const turnName = state.aim.curl < -0.15 ? 'IN-TURN' : state.aim.curl > 0.15 ? 'OUT-TURN' : 'STRAIGHT';
  ctx.fillText(turnName, cx, cy + 40);
  ctx.fillText('Q / E', cx, cy - 40);
  // Shot call.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 15px Georgia, serif';
  ctx.fillText(state.shotCall, 724, y + 30);
  ctx.fillStyle = '#9fc6e8';
  ctx.font = '600 11.5px Georgia, serif';
  ctx.fillText('Mouse aim · hold charge · release throw', 724, y + 54);
  ctx.fillText('SPACE sweep · M mute · R restart', 724, y + 74);
  ctx.restore();
}

export function drawOverlay(ctx, state) {
  if (state.phase !== 'title' && state.phase !== 'endSummary' && state.phase !== 'matchOver') return;
  ctx.save();
  ctx.fillStyle = state.phase === 'title' ? 'rgba(4,12,26,0.62)' : 'rgba(4,12,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 680, h = state.phase === 'title' ? 430 : 300;
  const x = (VIEW.width - w) / 2, y = (VIEW.height - h) / 2 - 16;
  ctx.fillStyle = 'rgba(8,24,46,0.94)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,200,240,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (state.phase === 'title') {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 54px Georgia, serif';
    ctx.fillText('BUTTON & BROOM', 640, y + 62);
    ctx.fillStyle = '#cfe6f7';
    ctx.font = 'italic 600 19px Georgia, serif';
    ctx.fillText('Four ends against the Solar Yellows. Closest stone scores.', 640, y + 104);
    ctx.font = '600 16.5px Georgia, serif';
    ctx.fillStyle = '#eaf4fc';
    const lines = [
      'Mouse aims the delivery line — the dotted path shows the curl.',
      'Hold mouse or SPACE to charge the weight, release to throw.',
      'Q / E set the turn. While your stone slides, hold to SWEEP:',
      'brushing polishes the ice, so the stone runs longer and straighter.',
      'Draw to the button, guard the house, or take their shot rock out.',
      'Win an end and the hammer — last stone — changes hands.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, y + 148 + i * 30));
    ctx.fillStyle = '#d7263d';
    roundRect(ctx, 640 - 150, y + h - 78, 300, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Georgia, serif';
    ctx.fillText('▶  FIRST END — THROW', 640, y + h - 51);
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText(state.overlayTitle, 640, y + 58);
    ctx.fillStyle = '#eaf4fc';
    ctx.font = '600 19px Georgia, serif';
    state.overlayLines.forEach((line, i) => ctx.fillText(line, 640, y + 112 + i * 32));
    ctx.fillStyle = '#14532d';
    roundRect(ctx, 640 - 150, y + h - 78, 300, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px Georgia, serif';
    ctx.fillText(state.phase === 'matchOver' ? '▶  PLAY AGAIN' : '▶  NEXT END', 640, y + h - 51);
  }
  ctx.restore();
}
