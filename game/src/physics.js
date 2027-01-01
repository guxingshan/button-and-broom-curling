// Stone motion: ice friction, rotation curl, sweeping and stone-on-stone collisions.
// Pure functions over plain stone objects so the AI can simulate candidate shots with
// exactly the same physics the player feels.
import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    angle: 0,          // handle direction, radians
    spin: 0,           // -1..1 turn given at release
    moving: false,
    inPlay: true,
    touchedStone: false,
    trail: [],         // recent positions, for the polished-ice trail
  };
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function anyMoving(stones) {
  return stones.some((s) => s.inPlay && s.moving);
}

/** Release a stone from the hack with a direction, a weight and a turn. */
export function deliver(stone, aimAngle, speed, curl) {
  stone.x = SHEET.hackX;
  stone.y = 0;
  stone.vx = Math.cos(aimAngle) * speed;
  stone.vy = Math.sin(aimAngle) * speed;
  stone.spin = curl;
  stone.angle = aimAngle + curl * 0.9;
  stone.moving = true;
  stone.inPlay = true;
  stone.touchedStone = false;
  stone.trail = [];
}

/**
 * Advance every stone by dt seconds. `sweeping` is true while the delivering team is
 * brushing in front of the moving stone: less friction, less curl, a longer straighter run.
 * Returns collision events [{a, b, strength}] for sound and sparks.
 */
export function stepStones(stones, dt, sweeping) {
  const events = [];
  const sub = 4;
  const h = dt / sub;
  for (let i = 0; i < sub; i++) {
    for (const s of stones) {
      if (!s.inPlay || !s.moving) continue;
      const speed = stoneSpeed(s);
      if (speed <= PHYSICS.stopSpeed) {
        s.vx = 0; s.vy = 0; s.moving = false;
        continue;
      }
      const ux = s.vx / speed;
      const uy = s.vy / speed;
      // Curl grows as the stone slows: the classic late break toward the button.
      const lateBreak = 1.25 - Math.min(1, speed / 5) * 0.75;
      const curlCut = sweeping ? 1 - PHYSICS.sweepCurlCut : 1;
      const curl = PHYSICS.curlAccel * s.spin * lateBreak * curlCut;
      // Perpendicular to travel, sign follows the turn.
      s.vx += -uy * curl * h;
      s.vy += ux * curl * h;
      const friction = PHYSICS.friction * (sweeping ? 1 - PHYSICS.sweepFrictionCut : 1);
      const newSpeed = Math.max(0, speed - friction * h);
      const scale = speed > 0 ? newSpeed / speed : 0;
      s.vx *= scale;
      s.vy *= scale;
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * (0.55 + speed * 0.12);
      if (Math.abs(s.y) > SHEET.halfWidth + STONE_RADIUS * 0.4) s.inPlay = false;
      if (s.x - STONE_RADIUS > SHEET.backX) s.inPlay = false;
      if (s.x < SHEET.left) s.inPlay = false;
    }
    collide(stones, events);
  }
  for (const s of stones) {
    if (s.inPlay && s.moving && stoneSpeed(s) <= PHYSICS.stopSpeed) {
      s.vx = 0; s.vy = 0; s.moving = false;
    }
  }
  return events;
}

function collide(stones, events) {
  const minDist = STONE_RADIUS * 2;
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (!a.inPlay) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (!b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distSq = dx * dx + dy * dy;
      if (distSq >= minDist * minDist || distSq === 0) continue;
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap evenly.
      const push = (minDist - dist) / 2;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      // Equal-mass elastic exchange along the line of centres.
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYSICS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = stoneSpeed(a) > PHYSICS.stopSpeed;
      b.moving = stoneSpeed(b) > PHYSICS.stopSpeed;
      a.touchedStone = true;
      b.touchedStone = true;
      // A struck stone picks up a whisper of the striker's turn.
      b.spin += (a.spin - b.spin) * 0.18;
      events.push({ a, b, strength: Math.min(1, rel / 4) });
    }
  }
}

/** Where a shot would finish, simulated on clones: the dotted preview line and the AI. */
export function simulateShot(stones, team, aimAngle, speed, curl, sweeping = false) {
  const clones = stones.map((s) => ({ ...s, trail: [] }));
  const shot = makeStone(team, SHEET.hackX, 0);
  deliver(shot, aimAngle, speed, curl);
  clones.push(shot);
  const path = [{ x: shot.x, y: shot.y }];
  let t = 0;
  while (anyMoving(clones) && t < 30) {
    stepStones(clones, 1 / 60, sweeping);
    t += 1 / 60;
    if (shot.moving && path.length < 700) path.push({ x: shot.x, y: shot.y });
  }
  return { stones: clones, shot, path };
}
