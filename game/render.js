// render.js — everything the eye sees: autumn skies, the farm and the
// kitchen, the oven and the falling knives, and the HUD.

import { GROUND_Y } from './turkey.js';

export function drawSky(ctx, stage, scrollX, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, 620);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 620);

  // Low autumn sun.
  ctx.fillStyle = 'rgba(255, 214, 130, 0.95)';
  ctx.beginPath();
  ctx.arc(1050, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 130, 0.35)';
  ctx.beginPath();
  ctx.arc(1050, 110, 74, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 244, 220, 0.85)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 - scrollX * 0.08 + time * 6) % 1500 + 1500) % 1500 - 110;
    const cy = 70 + i * 42;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 6, 48, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Falling leaves.
  ctx.fillStyle = 'rgba(200, 90, 30, 0.8)';
  for (let i = 0; i < 14; i++) {
    const lx = (i * 173 + time * 24) % 1320 - 20;
    const ly = (i * 97 + time * 46) % 560 + 20;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(time * 1.4 + i);
    ctx.fillRect(-5, -3, 10, 6);
    ctx.restore();
  }
}

export function drawFarmyard(ctx, stage, scrollX) {
  // Distant barn and silo.
  const bx = 260 - (scrollX * 0.25 % 1400);
  ctx.fillStyle = '#a63d2a';
  ctx.fillRect(bx, 380, 220, 220);
  ctx.fillStyle = '#7a2c1e';
  ctx.beginPath();
  ctx.moveTo(bx - 14, 382);
  ctx.lineTo(bx + 110, 300);
  ctx.lineTo(bx + 234, 382);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(bx + 90, 500, 40, 100);
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(bx + 300, 420, 70, 180);
  ctx.beginPath();
  ctx.ellipse(bx + 335, 420, 36, 22, 0, Math.PI, 0);
  ctx.fill();

  // Fence posts scrolling past.
  ctx.fillStyle = '#6b4423';
  for (let x = -((scrollX * 0.6) % 90); x < 1300; x += 90) {
    ctx.fillRect(x, 540, 10, 60);
  }
  ctx.fillRect(0, 548, 1280, 8);
  ctx.fillRect(0, 574, 1280, 8);

  // Pumpkins near the ground.
  for (let i = 0; i < 5; i++) {
    const px = ((i * 397 - scrollX * 0.6) % 1500 + 1500) % 1500 - 60;
    drawPumpkin(ctx, px, 592);
  }
}

