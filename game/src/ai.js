// The Solar Yellows skip: reads the house, weighs draws, guards and take-outs by
// simulating each candidate with the real physics, then plays the best with human error.
import { SHEET, WEIGHTS } from './config.js';
import { simulateShot } from './physics.js';
import { countingStones, distanceToButton, scorePosition } from './rules.js';

function aimAt(x, y, curl) {
  // Aim off for the curl: the stone breaks toward the turn as it slows.
  const base = Math.atan2(y, x - SHEET.hackX);
  return base - curl * 0.028;
}

/** Value of a finished position for `team`: score swing first, then shot-rock pressure. */
function positionValue(stones, team) {
  const score = scorePosition(stones);
  let value = 0;
  if (score.team === team) value += score.points * 10;
  else if (score.team !== -1) value -= score.points * 10;
  const counting = countingStones(stones);
  for (const entry of counting) {
    const closeness = Math.max(0, 2.6 - entry.dist);
    value += (entry.stone.team === team ? 1 : -1) * closeness * 0.55;
  }
  // Guards in front of the house are worth a little; buried shot rock a little more.
  for (const s of stones) {
    if (!s.inPlay) continue;
    const guardZone = s.x > SHEET.farHogX && s.x < SHEET.teeX - SHEET.houseRadius && Math.abs(s.y) < 1.4;
    if (guardZone) value += (s.team === team ? 0.35 : -0.35);
  }
  return value;
}

function candidates(stones, team) {
  const list = [];
  const oppBest = countingStones(stones).find((e) => e.stone.team !== team);
  const myBest = countingStones(stones).find((e) => e.stone.team === team);
  const draw = WEIGHTS[1].speed;
  const control = WEIGHTS[2].speed;
  const takeout = WEIGHTS[3].speed;
  const guard = WEIGHTS[0].speed;
  // Draws: to the button, and either side of it when the button is crowded.
  for (const curl of [-0.8, 0.8]) {
    list.push({ kind: 'Draw to the button', angle: aimAt(SHEET.teeX, 0, curl), speed: draw, curl });
    list.push({ kind: 'Draw to the four-foot', angle: aimAt(SHEET.teeX, curl * 0.85, curl), speed: draw + 0.12, curl });
    list.push({ kind: 'Come-around draw', angle: aimAt(SHEET.teeX + 0.5, -curl * 1.15, curl), speed: control, curl });
  }
  // Guards: centre guard and corner guard.
  for (const curl of [-0.7, 0.7]) {
    list.push({ kind: 'Centre guard', angle: aimAt(SHEET.teeX - 3.6, 0, curl), speed: guard, curl });
    list.push({ kind: 'Corner guard', angle: aimAt(SHEET.teeX - 3.2, curl * 1.5, curl), speed: guard + 0.1, curl });
  }
  // Take-outs on the opponent's best stones, plus a freeze onto our own shot rock.
  const targets = countingStones(stones).filter((e) => e.stone.team !== team).slice(0, 3);
  for (const target of targets) {
    const s = target.stone;
    for (const curl of [-0.55, 0.55]) {
      list.push({ kind: 'Take-out', angle: aimAt(s.x, s.y, curl), speed: takeout, curl });
      list.push({ kind: 'Hit and roll', angle: aimAt(s.x, s.y + curl * 0.32, curl), speed: control + 0.35, curl });
    }
  }
  if (myBest && oppBest) {
    const s = myBest.stone;
    list.push({ kind: 'Freeze to shot rock', angle: aimAt(s.x - 0.62, s.y, 0.6), speed: draw + 0.05, curl: 0.6 });
  }
  void team;
  return list;
}

/**
 * Pick the CPU shot. `stonesLeft` counts this throw; with hammer and last stone the skip
 * plays for the win, without it the skip plays to limit damage. `rng` is injectable so
 * screenshot scenes stay deterministic.
 */
export function chooseCpuShot(stones, team, stonesLeft, rng = Math.random) {
  const before = positionValue(stones, team);
  let best = null;
  for (const cand of candidates(stones, team)) {
    const sim = simulateShot(stones, team, cand.angle, cand.speed, cand.curl);
    let value = positionValue(sim.stones, team) - before;
    if (stonesLeft === 1) value *= 1.6; // last stone: the score is final, swing matters most
    value += rng() * 0.22;              // a skip's whim, so games do not repeat
    if (!best || value > best.value) best = { ...cand, value };
  }
  // Human error: a touch of line and weight noise, smaller on draws than on peels.
  const error = 0.012 + Math.max(0, best.speed - 4.6) * 0.006;
  return {
    kind: best.kind,
    angle: best.angle + (rng() * 2 - 1) * error,
    speed: best.speed * (1 + (rng() * 2 - 1) * 0.022),
    curl: best.curl,
  };
}

/** Plain-language call for the player's shot, from weight and line. */
export function callPlayerShot(stones, team, angle, speed) {
  const sim = simulateShot(stones, team, angle, speed, 0);
  const shot = sim.shot;
  const hit = sim.stones.some((s) => s !== shot && s.touchedStone && s.team !== team);
  if (speed >= WEIGHTS[3].speed - 0.25) return hit ? 'Take-out weight' : 'Peel weight — heavy!';
  if (speed >= WEIGHTS[2].speed - 0.2) return 'Control weight';
  if (shot.inPlay && distanceToButton(shot) <= SHEET.houseRadius) return 'Draw weight — house bound';
  if (shot.inPlay && shot.x > SHEET.farHogX) return 'Guard weight';
  return 'Light — hog-line danger';
}
