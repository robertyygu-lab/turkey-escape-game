// Every pixel of Turkey Trot is drawn here, in code: the turkey, the farmer,
// the farmyard, the barn, the kitchen and the woods, the ovens and knives, and
// the title, HUD and end screens. No image files, no fonts to fetch, no network.

import { ESCAPE_DISTANCE, FARMER, FIELD, HAZARD, PALETTE, PX_PER_M, TURKEY, TURKEY_X } from './tuning.js';
import { stageAt, stageProgress } from './escape.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

/** Deterministic scatter: the same index always lands in the same spot. */
function hash01(index, salt) {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale);
    canvas.height = Math.round(FIELD.height * scale);
    canvas.style.width = `${canvas.width}px`;
    canvas.style.height = `${canvas.height}px`;
  }

  function sky(stage) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, stage.sky);
    gradient.addColorStop(1, '#fff3d6');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = '#fff0b8';
    ctx.beginPath();
    ctx.arc(1080, 110, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 184, 0.45)';
    ctx.beginPath();
    ctx.arc(1080, 110, 78, 0, Math.PI * 2);
    ctx.fill();
  }

  function clouds(distance) {
    ctx.fillStyle = 'rgba(255, 250, 235, 0.9)';
    for (let i = 0; i < 6; i += 1) {
      const x = (((i * 260 + 80 - distance * 6) % 1500) + 1500) % 1500 - 110;
      const y = 60 + hash01(i, 3) * 130;
      const w = 90 + hash01(i, 7) * 70;
      ctx.beginPath();
      ctx.ellipse(x, y, w, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(x + w * 0.5, y + 8, w * 0.6, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function hills(distance, stage) {
    ctx.fillStyle = stage.hill;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const y = FIELD.groundY - 46 - Math.sin((x + distance * 22) * 0.006) * 26 - hash01(Math.floor((x + distance * 22) / 320), 5) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    // Distant barn in the farmyard, kitchen roof later, pines in the woods.
    const barnX = 900 - ((distance * PX_PER_M * 0.5) % 1600);
    if (stage.name === 'Farmyard' || stage.name === 'The Barn') {
      drawBarn(barnX, FIELD.groundY - 96);
    } else if (stage.name === 'The Kitchen') {
      drawHouse(barnX, FIELD.groundY - 110);
    } else {
      for (let i = 0; i < 5; i += 1) {
        const x = (((i * 300 + 120 - distance * PX_PER_M * 0.5) % 1500) + 1500) % 1500 - 100;
        drawPine(x, FIELD.groundY - 30, 90 + hash01(i, 11) * 50);
      }
    }
  }

  function drawBarn(x, y) {
    ctx.fillStyle = '#a63d2f';
    ctx.fillRect(x, y, 130, 96);
    ctx.fillStyle = '#7e2c22';
    ctx.beginPath();
    ctx.moveTo(x - 8, y);
    ctx.lineTo(x + 65, y - 52);
    ctx.lineTo(x + 138, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(x + 48, y + 44, 34, 52);
    ctx.strokeStyle = '#f7e8c8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 48, y + 44);
    ctx.lineTo(x + 82, y + 96);
    ctx.moveTo(x + 82, y + 44);
    ctx.lineTo(x + 48, y + 96);
    ctx.stroke();
  }

  function drawHouse(x, y) {
    ctx.fillStyle = '#e8d9b8';
    ctx.fillRect(x, y, 150, 110);
    ctx.fillStyle = '#8c4a2f';
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + 75, y - 58);
    ctx.lineTo(x + 160, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(x + 22, y + 30, 30, 36);
    ctx.fillRect(x + 96, y + 30, 30, 36);
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x + 62, y + 52, 26, 58);
  }

  function drawPine(x, baseY, height) {
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(x - 4, baseY - 18, 8, 18);
    ctx.fillStyle = '#3f7a3a';
    for (let i = 0; i < 3; i += 1) {
      const w = 52 - i * 13;
      const y = baseY - 14 - i * (height / 3.4);
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x, y - height / 3);
      ctx.lineTo(x + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function ground(distance, stage) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
    for (let i = 0; i < 40; i += 1) {
      const x = (((i * 173 + 40 - distance * PX_PER_M) % 1400) + 1400) % 1400 - 60;
      ctx.fillRect(x, FIELD.groundY + 18 + hash01(i, 2) * 70, 26 + hash01(i, 9) * 30, 5);
    }
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(0, FIELD.groundY - 4, FIELD.width, 6);
  }

  function drawTurkey(state) {
    const x = TURKEY_X;
    const baseY = FIELD.groundY - state.height;
    const ducking = state.ducking;
    const runPhase = state.time * 14;
    const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) return;
    ctx.save();
    ctx.translate(x, baseY);
    if (ducking) ctx.scale(1.25, 0.62);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs, mid-stride.
    const stride = state.grounded && !ducking ? Math.sin(runPhase) * 10 : 4;
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6 + stride, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(8 - stride, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -32, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, -30, 16, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(20, -62, 10, 26);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(26, -66, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle and eye.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(36, -68);
    ctx.lineTo(50, -64);
    ctx.lineTo(36, -60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(30, -54, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(30, -68, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.gap;
    const x = TURKEY_X - gap * PX_PER_M;
    if (x < -110) return;
    const baseY = FIELD.groundY;
    const searching = state.searching > 0;
    const runPhase = state.time * 11;
    const stride = searching ? 0 : Math.sin(runPhase) * 12;
    ctx.save();
    ctx.translate(x, baseY);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -52);
    ctx.lineTo(-4 + stride, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - stride, 0);
    ctx.stroke();
    // Body: overalls over a checked shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-14, -96, 30, 46);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, -72, 30, 22);
    // Arms reaching for the turkey, or shading eyes while searching.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (searching) {
      ctx.moveTo(10, -88);
      ctx.lineTo(22, -104);
    } else {
      ctx.moveTo(10, -90);
      ctx.lineTo(34, -78);
      ctx.moveTo(10, -82);
      ctx.lineTo(32, -64);
    }
    ctx.stroke();
    // Pitchfork in the reaching hand.
    if (!searching) {
      ctx.strokeStyle = '#8a6a42';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(34, -78);
      ctx.lineTo(52, -116);
      ctx.stroke();
      ctx.strokeStyle = '#c9ced6';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(52, -116);
      ctx.lineTo(58, -128);
      ctx.moveTo(52, -116);
      ctx.lineTo(48, -128);
      ctx.stroke();
    }
    // Head, hat and moustache.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -108, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(-12, -122, 28, 6);
    ctx.fillRect(-8, -134, 20, 12);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(4, -100, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(8, -110, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (searching) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 20px ' + "'system-ui', sans-serif";
      ctx.textAlign = 'center';
      ctx.fillText('? ? ?', x + 4, baseY - 150);
    }
  }

  function drawOven(obstacle, distance) {
    const x = TURKEY_X + (obstacle.at - distance) * PX_PER_M;
    const width = obstacle.widthM * PX_PER_M;
    const y = FIELD.groundY;
    ctx.fillStyle = PALETTE.ovenBody;
    ctx.fillRect(x - width / 2, y - 92, width, 92);
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x - width / 2, y - 104, width, 14);
    // Glowing door: the turkey must jump clean over this.
    ctx.fillStyle = PALETTE.ovenGlow;
    ctx.fillRect(x - width / 2 + 8, y - 72, width - 16, 56);
    ctx.fillStyle = '#ffcf5a';
    ctx.fillRect(x - width / 2 + 14, y - 64, width - 28, 12);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', x, y - 82);
    // Heat shimmer.
    ctx.strokeStyle = 'rgba(255, 122, 42, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const hx = x - width / 2 + 12 + i * (width - 24) / 2;
      ctx.beginPath();
      ctx.moveTo(hx, y - 108);
      ctx.quadraticCurveTo(hx + 6, y - 122, hx, y - 134);
      ctx.stroke();
    }
  }

  function drawFence(obstacle, distance) {
    const x = TURKEY_X + (obstacle.at - distance) * PX_PER_M;
    const y = FIELD.groundY;
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 22, y - 58);
    ctx.lineTo(x - 22, y);
    ctx.moveTo(x + 22, y - 58);
    ctx.lineTo(x + 22, y);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 30, y - 52);
    ctx.lineTo(x + 30, y - 52);
    ctx.moveTo(x - 30, y - 28);
    ctx.lineTo(x + 30, y - 28);
    ctx.stroke();
  }

  function drawPuddle(obstacle, distance) {
    const x = TURKEY_X + (obstacle.at - distance) * PX_PER_M;
    const width = obstacle.widthM * PX_PER_M;
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath();
    ctx.ellipse(x, FIELD.groundY + 2, width / 2, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b25a';
    ctx.font = 'bold 13px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('GRAVY', x, FIELD.groundY - 8);
  }

  function drawHaystack(obstacle, distance) {
    const x = TURKEY_X + (obstacle.at - distance) * PX_PER_M;
    const y = FIELD.groundY;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(x - 42, y);
    ctx.quadraticCurveTo(x - 38, y - 74, x, y - 82);
    ctx.quadraticCurveTo(x + 38, y - 74, x + 42, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + i * 12, y - 8);
      ctx.lineTo(x + i * 9, y - 62);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.darkText;
    ctx.font = 'bold 14px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('HIDE!', x, y - 92);
  }

  function drawKnife(knife, distance) {
    const x = TURKEY_X + (knife.at - distance) * PX_PER_M;
    const y = FIELD.groundY - knife.height;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.35);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(18, -6);
    ctx.lineTo(-14, -6);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-14, 6);
    ctx.lineTo(18, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(18, -7, 16, 14);
    ctx.restore();
  }

  function drawPickup(pickup, distance) {
    const x = TURKEY_X + (pickup.at - distance) * PX_PER_M;
    const y = FIELD.groundY - (pickup.height === 'high' ? 96 : 22);
    if (pickup.kind === 'corn') {
      ctx.fillStyle = '#7ec850';
      ctx.beginPath();
      ctx.ellipse(x - 12, y - 8, 8, 16, -0.5, 0, Math.PI * 2);
      ctx.ellipse(x + 12, y - 8, 8, 16, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a93b';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(x - 7 + i * 7, y - 14, 2, 28);
      }
    } else {
      ctx.fillStyle = '#f7e8c8';
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 10);
      ctx.lineTo(x + 18, y + 10);
      ctx.lineTo(x, y - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 8);
      ctx.lineTo(x + 14, y + 8);
      ctx.lineTo(x, y - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e5534b';
      ctx.beginPath();
      ctx.arc(x, y - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
  }

  function drawHeart(x, y, filled) {
    ctx.fillStyle = filled ? '#e5484d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 5);
    ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }

  function drawHud(state, best) {
    const stage = stageAt(state.distance);
    const toGo = Math.max(0, Math.ceil(ESCAPE_DISTANCE - state.distance));
    panel(16, 14, 560, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px ' + "'system-ui', sans-serif";
    ctx.fillText('SCORE ' + Math.floor(state.score), 32, 44);
    ctx.font = 'bold 20px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(toGo + 'm to the woods', 32, 68);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText(stage.name.toUpperCase(), 548, 44);
    ctx.font = '16px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('BEST ' + best, 548, 68);
    // Lives as hearts, top right.
    for (let i = 0; i < 3; i += 1) drawHeart(FIELD.width - 120 + i * 34, 34, i < state.lives);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText('LIVES', FIELD.width - 152, 46);
    // Farmer gap meter: how close the farmer is.
    const gapFrac = Math.min(1, Math.max(0, state.gap / FARMER.startGap));
    panel(16, FIELD.height - 52, 300, 36);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 15px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('FARMER', 28, FIELD.height - 28);
    ctx.fillStyle = '#3a2415';
    ctx.fillRect(104, FIELD.height - 40, 180, 12);
    ctx.fillStyle = state.gap < FARMER.warnGap ? PALETTE.danger : PALETTE.good;
    ctx.fillRect(104, FIELD.height - 40, 180 * gapFrac, 12);
    // Distance progress bar across the bottom.
    const progress = Math.min(1, state.distance / ESCAPE_DISTANCE);
    ctx.fillStyle = 'rgba(58, 36, 21, 0.55)';
    ctx.fillRect(340, FIELD.height - 40, FIELD.width - 380, 12);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(340, FIELD.height - 40, (FIELD.width - 380) * progress, 12);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 13px ' + "'system-ui', sans-serif";
    ctx.textAlign = 'left';
    ctx.fillText('FARM', 340, FIELD.height - 46);
    ctx.textAlign = 'right';
    ctx.fillText('WOODS', FIELD.width - 40, FIELD.height - 46);
    // Transient message banner, stroked so it reads over a pale sky.
    if (state.messageTime > 0 && state.message) {
      ctx.font = 'bold 26px ' + "'system-ui', sans-serif";
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(58, 36, 21, 0.85)';
      ctx.strokeText(state.message, FIELD.width / 2, 130);
      ctx.fillStyle = state.message.includes('right behind') ? PALETTE.danger : PALETTE.text;
      ctx.fillText(state.message, FIELD.width / 2, 130);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 430, 92, 860, 400);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 84px ' + "'system-ui', sans-serif";
    ctx.fillText('TURKEY TROT', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + "'system-ui', sans-serif";
    ctx.fillText('The Great Thanksgiving Escape', FIELD.width / 2, 236);
    ctx.font = '20px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Thanksgiving is coming and you are the main course.', FIELD.width / 2, 282);
    ctx.fillText('Outrun the farmer, jump the ovens, duck the carving knives,', FIELD.width / 2, 312);
    ctx.fillText('and hide in the haystacks until you reach the woods — 1000m to freedom!', FIELD.width / 2, 342);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + "'system-ui', sans-serif";
    ctx.fillText('SPACE / CLICK jump  •  DOWN duck  •  RIGHT sprint  •  LEFT slow down  •  P pause', FIELD.width / 2, 396);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 26px ' + "'system-ui', sans-serif";
    ctx.fillText('Press SPACE or click to run!', FIELD.width / 2, 448);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '20px ' + "'system-ui', sans-serif";
      ctx.fillText('Best score: ' + best, FIELD.width / 2, 478);
    }
  }

  function drawEnd(state, escaped, best) {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 380, 130, 760, 380);
    ctx.textAlign = 'center';
    if (escaped) {
      ctx.fillStyle = PALETTE.good;
      ctx.font = 'bold 72px ' + "'system-ui', sans-serif";
      ctx.fillText('ESCAPED!', FIELD.width / 2, 228);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + "'system-ui', sans-serif";
      ctx.fillText('You made it to the woods. No Thanksgiving dinner for you!', FIELD.width / 2, 272);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 72px ' + "'system-ui', sans-serif";
      ctx.fillText('CAUGHT!', FIELD.width / 2, 228);
      ctx.fillStyle = PALETTE.text;
      ctx.font = '22px ' + "'system-ui', sans-serif";
      ctx.fillText(state.reason === 'caught' && state.lives <= 0 ? 'The carving knife got you first. The farmer serves dinner.' : 'The farmer caught you. The oven was already warm.', FIELD.width / 2, 272);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 28px ' + "'system-ui', sans-serif";
    ctx.fillText('Score ' + Math.floor(state.score) + '   •   Best ' + Math.max(best, Math.floor(state.score)), FIELD.width / 2, 326);
    ctx.font = '20px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(
      Math.floor(state.distance) + 'm run  •  ' + state.corn + ' corn  •  ' + state.hides + ' hides  •  ' + state.nearMisses + ' near misses',
      FIELD.width / 2,
      362,
    );
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.font = 'bold 26px ' + "'system-ui', sans-serif";
    ctx.fillText('Press SPACE or click to run again!', FIELD.width / 2, 428);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '18px ' + "'system-ui', sans-serif";
    ctx.fillText('Tip: sprint on the open stretches, duck the high knives, hide in every haystack.', FIELD.width / 2, 466);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(40, 20, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 220, FIELD.height / 2 - 80, 440, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 48px ' + "'system-ui', sans-serif";
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 8);
    ctx.font = '20px ' + "'system-ui', sans-serif";
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or SPACE to keep running', FIELD.width / 2, FIELD.height / 2 + 32);
  }

  function draw(state, screen, best) {
    resize();
    const scale = canvas.width / FIELD.width;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const stage = stageAt(state.distance);
    // Screen shake after a hit.
    if (state.shake > 0) {
      const magnitude = state.shake * 18;
      ctx.translate(Math.sin(state.time * 61) * magnitude, Math.cos(state.time * 53) * magnitude * 0.5);
    }
    sky(stage);
    clouds(state.distance);
    hills(state.distance, stage);
    ground(state.distance, stage);
    for (const obstacle of state.obstacles) {
      if (obstacle.kind === 'oven') drawOven(obstacle, state.distance);
      else if (obstacle.kind === 'fence') drawFence(obstacle, state.distance);
      else if (obstacle.kind === 'puddle') drawPuddle(obstacle, state.distance);
      else if (obstacle.kind === 'haystack') drawHaystack(obstacle, state.distance);
    }
    for (const pickup of state.pickups) {
      if (!pickup.taken) drawPickup(pickup, state.distance);
    }
    for (const knife of state.knives) {
      if (!knife.used) drawKnife(knife, state.distance);
    }
    drawFarmer(state);
    drawTurkey(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_CAUGHT) drawEnd(state, false, best);
    if (screen === SCREEN_ESCAPED) drawEnd(state, true, best);
    // Red vignette while the farmer is about to grab the turkey.
    if ((screen === SCREEN_PLAY) && state.gap < FARMER.warnGap) {
      ctx.fillStyle = 'rgba(229, 72, 77, ' + (0.12 + 0.1 * Math.sin(state.time * 8)) + ')';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  return { draw, resize };
}
