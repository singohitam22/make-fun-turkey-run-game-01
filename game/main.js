// main.js — Gravy Getaway: Pip the turkey escapes Thanksgiving dinner.
// State machine (title / play / paused / caught / escaped), the game loop,
// collisions, scoring, the HUD and the demo autopilot (?demo=1&shot=...).

import { SoundBank } from './audio.js';
import { createTurkey, updateTurkey, turkeyJump, turkeySlide, turkeyHide, turkeyUnhide, turkeyHitbox, drawTurkey, GROUND_Y } from './turkey.js';
import { createFarmer, updateFarmer, drawFarmer } from './farmer.js';
import { STAGES, ESCAPE_DISTANCE, stageForDistance, createObstacle, pickSpawnKind, pickPickupKind, openingObstacles, mulberry32 } from './levels.js';
import { drawSky, drawFarmyard, drawKitchen, drawGround, drawObstacle, drawPickup, drawHiddenTurkey } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const DEMO = params.get('demo') === '1';
const DEMO_SHOT = params.get('shot') || '';

const game = {
  state: 'title',
  score: 0,
  distance: 0,
  lives: 3,
  combo: 0,
  comboTimer: 0,
  multiplier: 1,
  speed: 300,
  scrollX: 0,
  spawnTimer: 1.2,
  obstacles: [],
  time: 0,
  best: 0,
  message: '',
  messageTimer: 0,
  stumbleTimer: 0,
  autopilot: false,
  demoFreeze: false,
  stageId: 0,
  hideSpot: null,
  rand: Math.random,
  flash: 0,
  muted: false,
};

let turkey = createTurkey();
let farmer = createFarmer();

const input = { left: false, right: false, jump: false };

function resetRun() {
  turkey = createTurkey();
  farmer = createFarmer();
  game.score = 0;
  game.distance = 0;
  game.lives = 3;
  game.combo = 0;
  game.comboTimer = 0;
  game.multiplier = 1;
  game.speed = STAGES[0].speed;
  game.scrollX = 0;
  game.spawnTimer = 1.4;
  game.stageId = 0;
  game.obstacles = openingObstacles();
  game.message = '';
  game.messageTimer = 0;
  game.stumbleTimer = 0;
  game.rand = Math.random;
}

function startRun() {
  resetRun();
  game.state = 'play';
  SoundBank.ensureContext();
  SoundBank.gobble();
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  game.best = Math.max(game.best, game.score);
  if (escaped) SoundBank.escapeJingle();
  else SoundBank.caughtSting();
}

function addScore(base, label) {
  const gained = base * game.multiplier;
  game.score += gained;
  if (label) showMessage(`${label} +${gained}`);
}

function showMessage(text) {
  game.message = text;
  game.messageTimer = 1.6;
}

function bumpCombo() {
  game.combo += 1;
  game.comboTimer = 4;
  game.multiplier = Math.min(8, 1 + Math.floor(game.combo / 3));
}

