// The escape itself: a turkey running from the farmyard to the woods while the
// farmer chases it, dodging ovens, fences and the farmer's carving knives, and
// ducking into haystacks to shake him off. Everything is driven by distance in
// metres, so the same seed always deals the same run.
//
// The turkey holds a fixed spot on screen and the world scrolls past it. The
// farmer's gap behind the turkey is the real health bar: sprint to pull away,
// stumble and he closes in, and at zero metres he grabs the turkey.

import { DIFFICULTY, ESCAPE_DISTANCE, FARMER, FIELD, HAZARD, LIVES, PICKUP, PX_PER_M, STAGES, TURKEY } from './tuning.js';
import { createRandom } from './rng.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_ESCAPED = 4;
export const EVENT_PICKUP = 8;
export const EVENT_HIDE = 16;
export const EVENT_NEAR_MISS = 32;
export const EVENT_SPLASH = 64;

export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_PUDDLE = 'puddle';
export const KIND_KNIFE_HIGH = 'knife-high';
export const KIND_KNIFE_LOW = 'knife-low';
export const KIND_HAYSTACK = 'haystack';

/** Stage for a distance along the escape. */
export function stageAt(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.from) stage = candidate;
  }
  return stage;
}

/** How far into the current stage the turkey is, 0 to 1. */
export function stageProgress(distance) {
  const stage = stageAt(distance);
  const index = STAGES.indexOf(stage);
  const next = STAGES[index + 1];
  const end = next ? next.from : ESCAPE_DISTANCE;
  return Math.min(1, Math.max(0, (distance - stage.from) / (end - stage.from)));
}

