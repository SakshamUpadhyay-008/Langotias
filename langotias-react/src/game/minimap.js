import { CAMPUS } from './campusLayout.js';

export function getCurrentZoneName(x, z, y) {
  if (x < CAMPUS.minX - 2) {
    if (Math.abs(z - CAMPUS.mainGateZ) < 18) return 'Outside Main Gate';
    if (Math.abs(z - CAMPUS.gate2Z) < 16) return 'Outside Gate 2';
    return 'Yamuna Expy Service Rd';
  }
  if (Math.abs(x - CAMPUS.minX) <= 5 && Math.abs(z - CAMPUS.mainGateZ) < 10) return 'Main Gate (Gate 1)';
  if (Math.abs(x - CAMPUS.minX) <= 5 && Math.abs(z - CAMPUS.gate2Z) < 10) return 'Gate 2 & ATM';
  if (x >= 30 && x <= 66 && z >= 3 && z <= 41) {
    const fl = Math.max(0, Math.round((y - 0.75) / 3.3));
    return fl === 0 ? 'Block C Ground' : `Block C Floor ${fl}`;
  }
  for (const pad of CAMPUS.pads) {
    if (Math.abs(x - pad.x) < pad.w / 2 + 6 && Math.abs(z - pad.z) < pad.d / 2 + 6) {
      return pad.zone;
    }
  }
  if (x < -25 && z < 15 && z > -95) return 'Central Green Lawn';
  if (Math.abs(x - CAMPUS.spineRoadX) < 12 && Math.abs(z - CAMPUS.roundaboutZ) < 12) return 'Central Roundabout';
  return 'Inside Campus';
}

export function getCompassHeading(yaw) {
  const dx = Math.sin(yaw);
  const dz = Math.cos(yaw);
  const deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg + 360) % 360) / 45) % 8;
  return `Facing ${dirs[idx]}`;
}

export function drawMiniMap({ miniCanvas, miniCtx, guards, buntyFriend, gameState, playerState }) {
  if (!miniCanvas || !miniCtx) return;
  const w = miniCanvas.width;
  const h = miniCanvas.height;
  const mapMinX = -195;
  const mapSpanX = 345;
  const mapMinZ = -155;
  const mapSpanZ = 310;
  const toMX = (wx) => ((wx - mapMinX) / mapSpanX) * w;
  const toMZ = (wz) => ((wz - mapMinZ) / mapSpanZ) * h;
  const toMW = (mw) => (mw / mapSpanX) * w;
  const toMH = (mh) => (mh / mapSpanZ) * h;

  miniCtx.clearRect(0, 0, w, h);

  // Campus grass vs outer roadside
  miniCtx.fillStyle = '#1b2024';
  miniCtx.fillRect(0, 0, w, h);
  miniCtx.fillStyle = '#25422c';
  miniCtx.fillRect(toMX(CAMPUS.minX), toMZ(CAMPUS.minZ), toMW(CAMPUS.width), toMH(CAMPUS.depth));

  // Yamuna Expressway & Service Road on West edge
  miniCtx.fillStyle = '#40464f';
  miniCtx.fillRect(toMX(-198), 0, toMW(24), h);
  miniCtx.fillRect(toMX(-151), 0, toMW(14), h);

  // Internal roads
  miniCtx.fillStyle = '#505660';
  miniCtx.fillRect(toMX(-136), toMZ(CAMPUS.mainGateZ - 4.5), toMW(270), toMH(9));
  miniCtx.fillRect(toMX(-136), toMZ(CAMPUS.gate2Z - 4), toMW(44), toMH(8));
  miniCtx.fillRect(toMX(CAMPUS.spineRoadX - 4.5), toMZ(-82), toMW(9), toMH(188));

  // Building footprints on Mini-Map
  for (const pad of CAMPUS.pads) {
    miniCtx.fillStyle = pad.color;
    miniCtx.strokeStyle = 'rgba(255,255,255,0.35)';
    miniCtx.lineWidth = 1;
    const rx = toMX(pad.x - pad.w / 2);
    const rz = toMZ(pad.z - pad.d / 2);
    const rw = toMW(pad.w);
    const rh = toMH(pad.d);
    miniCtx.fillRect(rx, rz, rw, rh);
    miniCtx.strokeRect(rx, rz, rw, rh);

    miniCtx.fillStyle = '#141619';
    miniCtx.font = 'bold 6.5px monospace';
    miniCtx.textAlign = 'center';
    miniCtx.textBaseline = 'middle';
    miniCtx.fillText(pad.mini || pad.id, rx + rw / 2, rz + rh / 2);
  }

  // Highlight Gate 1 & Gate 2 in warm sandstone/gold
  miniCtx.fillStyle = '#f2c144';
  miniCtx.fillRect(toMX(CAMPUS.minX - 2), toMZ(CAMPUS.mainGateZ - 9), 4, toMH(18));
  miniCtx.fillRect(toMX(CAMPUS.minX - 2), toMZ(CAMPUS.gate2Z - 9), 4, toMH(18));

  // Gate Guards
  for (const guard of guards) {
    miniCtx.fillStyle = guard.distractedTimer > 0 || guard.lookingAway ? '#6bd46b' : '#e04f33';
    miniCtx.beginPath();
    miniCtx.arc(toMX(guard.x), toMZ(guard.z), 3, 0, Math.PI * 2);
    miniCtx.fill();
  }

  // Friend Bunty (gold) + Active Objective Goal
  if (buntyFriend) {
    miniCtx.fillStyle = '#ffd84d';
    miniCtx.beginPath();
    miniCtx.arc(toMX(buntyFriend.x), toMZ(buntyFriend.z), 3, 0, Math.PI * 2);
    miniCtx.fill();
  }
  if (gameState.level === 2 || gameState.level === 3) {
    const gx = gameState.level === 2 ? 25.5 : 63.8;
    const gz = 22;
    miniCtx.strokeStyle = '#a1ff62';
    miniCtx.lineWidth = 2;
    miniCtx.beginPath();
    miniCtx.arc(toMX(gx), toMZ(gz), 5.5, 0, Math.PI * 2);
    miniCtx.stroke();
  }

  // Player position & direction arrow in crisp acid-lime
  const px = toMX(playerState.x);
  const pz = toMZ(playerState.z);
  miniCtx.save();
  miniCtx.translate(px, pz);
  const angle = Math.atan2(Math.sin(playerState.yaw), -Math.cos(playerState.yaw));
  miniCtx.rotate(angle);
  miniCtx.fillStyle = '#a1ff62';
  miniCtx.beginPath();
  miniCtx.moveTo(0, -6);
  miniCtx.lineTo(4.5, 5);
  miniCtx.lineTo(0, 2.5);
  miniCtx.lineTo(-4.5, 5);
  miniCtx.closePath();
  miniCtx.fill();
  miniCtx.restore();
}