function hurtTurkey(reason) {
  if (turkey.invulnerableTimer > 0) return;
  if (turkey.shield) {
    turkey.shield = false;
    turkey.invulnerableTimer = 1.2;
    showMessage('Wishbone snapped — saved!');
    SoundBank.hitThud();
    return;
  }
  game.lives -= 1;
  game.combo = 0;
  game.multiplier = 1;
  game.stumbleTimer = 0.8;
  turkey.invulnerableTimer = 1.8;
  game.flash = 0.35;
  SoundBank.hitThud();
  showMessage(reason);
  if (game.lives <= 0) endRun(false);
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function obstacleHitbox(ob) {
  if (ob.kind === 'knife') return { x: ob.x - 11, y: ob.y - 34, w: 22, h: 50 };
  if (ob.kind === 'oven') return { x: ob.x - 48, y: ob.y - 96, w: 96, h: 96 };
  if (ob.kind === 'fence') return { x: ob.x - 8, y: ob.y - 64, w: 40, h: 64 };
  if (ob.kind === 'bale') return { x: ob.x - 32, y: ob.y - 76, w: 64, h: 76 };
  return { x: ob.x - 15, y: ob.y - 15, w: 30, h: 30 };
}

function spawnAhead() {
  const stage = stageForDistance(game.distance);
  const kind = pickSpawnKind(stage, game.rand);
  const x = 1350 + game.rand() * 120;
  const ob = createObstacle(kind, x);
  if (kind === 'knife') {
    ob.targetX = 500 + game.rand() * 600;
    ob.x = ob.targetX;
    SoundBank.knifeWhistle();
  }
  game.obstacles.push(ob);
  if (game.rand() < 0.5) {
    const pk = createObstacle(pickPickupKind(game.rand), x + 160 + game.rand() * 120);
    game.obstacles.push(pk);
  }
}

function updatePlay(dt) {
  const stage = stageForDistance(game.distance);
  if (stage.id !== game.stageId) {
    game.stageId = stage.id;
    if (game.distance > 0) {
      showMessage(`${stage.name} — ${stage.subtitle}`);
      SoundBank.stageJingle();
    }
  }
  game.speed = stage.speed + Math.min(60, game.distance * 0.02);
  game.distance += (game.speed * dt) / 28;
  game.scrollX += game.speed * dt;
  game.time += dt;

  if (game.stumbleTimer > 0) game.stumbleTimer -= dt;
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) { game.combo = 0; game.multiplier = 1; }
  }
  if (game.messageTimer > 0) game.messageTimer -= dt;
  if (game.flash > 0) game.flash -= dt;

  // Spawning.
  game.spawnTimer -= dt;
  if (game.spawnTimer <= 0) {
    game.spawnTimer = stage.spawnEvery * (0.8 + game.rand() * 0.4);
    spawnAhead();
  }

  // Hide spot detection.
  game.hideSpot = null;
  for (const ob of game.obstacles) {
    if (ob.kind === 'haystack' && Math.abs(ob.x - turkey.x) < 70) game.hideSpot = ob;
  }

  // Autopilot (demo + a gentle helper): jump fences/bales/ovens, dodge knives.
  if (game.autopilot) autopilotThink();

  updateTurkey(turkey, input, dt, game.speed);

  // Move obstacles with the world; knives fall once armed.
  for (const ob of game.obstacles) {
    if (ob.kind === 'knife') {
      if (!ob.falling) {
        ob.warnTimer -= dt;
        if (ob.warnTimer <= 0) { ob.falling = true; ob.vy = 0; }
      } else {
        ob.vy += 2400 * dt;
        ob.y += ob.vy * dt;
      }
    } else {
      ob.x -= game.speed * dt;
    }
    if (ob.kind === 'knife' && ob.falling) ob.x -= game.speed * dt * 0.4;
  }
  game.obstacles = game.obstacles.filter((ob) => ob.x > -160 && ob.y < 760);

  // Collisions and pickups.
  const tb = turkeyHitbox(turkey);
  for (const ob of game.obstacles) {
    if (ob.hit || ob.passed) continue;
    if (ob.kind === 'corn' || ob.kind === 'feather' || ob.kind === 'gravy' || ob.kind === 'wishbone') {
      if (rectsOverlap(tb, obstacleHitbox(ob))) {
        ob.hit = true;
        if (ob.kind === 'corn') { addScore(50, 'Corn!'); bumpCombo(); }
        if (ob.kind === 'feather') { addScore(25, 'Feather!'); bumpCombo(); }
        if (ob.kind === 'gravy') {
          addScore(100, 'GRAVY BOOST!');
          farmer.gap = Math.min(24, farmer.gap + 5);
          SoundBank.powerupFanfare();
        }
        if (ob.kind === 'wishbone') {
          turkey.shield = true;
          addScore(75, 'Wishbone shield!');
          SoundBank.powerupFanfare();
        }
        SoundBank.pickupChirp();
      }
      continue;
    }
    if (ob.kind === 'haystack') continue;
    if (rectsOverlap(tb, obstacleHitbox(ob))) {
      ob.hit = true;
      if (ob.kind === 'knife') hurtTurkey('Carving knife! -1 life');
      else if (ob.kind === 'oven') hurtTurkey('Oven burn! -1 life');
      else hurtTurkey('Tripped! The farmer gains…');
      continue;
    }
    // Near miss: cleared an obstacle while close = combo.
    if (!ob.passed && ob.x + 60 < turkey.x - 30) {
      ob.passed = true;
      bumpCombo();
      game.score += 10 * game.multiplier;
    }
  }

  // The farmer chases.
  const farmerEvent = updateFarmer(farmer, dt, {
    stumbling: game.stumbleTimer > 0,
    hiding: turkey.hidden,
    cleanRun: game.stumbleTimer <= 0 && !turkey.hidden,
    stage: stage.id,
  });
  if (farmerEvent === 'shout') SoundBank.farmerShout();
  if (farmerEvent === 'caught') {
    endRun(false);
    return;
  }

  // Distance score trickles in; escape at the back door.
  game.score += dt * 12 * game.multiplier;
  if (game.distance >= ESCAPE_DISTANCE) endRun(true);
}

