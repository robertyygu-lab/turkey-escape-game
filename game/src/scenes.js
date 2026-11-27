// The screenshot scenes behind ?shot=start|play|caught|escaped. Each one plays
// the real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot, so every frame is what a short game really looks like and
// the same seed always gives the same frame.
//
// The good pilot jumps fences and ovens, ducks high knives, jumps low ones and
// sprints on clear ground. The caught scene uses a blind pilot that never jumps
// and never sprints, so the farmer runs it down. The escaped scene starts the
// turkey 20 metres from the woods and lets the good pilot finish the run.

import { ESCAPE_DISTANCE, FIELD, STAGES, STEP } from './tuning.js';
import { EVENT_OVER } from './escape.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './art.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 15;
const CAUGHT_LIMIT_SECONDS = 240;
const ESCAPED_LIMIT_SECONDS = 60;
const SAMPLE = 1 / 30;

/** The nearest hazard ahead of the turkey, or null. */
function nextHazardAhead(state) {
  let nearest = null;
  for (const obstacle of state.obstacles) {
    if (obstacle.used) continue;
    const ahead = obstacle.at - state.distance;
    if (ahead < -1 || ahead > 26) continue;
    if (nearest === null || ahead < nearest.ahead) nearest = { obstacle, ahead };
  }
  return nearest;
}

/** The nearest flying knife, including ones still behind the turkey: the
 *  farmer throws from behind, so a knife approaches from negative distance
 *  and only passes the turkey at zero. */
function nextKnifeAhead(state) {
  let nearest = null;
  for (const knife of state.knives) {
    if (knife.used) continue;
    const ahead = knife.at - state.distance;
    if (ahead < -30 || ahead > 22) continue;
    if (nearest === null || Math.abs(ahead) < Math.abs(nearest.ahead)) nearest = { knife, ahead };
  }
  return nearest;
}

/**
 * One autopilot decision: returns { pace, jump, duck } for this step.
 * `skill` 1 is the good pilot; 0 is the blind one that never reacts.
 */
function autopilot(state, skill) {
  if (skill <= 0) return { pace: 0, jump: false, duck: false };
  const hazard = nextHazardAhead(state);
  const knife = nextKnifeAhead(state);
  let jump = false;
  let duck = false;
  let pace = 0;
  if (hazard) {
    const { obstacle, ahead } = hazard;
    // A jump carries about 6.4m at base pace, so leap late: at 4.6m the turkey
    // is still rising as it crosses a fence and still airborne past an oven.
    // Leaping any earlier lands the turkey right on the hazard.
    const leapAt = 4.6;
    if ((obstacle.kind === 'fence' || obstacle.kind === 'oven') && ahead < leapAt && ahead > 0.5 && state.grounded) {
      jump = true;
    }
    if (obstacle.kind === 'puddle' && ahead < 3.5 && state.grounded) jump = true;
  }
  if (knife) {
    const { knife: flying, ahead } = knife;
    // Duck a high knife while it is closing in from behind and through the
    // pass; leap a low one just before it arrives. Never jump into a high
    // knife: stay on the ground and duck instead.
    if (flying.kind === 'knife-high' && ahead < 3 && ahead > -9) duck = true;
    if (flying.kind === 'knife-low' && ahead < 0.5 && ahead > -6 && state.grounded) jump = true;
    if (flying.kind === 'knife-high' && ahead < 6) jump = false;
  }
  if (!hazard && !knife && state.gap < 9) pace = 1;
  if (state.searching > 0) pace = 1;
  return { pace, jump, duck };
}

/** Run the world forward with the pilot until a limit, or the run ends. */
function runForward(world, seconds, skill) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const decision = autopilot(world.state, skill);
    const events = world.step(STEP, decision.pace, decision.jump, decision.duck);
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, caught or escaped; any other
 * name is start) and return the screen to draw over it and the best score.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    runForward(world, START_SECONDS, 1);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Start with the farmer close behind, as after an early stumble, so the
    // frame shows the chase: the pilot sprints to pull away from there.
    world.state.gap = 9;
    runForward(world, PLAY_SECONDS, 1);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.score) };
  }
  if (name === 'caught') {
    // A blind pilot that stumbles into every fence: the farmer catches it.
    runForward(world, CAUGHT_LIMIT_SECONDS, 0);
    return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT, best: Math.floor(world.state.score) };
  }
  // Escaped: start at the Woods (850m) with a good pilot and play the last
  // stretch for real, so the score, corn and hides on the end screen are
  // ones the run actually earned on the way to freedom.
  world.state.distance = STAGES[3].from;
  world.state.gap = 12;
  world.state.nextSpawnAt = world.state.distance + 30;
  world.state.nextKnifeAt = world.state.distance + 40;
  runForward(world, ESCAPED_LIMIT_SECONDS, 1);
  return { screen: world.state.escaped ? SCREEN_ESCAPED : SCREEN_PLAY, best: Math.floor(world.state.score) };
}