export function createWorld(seed) {
  let rng = createRandom(seed);
  const state = freshState();

  function freshState() {
    return {
      seed,
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      gap: FARMER.startGap,
      height: 0,
      velocity: 0,
      grounded: true,
      ducking: false,
      sprinting: false,
      slowing: false,
      inPuddle: false,
      searching: 0,
      invulnerable: 0,
      shake: 0,
      corn: 0,
      hides: 0,
      nearMisses: 0,
      hits: 0,
      notch: 0,
      nextSpawnAt: 28,
      nextKnifeAt: 60,
      obstacles: [],
      pickups: [],
      knives: [],
      over: false,
      escaped: false,
      reason: '',
      message: '',
      messageTime: 0,
    };
  }

  function reset() {
    rng = createRandom(seed);
    const fresh = freshState();
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
  }

  /** Hazards allowed in each stage, so the kitchen is meaner than the farmyard. */
  function hazardPool() {
    if (state.distance < STAGES[1].from) return [KIND_FENCE, KIND_PUDDLE, KIND_HAYSTACK];
    if (state.distance < STAGES[2].from) return [KIND_FENCE, KIND_PUDDLE, KIND_HAYSTACK, KIND_FENCE, KIND_OVEN];
    return [KIND_FENCE, KIND_OVEN, KIND_PUDDLE, KIND_HAYSTACK, KIND_OVEN, KIND_FENCE];
  }

  function spawnPattern(at) {
    const pool = hazardPool();
    const kind = rng.pick(pool);
    if (kind === KIND_HAYSTACK) {
      state.obstacles.push({ kind, at, used: false });
      return;
    }
    if (kind === KIND_OVEN) {
      state.obstacles.push({ kind, at, widthM: HAZARD.ovenWidthM, used: false });
      return;
    }
    if (kind === KIND_PUDDLE) {
      state.obstacles.push({ kind, at, widthM: HAZARD.puddleWidthM, used: false });
      return;
    }
    state.obstacles.push({ kind, at, widthM: HAZARD.fenceWidthM, used: false });
    // A fence is often followed by a low corn arc, rewarding the jump.
    if (rng.chance(0.6)) {
      state.pickups.push({ kind: 'corn', at: at + 1.6, height: 'high', taken: false });
    }
  }

  function spawnPickups(at) {
    const roll = rng.next();
    if (roll < 0.55) {
      // A line of three corn cobs on the ground.
      for (let i = 0; i < 3; i += 1) {
        state.pickups.push({ kind: 'corn', at: at + i * 1.4, height: 'low', taken: false });
      }
    } else if (roll < 0.68) {
      state.pickups.push({ kind: 'pie', at, height: 'low', taken: false });
    }
  }

  function throwKnife() {
    // The farmer hurls a carving knife from behind the turkey: high ones must be
    // ducked under, low ones jumped over.
    const high = rng.chance(0.55);
    state.knives.push({
      kind: high ? KIND_KNIFE_HIGH : KIND_KNIFE_LOW,
      at: state.distance - state.gap - 2,
      // A high knife flies at head height: a ducking turkey (38 tall) slips
      // under it, a standing one (64 tall) is nicked. A low knife skims the
      // ground: only a jump clears it.
      height: high ? 54 : 12,
      used: false,
      scored: false,
    });
  }

  function takeHit(source) {
    if (state.invulnerable > 0 || state.over) return EVENT_NONE;
    state.lives -= 1;
    state.hits += 1;
    state.invulnerable = 1.5;
    state.shake = 0.35;
    state.gap = Math.max(FARMER.catchGap + 0.2, state.gap - 3.5);
    state.message = source === KIND_OVEN ? 'Roasted by the oven!' : source === KIND_KNIFE_HIGH || source === KIND_KNIFE_LOW ? 'Nicked by a carving knife!' : 'Tripped on the fence!';
    state.messageTime = 1.6;
    if (state.lives <= 0) {
      state.over = true;
      state.reason = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * Advance the world one fixed step. `pace` is -1, 0 or 1, `jump` a fresh press,
   * `duck` held. Returns an event bitmask.
   */
  function step(dt, pace, jump, duck) {
    if (state.over) return EVENT_NONE;
    let events = EVENT_NONE;
    state.time += dt;
    state.notch = Math.min(DIFFICULTY.maxNotch, Math.floor(state.time / DIFFICULTY.secondsPerNotch));
    const stage = stageAt(state.distance);
    const stageBonus = stage.speedBonus + state.notch * 0.15;

    state.sprinting = pace > 0;
    state.slowing = pace < 0;
    state.ducking = duck && state.grounded;

    // The jump: a fresh press while grounded, or a held duck cancels the leap.
    if (jump && state.grounded && !state.ducking) {
      state.velocity = TURKEY.jumpVelocity;
      state.grounded = false;
    }
    if (!state.grounded) {
      state.velocity -= TURKEY.gravity * dt;
      state.height += state.velocity * dt;
      if (state.height <= 0) {
        state.height = 0;
        state.velocity = 0;
        state.grounded = true;
      }
    }

    // Puddles slow the turkey while it wades through them.
    state.inPuddle = false;
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === KIND_PUDDLE && !obstacle.used && Math.abs(obstacle.at - state.distance) < obstacle.widthM / 2 + 0.4) {
        state.inPuddle = true;
        obstacle.used = true;
        events |= EVENT_SPLASH;
        state.message = 'Gravy! Slowed down!';
        state.messageTime = 1.2;
      }
    }

    let speed = TURKEY.speed + stageBonus;
    if (pace > 0) speed += TURKEY.sprintBonus;
    if (pace < 0) speed -= TURKEY.slowPenalty;
    if (state.inPuddle) speed *= 0.5;
    state.distance += speed * dt;
    state.score += speed * dt * TURKEY.pointsPerMetre;

    // The farmer: he stops to search whenever the turkey hides, otherwise he
    // runs a touch slower than the turkey's base pace.
    if (state.searching > 0) {
      state.searching = Math.max(0, state.searching - dt);
    } else {
      const farmerSpeed = FARMER.speed + state.notch * 0.1;
      state.gap += (speed - farmerSpeed) * dt;
      state.gap = Math.min(40, state.gap);
    }
    if (state.invulnerable > 0) state.invulnerable -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.messageTime > 0) state.messageTime -= dt;

    // Spawn hazards and pickups ahead of the turkey.
    const stageDensity = stage.density;
    while (state.nextSpawnAt < state.distance + HAZARD.spawnAheadM) {
      const at = state.nextSpawnAt;
      spawnPattern(at);
      if (rng.chance(0.5)) spawnPickups(at + rng.range(6, 12));
      const gapM = rng.range(13, 24) / stageDensity / (1 + state.notch * 0.05);
      state.nextSpawnAt = at + Math.max(9, gapM);
    }
    // The farmer throws knives on his own clock, more often as the run goes on.
    if (state.distance > state.nextKnifeAt) {
      throwKnife();
      state.nextKnifeAt = state.distance + rng.range(26, 44) / (1 + state.notch * 0.08);
    }

    // Knives fly forward from the farmer toward the turkey.
    for (const knife of state.knives) {
      knife.at += HAZARD.knifeSpeed * dt;
      const dx = knife.at - state.distance;
      if (!knife.used && Math.abs(dx) < 0.9) {
        const turkeyTop = state.ducking ? TURKEY.duckHeight : TURKEY.height;
        const turkeyBottom = state.height;
        const knifeTop = knife.height + 16;
        const knifeBottom = knife.height - 10;
        const overlaps = knifeTop > turkeyBottom && knifeBottom < turkeyTop;
        if (overlaps) {
          knife.used = true;
          events |= takeHit(knife.kind);
        } else if (!knife.scored) {
          knife.scored = true;
          state.nearMisses += 1;
          state.score += PICKUP.nearMissPoints;
          events |= EVENT_NEAR_MISS;
        }
      }
      if (knife.at > state.distance + 30) knife.used = true;
    }

    // Hazards the turkey runs into.
    for (const obstacle of state.obstacles) {
      if (obstacle.used) continue;
      const dx = obstacle.at - state.distance;
      const half = (obstacle.widthM ?? 1) / 2 + 0.5;
      if (Math.abs(dx) > half) continue;
      if (obstacle.kind === KIND_FENCE) {
        if (state.height < HAZARD.fenceHeight - 6) {
          obstacle.used = true;
          events |= takeHit(KIND_FENCE);
        } else if (!obstacle.used) {
          obstacle.used = true;
        }
      } else if (obstacle.kind === KIND_OVEN) {
        if (state.height < 12) {
          obstacle.used = true;
          events |= takeHit(KIND_OVEN);
        }
      } else if (obstacle.kind === KIND_HAYSTACK) {
        obstacle.used = true;
        state.searching = FARMER.searchSeconds;
        state.hides += 1;
        state.score += PICKUP.hideBonus;
        state.gap = Math.min(40, state.gap + 6);
        state.message = 'Hidden in the hay! He lost you!';
        state.messageTime = 1.8;
        events |= EVENT_HIDE;
      }
    }

    // Pickups: low corn on the ground, high corn at jump height, pie on the ground.
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const dx = pickup.at - state.distance;
      if (Math.abs(dx) > 1.0) continue;
      const reachable = pickup.height === 'low' ? state.height < 46 : state.height >= 40 && state.height <= 150;
      if (!reachable) continue;
      pickup.taken = true;
      if (pickup.kind === 'corn') {
        state.corn += 1;
        state.score += PICKUP.cornPoints;
      } else {
        state.score += PICKUP.piePoints;
        if (state.lives < LIVES) state.lives += 1;
        state.message = 'Pumpkin pie! +1 life!';
        state.messageTime = 1.6;
      }
      events |= EVENT_PICKUP;
    }

    // Prune what is far behind.
    state.obstacles = state.obstacles.filter((o) => o.at > state.distance - 25);
    state.pickups = state.pickups.filter((p) => p.at > state.distance - 25);
    state.knives = state.knives.filter((k) => !k.used && k.at > state.distance - 30);

    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = true;
      state.escaped = true;
      state.reason = 'escaped';
      state.message = 'You made it to the woods!';
      return events | EVENT_OVER | EVENT_ESCAPED;
    }
    if (state.gap <= FARMER.catchGap) {
      state.over = true;
      state.reason = 'caught';
      state.message = 'The farmer caught you!';
      return events | EVENT_OVER;
    }
    if (state.gap < FARMER.warnGap && state.messageTime <= 0) {
      state.message = "He's right behind you — SPRINT!";
      state.messageTime = 0.9;
    }
    return events;
  }

  return { state, reset, step };
}