function autopilotThink() {
  // Jump anything solid ahead; sidestep a falling knife's shadow.
  // Trigger CLOSE (150 px): the jump's high arc must still be up while the
  // obstacle crosses the turkey — jumping too early lands Pip on it.
  for (const ob of game.obstacles) {
    const dx = ob.x - turkey.x;
    if ((ob.kind === 'fence' || ob.kind === 'bale' || ob.kind === 'oven') && dx > 0 && dx < 150 && turkey.onGround) {
      turkeyJump(turkey);
      SoundBank.jumpWhoosh();
    }
    if (ob.kind === 'knife' && !ob.falling && Math.abs(ob.targetX - turkey.x) < 70) {
      input.left = turkey.x > 260;
      input.right = turkey.x <= 260;
      setTimeout(() => { input.left = false; input.right = false; }, 350);
    }
  }
  if (game.hideSpot && farmer.gap < 6 && !turkey.hidden) {
    turkeyHide(turkey, game.hideSpot);
    SoundBank.hideRustle();
  }
  if (turkey.hidden && turkey.hideTimer < 0.6) turkeyUnhide(turkey);
}

function drawHUD() {
  const stage = stageForDistance(game.distance);
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(58, 36, 19, 0.82)';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = '#f7e8c9';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE ${Math.floor(game.score)}`, 18, 40);
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`${Math.floor(game.distance)} m / ${ESCAPE_DISTANCE} m`, 300, 38);
  ctx.fillText(`STAGE: ${stage.name}`, 560, 38);
  // Lives as hearts.
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < game.lives ? '#ff5a4e' : 'rgba(247,232,201,0.3)';
    ctx.fillText('♥', 830 + i * 34, 40);
  }
  // Combo.
  if (game.multiplier > 1) {
    ctx.fillStyle = '#ffd778';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`GOBBLE STREAK x${game.multiplier}`, 950, 40);
  }
  // Farmer gap meter, with a dark pill behind the label so it reads on sky.
  ctx.fillStyle = 'rgba(58, 36, 19, 0.82)';
  ctx.fillRect(18, 74, 260, 14);
  ctx.fillStyle = farmer.gap < 5 ? '#c0392b' : '#e8a13a';
  ctx.fillRect(18, 74, 260 * (farmer.gap / 24), 14);
  ctx.fillStyle = 'rgba(58, 36, 19, 0.7)';
  ctx.font = 'bold 15px Georgia, serif';
  const farmerLabel = `FARMER ${farmer.gap < 5 ? 'RIGHT BEHIND YOU!' : `${Math.floor(farmer.gap)} m back`}`;
  ctx.fillRect(14, 92, ctx.measureText(farmerLabel).width + 16, 22);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.fillText(farmerLabel, 22, 108);
  if (turkey.shield) {
    ctx.fillStyle = '#ffd778';
    ctx.fillText('WISHBONE SHIELD', 300, 106);
  }
  if (game.hideSpot && !turkey.hidden) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('Press H to HIDE in the haystack!', 560, 106);
  }
  if (turkey.hidden) {
    ctx.fillStyle = '#ffd778';
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillText('HIDDEN… hold still! (hide ' + Math.ceil(turkey.hideTimer) + 's)', 560, 106);
  }
  // Floating message.
  if (game.messageTimer > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, 640, 150);
  }
  ctx.restore();
}