export function drawKitchen(ctx, stage, scrollX) {
  // Warm kitchen wall, window, hanging pots and a checkered floor line.
  ctx.fillStyle = '#8a5a3a';
  ctx.fillRect(0, 0, 1280, 620);
  // Kitchen window, kept below the HUD bar so labels never overlap it.
  ctx.fillStyle = '#f2d8a0';
  ctx.fillRect(80, 150, 220, 180);
  ctx.fillStyle = '#fbe3b0';
  ctx.fillRect(96, 166, 188, 148);
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(190, 166);
  ctx.lineTo(190, 314);
  ctx.moveTo(96, 240);
  ctx.lineTo(284, 240);
  ctx.stroke();
  // Hanging copper pots.
  for (let i = 0; i < 4; i++) {
    const px = 480 + i * 180;
    ctx.strokeStyle = '#5d3a1a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, 60);
    ctx.stroke();
    ctx.fillStyle = '#b87333';
    ctx.beginPath();
    ctx.arc(px, 92, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(px, 92, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Big wall clock: dinner time is coming.
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(1120, 120, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2413';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(1120, 120, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1120, 120);
  ctx.lineTo(1120, 84);
  ctx.moveTo(1120, 120);
  ctx.lineTo(1148, 128);
  ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('DINNER 6 PM', 1120, 200);
  // The back door — Pip's way out at 1500 m. It stays shut until he earns it.
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(40, 380, 110, 220);
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(52, 392, 86, 208);
  ctx.fillStyle = '#ffd778';
  ctx.beginPath();
  ctx.arc(126, 500, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7e8c9';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('BACK DOOR →', 95, 360);
}

function drawPumpkin(ctx, x, y) {
  ctx.fillStyle = '#d96c27';
  ctx.beginPath();
  ctx.ellipse(x, y, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c25e1e';
  ctx.beginPath();
  ctx.ellipse(x - 8, y, 9, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 8, y, 9, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d7a2a';
  ctx.fillRect(x - 3, y - 22, 6, 10);
}

export function drawGround(ctx, stage) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, 1280, 120);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, GROUND_Y, 1280, 6);
  // Grass tufts / tile lines.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 2;
  for (let x = 20; x < 1280; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 26);
    ctx.lineTo(x + 10, GROUND_Y + 14);
    ctx.moveTo(x + 14, GROUND_Y + 26);
    ctx.lineTo(x + 22, GROUND_Y + 12);
    ctx.stroke();
  }
}

export function drawObstacle(ctx, ob, time) {
  if (ob.kind === 'fence') {
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(ob.x - 4, ob.y - ob.h, 8, ob.h);
    ctx.fillRect(ob.x + 16, ob.y - ob.h, 8, ob.h);
    ctx.fillRect(ob.x - 14, ob.y - ob.h + 8, 56, 9);
    ctx.fillRect(ob.x - 14, ob.y - ob.h + 30, 56, 9);
  } else if (ob.kind === 'bale') {
    ctx.fillStyle = '#d9b96a';
    ctx.beginPath();
    ctx.arc(ob.x, ob.y - 38, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a8894a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ob.x, ob.y - 38, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ob.x - 38, ob.y - 38);
    ctx.lineTo(ob.x + 38, ob.y - 38);
    ctx.stroke();
  } else if (ob.kind === 'oven') {
    // A hot oven with a glowing door and a heat-blast telegraph.
    const glow = 0.6 + Math.sin(time * 6) * 0.3;
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(ob.x - 48, ob.y - ob.h, 96, ob.h);
    ctx.fillStyle = '#555';
    ctx.fillRect(ob.x - 48, ob.y - ob.h, 96, 12);
    ctx.fillStyle = `rgba(255, ${Math.floor(90 + glow * 90)}, 20, ${0.75 + glow * 0.25})`;
    ctx.fillRect(ob.x - 34, ob.y - 62, 68, 48);
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 4;
    ctx.strokeRect(ob.x - 34, ob.y - 62, 68, 48);
    ctx.fillStyle = '#ff5a1e';
    ctx.beginPath();
    ctx.moveTo(ob.x - 24, ob.y - 58);
    ctx.lineTo(ob.x - 12, ob.y - 34);
    ctx.lineTo(ob.x - 30, ob.y - 34);
    ctx.lineTo(ob.x - 14, ob.y - 18);
    ctx.lineTo(ob.x - 34, ob.y - 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOT!', ob.x, ob.y - ob.h - 12);
  } else if (ob.kind === 'knife') {
    if (!ob.falling) {
      // Telegraph: a red shadow + warning where the knife will land.
      ctx.fillStyle = 'rgba(192, 57, 43, 0.35)';
      ctx.beginPath();
      ctx.ellipse(ob.targetX, GROUND_Y + 4, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', ob.targetX, GROUND_Y - 84);
    }
    drawKnife(ctx, ob.x, ob.y);
  } else if (ob.kind === 'haystack') {
    ctx.fillStyle = '#d9b96a';
    ctx.beginPath();
    ctx.moveTo(ob.x - 55, ob.y);
    ctx.quadraticCurveTo(ob.x, ob.y - 120, ob.x + 55, ob.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a8894a';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(ob.x + i * 18, ob.y - 88 + Math.abs(i) * 14);
      ctx.lineTo(ob.x + i * 18, ob.y - 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#3a2413';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDE [H]', ob.x, ob.y - 104);
  }
}

export function drawKnife(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#dfe6ea';
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(11, 6);
  ctx.lineTo(-11, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a97a0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2413';
  ctx.fillRect(-9, 6, 18, 16);
  ctx.restore();
}

export function drawPickup(ctx, ob, time) {
  const bobY = Math.sin(time * 4 + ob.bob) * 5;
  ctx.save();
  ctx.translate(ob.x, ob.y + bobY);
  if (ob.kind === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a9a2a';
    ctx.fillRect(-4, 12, 8, 10);
  } else if (ob.kind === 'feather') {
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 14, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a89a7a';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.stroke();
  } else if (ob.kind === 'gravy') {
    ctx.fillStyle = '#c98a3d';
    ctx.beginPath();
    ctx.ellipse(0, 4, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-14, -8, 28, 10);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GRAVY', 0, -12);
  } else if (ob.kind === 'wishbone') {
    ctx.strokeStyle = '#f7f0dd';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-10, -10);
    ctx.moveTo(0, 10);
    ctx.lineTo(10, -10);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHiddenTurkey(ctx, turkey, haystack) {
  // Only Pip's tail feathers poke out of the haystack — the joke lands here.
  if (!haystack) return;
  ctx.save();
  ctx.translate(haystack.x + 10, haystack.y - 70);
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(i * 12, -8 - Math.abs(i) * -4, 8, 20, i * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
