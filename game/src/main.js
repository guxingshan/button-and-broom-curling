// Button & Broom: game state, turn flow, input and the render loop.
// You skip the Aurora Reds against the Solar Yellows over four ends.
import { ENDS_IN_MATCH, SHEET, TEAMS, VIEW } from './config.js';
import { anyMoving, deliver, makeStone, simulateShot, stepStones, stoneSpeed } from './physics.js';
import { applyRestRules, nextHammer, scorePosition, throwOrder } from './rules.js';
import { callPlayerShot, chooseCpuShot } from './ai.js';
import {
  drawAimPreview, drawArena, drawBoards, drawBroom, drawBrushTrail, drawControlBar,
  drawEndGrid, drawIce, drawOverlay, drawParticles, drawScoreboard, drawStone, toMetres,
} from './render.js';
import { chime, clack, initAudio, setRumble, swish, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');

const state = {
  phase: 'title',           // title | aim | sliding | cpuAim | endSummary | matchOver
  stones: [],
  end: 1,
  endsTotal: ENDS_IN_MATCH,
  scores: [0, 0],
  endScores: [],
  hammer: 1,                // CPU starts with hammer; you throw first
  thrown: [0, 0],
  order: [],
  throwIndex: 0,
  turnTeam: 0,
  aim: { angle: 0, speed: 4.18, curl: 0.8 },
  charging: false,
  chargeDir: 1,
  activeStone: null,
  sweeping: false,
  brushTrail: [],
  broom: null,
  particles: [],
  banner: 'BUTTON & BROOM',
  message: 'Click to start the first end.',
  shotCall: 'Draw weight',
  overlayTitle: '',
  overlayLines: [],
  cpuTimer: 0,
  cpuShot: null,
  previewCache: { key: '', path: [] },
  keys: new Set(),
  mouseDown: false,
};

function resetMatch() {
  state.scores = [0, 0];
  state.endScores = Array.from({ length: ENDS_IN_MATCH }, () => [null, null]);
  state.endsTotal = ENDS_IN_MATCH;
  state.end = 1;
  state.hammer = 1;
  startEnd();
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.order = throwOrder(state.hammer);
  state.throwIndex = 0;
  state.brushTrail = [];
  state.particles = [];
  state.activeStone = null;
  beginTurn();
}

function beginTurn() {
  state.turnTeam = state.order[state.throwIndex];
  state.sweeping = false;
  state.broom = null;
  const left = 8 - state.thrown[state.turnTeam];
  const lastStone = state.throwIndex === state.order.length - 1;
  if (state.turnTeam === 0) {
    state.phase = 'aim';
    state.aim = { angle: 0, speed: 4.18, curl: state.aim.curl || 0.8 };
    state.banner = `END ${state.end} · YOUR STONE${lastStone ? ' — HAMMER THROW' : ''}`;
    state.message = left === 1
      ? 'Last red stone. Make it count: draw, guard or take-out.'
      : `${left} red stones left. Aim, set the turn, hold to charge.`;
  } else {
    state.phase = 'cpuAim';
    state.cpuTimer = 1.15;
    state.cpuShot = chooseCpuShot(state.stones, 1, left);
    state.aim = { angle: state.cpuShot.angle, speed: state.cpuShot.speed, curl: state.cpuShot.curl };
    state.banner = `END ${state.end} · YELLOWS TO THROW${lastStone ? ' — HAMMER' : ''}`;
    state.message = `The Yellow skip calls: ${state.cpuShot.kind}.`;
  }
  updateShotCall();
}

function updateShotCall() {
  state.shotCall = callPlayerShot(state.stones, state.turnTeam, state.aim.angle, state.aim.speed);
}

function throwStone() {
  const team = state.turnTeam;
  const stone = makeStone(team, SHEET.hackX, 0);
  deliver(stone, state.aim.angle, state.aim.speed, state.aim.curl);
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrown[team] += 1;
  state.phase = 'sliding';
  state.charging = false;
  state.brushTrail = [];
  state.banner = team === 0 ? 'STONE AWAY — SWEEP TO CARRY IT' : 'YELLOW STONE AWAY';
  state.message = team === 0
    ? 'Hold SPACE or mouse to brush: longer, straighter. Release to let it curl.'
    : 'Watch the line… the Yellows brush their own stone.';
}

function finishThrow() {
  setRumble(0);
  const stone = state.activeStone;
  let note = '';
  if (stone) note = applyRestRules(stone);
  // Stones knocked out stay out; tidy the sheet.
  state.stones = state.stones.filter((s) => s.inPlay);
  state.activeStone = null;
  state.sweeping = false;
  state.broom = null;
  state.throwIndex += 1;
  if (state.throwIndex >= state.order.length) {
    finishEnd();
    return;
  }
  beginTurn();
  if (note) state.message = `That one is ${note}. ${state.message}`;
}

function finishEnd() {
  const result = scorePosition(state.stones);
  const row = [0, 0];
  if (result.team !== -1) {
    row[result.team] = result.points;
    state.scores[result.team] += result.points;
  }
  if (!state.endScores[state.end - 1]) state.endScores[state.end - 1] = [null, null];
  state.endScores[state.end - 1] = row;
  const tied = state.scores[0] === state.scores[1];
  const matchDone = state.end >= state.endsTotal && !tied;
  if (state.end >= state.endsTotal && tied) {
    state.endsTotal += 1;
    state.endScores.push([null, null]);
  }
  state.hammer = nextHammer(state.hammer, result);
  if (matchDone) {
    state.phase = 'matchOver';
    const winner = state.scores[0] > state.scores[1] ? 0 : 1;
    state.overlayTitle = winner === 0 ? '🏆 REDS WIN THE MATCH' : 'YELLOWS WIN THE MATCH';
    state.overlayLines = [
      `Final score — Aurora Reds ${state.scores[0]} · Solar Yellows ${state.scores[1]}`,
      winner === 0 ? 'The button was yours all night. Fine skipping.' : 'Out-drawn at the death. Run it back?',
    ];
    state.banner = 'MATCH OVER';
    chime(winner === 0);
    return;
  }
  state.phase = 'endSummary';
  state.overlayTitle = result.team === -1
    ? 'BLANK END'
    : `${TEAMS[result.team].short === 'RED' ? 'REDS' : 'YELLOWS'} SCORE ${result.points}`;
  state.overlayLines = [
    result.team === -1
      ? 'No stone counting. Hammer stays where it was.'
      : `${TEAMS[result.team].name} take the end with shot rock.`,
    `Score after ${state.end} end${state.end > 1 ? 's' : ''} — Reds ${state.scores[0]} · Yellows ${state.scores[1]}`,
    `Hammer: ${TEAMS[state.hammer].name} throw last next end.`,
  ];
  state.banner = `END ${state.end} COMPLETE`;
  state.message = 'Click for the next end.';
  chime(result.team === 0);
}

function previewPath() {
  const key = [state.aim.angle.toFixed(4), state.aim.speed.toFixed(3), state.aim.curl.toFixed(2),
    state.stones.length, state.turnTeam].join('|');
  if (state.previewCache.key !== key) {
    const sim = simulateShot(state.stones, state.turnTeam, state.aim.angle, state.aim.speed, state.aim.curl);
    state.previewCache = { key, path: sim.path };
  }
  return state.previewCache.path;
}

function spawnSpray(x, y, n, spread = 0.5) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: (Math.random() - 0.3) * spread,
      vy: (Math.random() - 0.5) * spread,
      life: 0.5 + Math.random() * 0.5,
      size: 1.4 + Math.random() * 2.2,
    });
  }
}

