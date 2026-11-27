// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between five screens: title, play,
// paused, caught and escaped.
//
// ?seed=N fixes the hazard pattern. ?shot=start|play|caught|escaped (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './tuning.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIT, EVENT_HIDE, EVENT_OVER, EVENT_PICKUP } from './escape.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './controls.js';
import { createRenderer, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './art.js';
import { createAudio } from './audio.js';
import { stageShot } from './scenes.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let titleSteps = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.click();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Three lives. Run 1000 metres to the woods.');
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_CAUGHT;
    if (world.state.score > best) {
      best = Math.floor(world.state.score);
      saveBest(best);
    }
    if (escaped) audio.win();
    else audio.lose();
    announce(
      escaped
        ? 'Escaped! Score ' + Math.floor(world.state.score) + '. Best ' + best + '.'
        : 'Caught! Score ' + Math.floor(world.state.score) + '. Best ' + best + '.',
    );
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_ESCAPED)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // A caught run behind the title restarts itself.
      if (world.state.over) world.reset();
      titleSteps += 1;
      if (titleSteps % 6 === 0) {
        // Reuse the screenshot pilot's decisions through a tiny local look:
        // jump when a fence or oven is close, duck under a high knife.
        let jump = false;
        let duck = false;
        for (const obstacle of world.state.obstacles) {
          const ahead = obstacle.at - world.state.distance;
          if (ahead > 0.5 && ahead < 4.6 && (obstacle.kind === 'fence' || obstacle.kind === 'oven') && world.state.grounded) jump = true;
        }
        for (const knife of world.state.knives) {
          const ahead = knife.at - world.state.distance;
          // Knives are thrown from behind, so watch them closing in from
          // negative distance: duck a high one through the pass, leap a low
          // one just before it arrives, never jump into a high one.
          if (ahead > -9 && ahead < 3 && knife.kind === 'knife-high') duck = true;
          if (ahead > -6 && ahead < 0.5 && knife.kind === 'knife-low' && world.state.grounded) jump = true;
          if (ahead > -12 && ahead < 6 && knife.kind === 'knife-high') jump = false;
        }
        const events = world.step(STEP, world.state.gap < 9 ? 1 : 0, jump, duck);
        if (events & EVENT_OVER) world.reset();
      } else {
        world.step(STEP, 0, false, false);
      }
      return;
    }
    const events = world.step(STEP, input.pace(), input.takeJump(), input.ducking());
    if (events & EVENT_HIT) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit. One life left.' : 'Hit. ' + world.state.lives + ' lives left.');
    }
    if (events & EVENT_PICKUP) audio.pickup();
    if (events & EVENT_HIDE) audio.hide();
    if (world.state.gap < 4.5 && Math.floor(world.state.time * 2) % 4 === 0) audio.gobble();
    if (events & EVENT_OVER) endGame(Boolean(events & EVENT_ESCAPED));
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Turkey Trot. Press Space or click to run.');
  // A tiny read-only hook for play-testing: the live screen and the run's numbers.
  window.__turkeyState = () => ({
    screen,
    score: Math.floor(world.state.score),
    distance: Math.floor(world.state.distance),
    lives: world.state.lives,
    gap: Number(world.state.gap.toFixed(2)),
    corn: world.state.corn,
    over: world.state.over,
    escaped: world.state.escaped,
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
