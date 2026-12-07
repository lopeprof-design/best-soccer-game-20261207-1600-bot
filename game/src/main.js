// Stadion Senja — the entry point: the game loop, the screens, and the
// ?shot= staging used for the screenshots. No network, no libraries.

import { VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createWorld, startMatch, updateWorld } from './world.js';
import { render } from './render.js';
import { worldForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sounds = new SoundBank();
const input = new Input(canvas);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

// A staged shot poses the match and never runs the loop; the live game
// starts on the title screen and runs in real time.
const world = shotName ? worldForShot(shotName, seed) : createWorld(seed);
// Exposed for play-testing only (the game never reads it back).
window.__world = world;

function announce(text) {
  if (status) status.textContent = text;
}

let last = performance.now();
let shotFrames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = now / 1000;

  if (!shotName) {
    // Menu keys.
    if (input.wasPressed('m')) {
      const muted = sounds.toggleMute();
      announce(muted ? 'Suara mati' : 'Suara hidup');
    }
    if (world.state === 'title') {
      if (input.wasPressed(' ') || input.wasClicked()) {
        sounds.unlock();
        sounds.click();
        startMatch(world, sounds);
        announce('Kickoff! Garuda Merah melawan Biru Samudra.');
      }
    } else if (world.state === 'over') {
      if (input.wasPressed('r') || input.wasClicked()) {
        sounds.unlock();
        sounds.click();
        startMatch(world, sounds);
        announce('Kickoff! Pertandingan baru dimulai.');
      }
    } else if (world.state === 'play' || world.state === 'celebrate') {
      if (input.wasPressed('p') || input.wasPressed('escape')) {
        world.paused = !world.paused;
        if (sounds) sounds.click();
      }
      if (input.down(' ') || input.mouse.down) sounds.unlock();
      updateWorld(world, input, sounds, dt);
    }
  }

  render(ctx, world, time);
  input.endFrame();

  if (shotName) {
    // Let the staged scene settle for a couple of frames, then signal the
    // screenshot tool that the frame is ready.
    shotFrames += 1;
    if (shotFrames >= 3) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