function update(dt) {
  // Particles always drift and fade.
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.phase === 'aim') {
    if (state.keys.has('q')) state.aim.curl = Math.max(-1, state.aim.curl - dt * 1.6);
    if (state.keys.has('e')) state.aim.curl = Math.min(1, state.aim.curl + dt * 1.6);
    if (state.keys.has('arrowup')) state.aim.angle += dt * 0.05;
    if (state.keys.has('arrowdown')) state.aim.angle -= dt * 0.05;
    if (state.charging) {
      state.aim.speed += state.chargeDir * dt * 2.6;
      if (state.aim.speed > 7.4) { state.aim.speed = 7.4; state.chargeDir = -1; }
      if (state.aim.speed < 3.1) { state.aim.speed = 3.1; state.chargeDir = 1; }
      updateShotCall();
    }
  }

  if (state.phase === 'cpuAim') {
    state.cpuTimer -= dt;
    if (state.cpuTimer <= 0) throwStone();
  }

  if (state.phase === 'sliding') {
    const stone = state.activeStone;
    if (state.turnTeam === 0) {
      state.sweeping = state.mouseDown || state.keys.has(' ');
    } else if (stone) {
      // Yellow sweepers brush when the stone looks light, ease off when it is heavy.
      const speed = stoneSpeed(stone);
      state.sweeping = stone.x > 6 && stone.x < SHEET.teeX - 1 && speed < 2.1 && speed > 0.5;
    }
    const events = stepStones(state.stones, dt, state.sweeping);
    for (const ev of events) {
      clack(ev.strength);
      spawnSpray((ev.a.x + ev.b.x) / 2, (ev.a.y + ev.b.y) / 2, 10 + ev.strength * 14, 0.9);
    }
    if (stone && stone.moving) {
      setRumble(stoneSpeed(stone));
      if (state.sweeping) {
        const bx = stone.x + 0.75;
        const by = stone.y;
        state.broom = { x: bx, y: by, wiggle: performance.now() / 55 };
        state.brushTrail.push({ x: bx, y: by });
        if (state.brushTrail.length > 90) state.brushTrail.shift();
        if (Math.random() < 0.55) spawnSpray(bx, by, 2, 0.7);
        if (Math.random() < 0.06) swish();
      } else {
        state.broom = null;
      }
    }
    if (!anyMoving(state.stones)) finishThrow();
  }
}

