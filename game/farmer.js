// farmer.js — Farmer Bram, the chaser. He never stops, he searches the
// haystacks when Pip hides, and he lunges when he gets close.

export function createFarmer() {
  return {
    x: -40, // world offset behind the turkey; gap is measured in metres
    gap: 14, // metres behind Pip; 0 means caught
    speed: 0,
    lungeTimer: 4.0,
    lungeFlash: 0,
    searching: false,
    searchTimer: 0,
    runPhase: 0,
    shoutTimer: 8.0,
  };
}

// Gap shrinks when Pip stumbles, grows while Pip runs clean.
// Returns 'caught' when the gap closes, otherwise null.
export function updateFarmer(farmer, dt, opts) {
  const { stumbling, hiding, cleanRun, stage } = opts;
  farmer.runPhase += dt * 10;

  if (hiding) {
    // Bram stops and searches the haystacks instead of chasing.
    farmer.searching = true;
    farmer.searchTimer = 1.6;
    farmer.gap = Math.min(22, farmer.gap + 2.2 * dt);
  } else {
    farmer.searching = false;
    if (stumbling) farmer.gap -= 2.0 * dt;
    else if (cleanRun) farmer.gap += 0.55 * dt;
    farmer.gap -= (0.06 + stage * 0.04) * dt; // slow relentless pressure
    farmer.gap = Math.max(0, Math.min(24, farmer.gap));
  }

  // Periodic lunge: telegraphed, then the gap snaps closer.
  farmer.lungeTimer -= dt;
  if (farmer.lungeTimer <= 0) {
    farmer.lungeTimer = 3.2 + Math.random() * 2.2;
    farmer.lungeFlash = 0.7;
    farmer.gap = Math.max(0, farmer.gap - 2.0);
  }
  if (farmer.lungeFlash > 0) farmer.lungeFlash -= dt;

  farmer.shoutTimer -= dt;
  if (farmer.shoutTimer <= 0) {
    farmer.shoutTimer = 9 + Math.random() * 6;
    return 'shout';
  }
  if (farmer.gap <= 0) return 'caught';
  return null;
}

export function farmerScreenX(turkeyX, gap) {
  // The farmer trails behind Pip; closer gap = closer on screen.
  return turkeyX - 170 - gap * 9;
}

// Draw Bram: straw hat, red shirt, blue overalls, pitchfork, angry moustache.
export function drawFarmer(ctx, farmer, turkeyX, time) {
  const x = farmerScreenX(turkeyX, farmer.gap);
  if (x < -160) return; // too far back to see
  const y = 600;
  const bob = Math.sin(farmer.runPhase) * 3;

  ctx.save();
  ctx.translate(x, y + bob);

  // Pitchfork, held high while running.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(26, -30);
  ctx.lineTo(44, -108);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(44 + i * 7, -108);
    ctx.lineTo(44 + i * 7, -124);
    ctx.stroke();
  }

  // Legs.
  const step = Math.sin(farmer.runPhase) * 14;
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + step, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - step, 0);
  ctx.stroke();

  // Overalls + red shirt.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-18, -104, 36, 40);
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-18, -82, 36, 34);
  ctx.fillStyle = '#e8c98f';
  ctx.fillRect(-18, -104, 36, 8);

  // Head, moustache, angry brows.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -118, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(-14, -124, 28, 6); // moustache
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -130);
  ctx.lineTo(-2, -126);
  ctx.moveTo(10, -130);
  ctx.lineTo(2, -126);
  ctx.stroke();

  // Straw hat.
  ctx.fillStyle = '#d9b96a';
  ctx.beginPath();
  ctx.ellipse(0, -130, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-12, -146, 24, 16);
  ctx.fillStyle = '#a0522d';
  ctx.fillRect(-12, -134, 24, 4);

  // Lunge telegraph: big "!" above Bram.
  if (farmer.lungeFlash > 0) {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -168);
  }
  // Searching: question marks while he pokes the haystack.
  if (farmer.searching) {
    ctx.fillStyle = '#3a2413';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('?', 24, -168 + Math.sin(time * 5) * 4);
  }
  // Sweat drop when he is closing in — the chase is almost over.
  if (farmer.gap < 5 && !farmer.searching) {
    ctx.fillStyle = '#7fb3d5';
    ctx.beginPath();
    ctx.ellipse(14, -140 + Math.sin(time * 6) * 2, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
