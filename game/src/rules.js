// Curling rules: who throws, hog-line and out-of-play removal, end scoring, hammer.
import { SHEET, STONE_RADIUS, STONES_PER_TEAM } from './config.js';

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

export function inHouse(stone) {
  return stone.inPlay && distanceToButton(stone) <= SHEET.houseRadius + STONE_RADIUS;
}

/** Stones still counting: in play and touching the house. */
export function countingStones(stones) {
  return stones
    .filter(inHouse)
    .map((s) => ({ stone: s, dist: distanceToButton(s) }))
    .sort((a, b) => a.dist - b.dist);
}

/**
 * Score the position as it stands: the team owning the closest stone scores one point
 * for each of its stones closer than the opponent's best. Returns {team, points, shotRock}
 * with team -1 for a blank end.
 */
export function scorePosition(stones) {
  const counting = countingStones(stones);
  if (counting.length === 0) return { team: -1, points: 0, shotRock: null };
  const winner = counting[0].stone.team;
  let points = 0;
  for (const entry of counting) {
    if (entry.stone.team !== winner) break;
    points += 1;
  }
  return { team: winner, points, shotRock: counting[0].stone };
}

/** After a stone stops: hog-line, side-line and back-line removals. Returns a note or ''. */
export function applyRestRules(stone) {
  if (!stone.inPlay) return 'out of play';
  const crossedHog = stone.x + STONE_RADIUS >= SHEET.farHogX;
  if (!crossedHog && !stone.touchedStone) {
    stone.inPlay = false;
    return 'hogged — never crossed the hog line';
  }
  if (Math.abs(stone.y) > SHEET.halfWidth) {
    stone.inPlay = false;
    return 'out the side';
  }
  if (stone.x - STONE_RADIUS > SHEET.backX) {
    stone.inPlay = false;
    return 'through the house and out the back';
  }
  return '';
}

/** Throw order for an end: the team without hammer leads, hammer throws last. */
export function throwOrder(hammerTeam) {
  const order = [];
  for (let i = 0; i < STONES_PER_TEAM; i++) {
    order.push(1 - hammerTeam, hammerTeam);
  }
  return order;
}

/** Hammer passes to the team that did not score; a blank end keeps it where it was. */
export function nextHammer(hammerTeam, endScore) {
  if (endScore.team === -1) return hammerTeam;
  return 1 - endScore.team;
}

export function stonesLeftInEnd(thrownByTeam, team) {
  return STONES_PER_TEAM - thrownByTeam[team];
}