function draw() {
  drawArena(ctx);
  drawBoards(ctx);
  drawIce(ctx);
  drawBrushTrail(ctx, state.brushTrail);
  if (state.phase === 'aim' || state.phase === 'cpuAim') {
    drawAimPreview(ctx, previewPath(), state.turnTeam);
    const hackStone = makeStone(state.turnTeam, SHEET.hackX, 0);
    hackStone.angle = state.aim.angle + state.aim.curl * 0.9;
    drawStone(ctx, hackStone, true);
  }
  const counting = state.stones.filter((s) => s.inPlay);
  const shotRock = scorePosition(state.stones).shotRock;
  for (const stone of counting) drawStone(ctx, stone, stone === shotRock && !stone.moving);
  if (state.broom) drawBroom(ctx, state.broom.x, state.broom.y, state.broom.wiggle, state.turnTeam);
  drawParticles(ctx, state.particles);
  drawScoreboard(ctx, state);
  drawControlBar(ctx, state);
  drawEndGrid(ctx, state);
  drawOverlay(ctx, state);
  const status = document.getElementById('status');
  if (status) status.textContent = `${state.banner}. ${state.message}`;
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function advanceOverlay() {
  initAudio();
  if (state.phase === 'title' || state.phase === 'matchOver') {
    resetMatch();
  } else if (state.phase === 'endSummary') {
    state.end += 1;
    startEnd();
  }
}

canvas.addEventListener('mousemove', (event) => {
  if (state.phase !== 'aim') return;
  const pos = canvasPos(event);
  const m = toMetres(pos.x, pos.y);
  const angle = Math.atan2(m.y, Math.max(4, m.x - SHEET.hackX));
  state.aim.angle = Math.max(-0.17, Math.min(0.17, angle));
  updateShotCall();
});

canvas.addEventListener('mousedown', () => {
  initAudio();
  state.mouseDown = true;
  if (state.phase === 'title' || state.phase === 'endSummary' || state.phase === 'matchOver') {
    advanceOverlay();
  } else if (state.phase === 'aim') {
    state.charging = true;
    state.chargeDir = 1;
  }
});
window.addEventListener('mouseup', () => {
  const wasCharging = state.charging;
  state.mouseDown = false;
  if (state.phase === 'aim' && wasCharging) throwStone();
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  state.keys.add(key);
  initAudio();
  if (key === 'm') toggleMute();
  if (key === 'r' && !shotScene) resetMatch();
  if (key === 'enter') advanceOverlay();
  if (key === ' ' && state.phase === 'aim' && !state.charging) {
    state.charging = true;
    state.chargeDir = 1;
    event.preventDefault();
  }
  if (key === 'q' || key === 'e') updateShotCall();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  state.keys.delete(key);
  if (key === ' ' && state.phase === 'aim' && state.charging) throwStone();
});

if (shotScene) {
  stageShot(state, shotScene);
  draw();
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
