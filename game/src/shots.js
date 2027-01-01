// Deterministic staged scenes for screenshots (?shot=cover|aim|score|title&seed=n).
// Each scene is a real position from the game's own rules and physics values, frozen
// mid-action: stones in the house, a brush trail on the ice, end, hammer and score up.
import { SHEET } from './config.js';
import { makeStone } from './physics.js';

function placed(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  s.moving = false;
  return s;
}

function houseBattle() {
  // A lived-in house: red shot rock on the button, yellows biting, guards out front.
  return [
    placed(0, SHEET.teeX + 0.18, 0.22, 0.7),
    placed(1, SHEET.teeX - 0.55, -0.62, 2.1),
    placed(0, SHEET.teeX + 0.95, -0.85, 1.2),
    placed(1, SHEET.teeX - 1.35, 0.95, 2.8),
    placed(0, SHEET.teeX - 3.55, 0.35, 0.2),   // centre guard
    placed(1, SHEET.teeX - 3.1, -1.55, 1.9),   // corner guard
    placed(1, SHEET.teeX + 1.7, 1.15, 0.9),
    placed(0, SHEET.teeX - 1.9, -1.5, 2.4),
  ];
}

function brushTrailTo(x, y) {
  const trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    trail.push({
      x: 8.5 + (x - 8.5) * t,
      y: 1.15 * (1 - t) + y * t + Math.sin(t * 9) * 0.07,
    });
  }
  return trail;
}

export function stageShot(state, name) {
  state.scores = [4, 3];
  state.endScores = [[2, 0], [0, 2], [2, 1], [null, null]];
  state.hammer = 0;
  state.particles = [];
  if (name === 'title') {
    state.phase = 'title';
    state.end = 1;
    state.stones = houseBattle();
    state.scores = [0, 0];
    state.endScores = [[null, null], [null, null], [null, null], [null, null]];
    state.hammer = 1;
    state.thrown = [0, 0];
    state.turnTeam = 0;
    state.banner = 'BUTTON & BROOM';
    state.message = 'Four ends. Closest stone scores.';
    return;
  }
  if (name === 'aim') {
    state.phase = 'aim';
    state.end = 2;
    state.scores = [2, 2];
    state.endScores = [[2, 0], [null, null], [null, null], [null, null]];
    state.stones = houseBattle().slice(0, 6);
    state.thrown = [5, 5];
    state.turnTeam = 0;
    state.aim = { angle: -0.05, speed: 4.2, curl: 0.9 };
    state.banner = 'END 2 · YOUR STONE — DRAW THE BUTTON';
    state.message = 'Aim with the mouse, Q/E for turn, hold to charge the weight.';
    state.shotCall = 'Draw weight — house bound';
    return;
  }
  if (name === 'score') {
    state.phase = 'endSummary';
    state.end = 3;
    state.stones = houseBattle();
    state.hammer = 1;
    state.thrown = [8, 8];
    state.turnTeam = 0;
    state.banner = 'END 3 COMPLETE';
    state.message = 'Aurora Reds score 2 and steal the end.';
    state.overlayTitle = 'REDS SCORE 2';
    state.overlayLines = [
      'Shot rock on the button, second stone biting the four-foot.',
      'Score after 3 ends — Aurora Reds 4 · Solar Yellows 3',
      'Hammer passes to the Yellows for the final end.',
    ];
    return;
  }
  // cover: mid-slide in the last end, brooms down, house crowded, match on the line.
  state.phase = 'sliding';
  state.end = 4;
  state.scores = [4, 3];
  state.endScores = [[2, 0], [0, 2], [2, 1], [null, null]];
  state.stones = houseBattle();
  const sliding = placed(0, 13.6, 0.42, 1.05);
  sliding.moving = true;
  sliding.vx = 2.6;
  sliding.vy = -0.12;
  sliding.spin = 0.85;
  state.stones.push(sliding);
  state.activeStone = sliding;
  state.thrown = [7, 8];
  state.turnTeam = 0;
  state.sweeping = true;
  state.brushTrail = brushTrailTo(14.35, 0.4);
  state.broom = { x: 14.35, y: 0.4, wiggle: 2.2 };
  state.banner = 'END 4 · LAST STONE — SWEEP! SWEEP!';
  state.message = 'Hold SPACE to brush: the stone runs longer and straighter.';
  state.shotCall = 'Draw weight — house bound';
  state.aim = { angle: -0.02, speed: 4.2, curl: 0.85 };
  for (let i = 0; i < 42; i++) {
    state.particles.push({
      x: 14.1 + (i % 7) * 0.09,
      y: 0.15 + ((i * 37) % 10) * 0.055,
      vx: 0.4, vy: 0.2, life: 0.45 + (i % 5) * 0.11, size: 1.6 + (i % 3),
    });
  }
}