function drawTitle() {
  const stage = STAGES[0];
  drawSky(ctx, stage, 0, game.time);
  drawFarmyard(ctx, stage, 0);
  drawGround(ctx, stage);
  drawTurkey(ctx, { ...turkey, x: 640, y: GROUND_Y, runPhase: 0, wingFlap: 0.6 }, game.time);
  ctx.save();
  ctx.fillStyle = 'rgba(58, 36, 19, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd778';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('GRAVY GETAWAY', 640, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillText('A turkey escape game — dinner is at 6 PM. You are the main course.', 640, 222);
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Run from Farmer Bram through the farmyard, the barn and the kitchen.', 640, 268);
  ctx.fillText('Jump fences and ovens, dodge falling carving knives, hide in haystacks.', 640, 300);
  ctx.fillStyle = '#ffd778';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('▶  CLICK or press SPACE to run  ◀', 640, 380);
  ctx.fillStyle = '#f7e8c9';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('← → move · Space jump · S slide · H hide · P pause · M mute', 640, 430);
  ctx.fillText('Grab corn & feathers for points — Gobble Streaks multiply your score!', 640, 462);
  ctx.fillText('Reach 1500 m and slip out the back door. Get caught… and you are dinner.', 640, 494);
  ctx.font = 'italic 18px Georgia, serif';
  ctx.fillStyle = '#e8c98f';
  ctx.fillText('An original game: Pip the turkey, Farmer Bram, and one very hot oven.', 640, 660);
  ctx.restore();
}

function drawEnd(escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(46, 90, 40, 0.72)' : 'rgba(90, 20, 10, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd778';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 220);
  ctx.fillStyle = '#fff';
  ctx.font = '28px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'Pip slipped out the back door — Thanksgiving is saved!'
      : 'Farmer Bram caught Pip… dinner is served. Gobble gobble. (Sorry, Pip.)',
    640, 280,
  );
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText(`Final score: ${Math.floor(game.score)}   ·   Distance: ${Math.floor(game.distance)} m`, 640, 350);
  ctx.fillText(`Best score: ${Math.floor(game.best)}`, 640, 392);
  ctx.fillStyle = '#ffd778';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Press SPACE or CLICK to run again', 640, 470);
  ctx.restore();
}

function drawPaused() {
  ctx.save();
  ctx.fillStyle = 'rgba(58, 36, 19, 0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('PAUSED', 640, 330);
  ctx.font = '26px Georgia, serif';
  ctx.fillText('Press P to keep running — the farmer waits for no turkey.', 640, 390);
  ctx.restore();
}

function render() {
  const stage = stageForDistance(game.distance);
  ctx.clearRect(0, 0, 1280, 720);
  if (game.state === 'title') { drawTitle(); return; }
  if (stage.id === 2) drawKitchen(ctx, stage, game.scrollX);
  else {
    drawSky(ctx, stage, game.scrollX, game.time);
    drawFarmyard(ctx, stage, game.scrollX);
  }
  drawGround(ctx, stage);
  for (const ob of game.obstacles) {
    if (ob.kind === 'corn' || ob.kind === 'feather' || ob.kind === 'gravy' || ob.kind === 'wishbone') drawPickup(ctx, ob, game.time);
    else drawObstacle(ctx, ob, game.time);
  }
  if (turkey.hidden) drawHiddenTurkey(ctx, turkey, game.hideSpot);
  drawFarmer(ctx, farmer, turkey.x, game.time);
  drawTurkey(ctx, turkey, game.time);
  drawHUD();
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(192, 57, 43, ${game.flash})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (game.state === 'paused') drawPaused();
  if (game.state === 'caught') drawEnd(false);
  if (game.state === 'escaped') drawEnd(true);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (game.state === 'play' && !game.demoFreeze) updatePlay(dt);
  else if (game.state === 'title') game.time += dt;
  render();
  requestAnimationFrame(loop);
}

// --- Input ---------------------------------------------------------------
function onJumpKey() {
  if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') { startRun(); return; }
  if (game.state === 'play' && turkeyJump(turkey)) SoundBank.jumpWhoosh();
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  SoundBank.ensureContext();
  switch (e.code) {
    case 'ArrowLeft': case 'KeyA': input.left = true; break;
    case 'ArrowRight': case 'KeyD': input.right = true; break;
    case 'ArrowUp': case 'KeyW': case 'Space': e.preventDefault(); onJumpKey(); break;
    case 'ArrowDown': case 'KeyS':
      if (game.state === 'play' && turkeySlide(turkey)) SoundBank.slideSwish();
      break;
    case 'KeyH':
      if (game.state === 'play') {
        if (turkey.hidden) turkeyUnhide(turkey);
        else if (turkeyHide(turkey, game.hideSpot)) SoundBank.hideRustle();
      }
      break;
    case 'KeyP':
      if (game.state === 'play') game.state = 'paused';
      else if (game.state === 'paused') game.state = 'play';
      break;
    case 'KeyM':
      game.muted = SoundBank.toggleMute();
      showMessage(game.muted ? 'Sound off' : 'Sound on');
      break;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});
canvas.addEventListener('mousedown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (1280 / rect.width);
  const y = (e.clientY - rect.top) * (720 / rect.height);
  if (game.state === 'title' || game.state === 'caught' || game.state === 'escaped') { startRun(); return; }
  if (game.state === 'play') {
    if (y > 480) { if (turkeySlide(turkey)) SoundBank.slideSwish(); }
    else if (x < turkey.x) input.left = true;
    else if (x > turkey.x + 120) input.right = true;
    else onJumpKey();
  }
});
canvas.addEventListener('mouseup', () => { input.left = false; input.right = false; });

