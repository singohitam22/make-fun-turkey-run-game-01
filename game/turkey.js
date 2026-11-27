// turkey.js — the player: a turkey called Pip who saw the menu.
// Physics (jump / slide / hide) and all of Pip's canvas art live here.

export const TURKEY_START_X = 300;
export const TURKEY_MIN_X = 110;
export const TURKEY_MAX_X = 560;
export const GROUND_Y = 600;

export function createTurkey() {
  return {
    x: TURKEY_START_X,
    y: GROUND_Y,
    vy: 0,
    width: 74,
    height: 78,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    hidden: false,
    hideTimer: 0,
    invulnerableTimer: 0,
    shield: false,
    landSquash: 0,
    runPhase: 0,
    wingFlap: 0,
    facing: 1,
  };
}

export function turkeyJump(turkey) {
  if (turkey.hidden) return false;
  if (!turkey.onGround) return false;
  turkey.vy = -880; // high enough to clear an oven (96 px) with margin
  turkey.onGround = false;
  turkey.sliding = false;
  turkey.slideTimer = 0;
  return true;
}

export function turkeySlide(turkey) {
  if (!turkey.onGround || turkey.hidden) return false;
  turkey.sliding = true;
  turkey.slideTimer = 0.55;
  return true;
}

export function turkeyHide(turkey, nearHideSpot) {
  if (!nearHideSpot || !turkey.onGround || turkey.hidden) return false;
  turkey.hidden = true;
  turkey.hideTimer = 3.0;
  return true;
}

export function turkeyUnhide(turkey) {
  turkey.hidden = false;
  turkey.hideTimer = 0;
}

export function updateTurkey(turkey, input, dt, speed) {
  // Left / right shuffling so the player can dodge falling knives.
  if (input.left) turkey.x -= 340 * dt;
  if (input.right) turkey.x += 340 * dt;
  turkey.x = Math.max(TURKEY_MIN_X, Math.min(TURKEY_MAX_X, turkey.x));

  if (turkey.slideTimer > 0) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) turkey.sliding = false;
  }
  if (turkey.hideTimer > 0) {
    turkey.hideTimer -= dt;
    if (turkey.hideTimer <= 0) turkeyUnhide(turkey);
  }
  if (turkey.invulnerableTimer > 0) turkey.invulnerableTimer -= dt;

  // Gravity and landing.
  if (!turkey.onGround) {
    turkey.vy += 2100 * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= GROUND_Y) {
      turkey.y = GROUND_Y;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.landSquash = 0.14; // squash-and-stretch on landing
    }
  }
  if (turkey.landSquash > 0) turkey.landSquash -= dt;
  turkey.runPhase += dt * (speed / 34);
  turkey.wingFlap += dt * (turkey.onGround ? 9 : 4);
}

export function turkeyHitbox(turkey) {
  const h = turkey.sliding ? 44 : turkey.height;
  return {
    x: turkey.x - 30,
    y: turkey.y - h,
    w: 60,
    h,
  };
}

// Draw Pip: fanned tail, plump brown body, flapping wing, red wattle,
// running legs, and a very worried expression.
export function drawTurkey(ctx, turkey, time) {
  if (turkey.hidden) return; // hidden behind the haystack — see render.js
  const bob = turkey.onGround ? Math.sin(turkey.runPhase) * 3 : 0;
  const blink = turkey.invulnerableTimer > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) return;

  ctx.save();
  ctx.translate(turkey.x, turkey.y + bob);
  if (turkey.landSquash > 0) ctx.scale(1 + turkey.landSquash, 1 - turkey.landSquash * 0.7);
  if (turkey.sliding) ctx.scale(1.25, 0.62);

  // Fanned tail feathers.
  for (let i = -2; i <= 2; i++) {
    ctx.save();
    ctx.rotate(i * 0.32 - 0.5);
    ctx.fillStyle = i % 2 === 0 ? '#8a5a2b' : '#6b4423';
    ctx.beginPath();
    ctx.ellipse(-26, -58, 11, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(-26, -84, 6, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(0, -38, 34, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f5c2e';
  ctx.beginPath();
  ctx.ellipse(0, -30, 26, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing, flapping while running.
  const flap = Math.sin(turkey.wingFlap) * 0.5;
  ctx.save();
  ctx.translate(-6, -42);
  ctx.rotate(-0.5 + flap * 0.5);
  ctx.fillStyle = '#5d3a1a';
  ctx.beginPath();
  ctx.ellipse(-14, 0, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head and neck.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(14, -78, 14, 26);
  ctx.fillStyle = '#a06a35';
  ctx.beginPath();
  ctx.arc(24, -82, 15, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(36, -86);
  ctx.lineTo(54, -80);
  ctx.lineTo(36, -76);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(34, -70, 5, 9, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Worried eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(28, -86, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(30, -86, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Running legs.
  if (turkey.onGround && !turkey.sliding) {
    const step = Math.sin(turkey.runPhase) * 12;
    ctx.strokeStyle = '#e8a13a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-8 + step, 0);
    ctx.moveTo(8, -6);
    ctx.lineTo(8 - step, 0);
    ctx.stroke();
  }

  // Wishbone shield ring.
  if (turkey.shield) {
    ctx.strokeStyle = 'rgba(255, 215, 120, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -42, 52, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