// --- Demo autopilot: ?demo=1&shot=title|play|gameover|escaped --------------
function setupDemoShot() {
  game.autopilot = true;
  game.rand = mulberry32(20261127);
  if (DEMO_SHOT === 'title') {
    game.state = 'title';
  } else if (DEMO_SHOT === 'play') {
    resetRun();
    game.state = 'play';
    game.distance = 520; // mid-run, Barn stage
    game.score = 1250;
    game.combo = 6;
    game.multiplier = 3;
    farmer.gap = 4.5; // Bram is right behind Pip — dramatic
    turkey.y = GROUND_Y - 130; // mid-jump
    turkey.onGround = false;
    turkey.vy = -220;
    game.obstacles = [
      createObstacle('oven', 760),
      createObstacle('fence', 1020),
      createObstacle('haystack', 1180),
      createObstacle('corn', 620),
      createObstacle('corn', 665),
      createObstacle('feather', 900),
    ];
    const knife = createObstacle('knife', 640);
    knife.falling = true; // already plunging mid-air so the blade shows
    knife.y = 300;
    knife.vy = 320;
    knife.targetX = 640;
    game.obstacles.push(knife);
    game.demoFreeze = true; // hold the composed frame for the screenshot
  } else if (DEMO_SHOT === 'gameover') {
    resetRun();
    game.state = 'caught';
    game.score = 1840;
    game.distance = 812;
    game.lives = 0;
    game.best = 1840;
    farmer.gap = 0;
  } else if (DEMO_SHOT === 'escaped') {
    resetRun();
    game.state = 'escaped';
    game.score = 6420;
    game.distance = 1500;
    game.best = 6420;
  }
  window.__demoReady = true;
}

// Exposed for local play-testing only (headless checks read state/distance).
window.__gravyGame = game;

if (DEMO) {
  resetRun();
  setupDemoShot();
} else {
  resetRun();
}
requestAnimationFrame(loop);
