import * as THREE from 'three';
import {
  makeBox,
  makeCanvasTexture,
  createSignBannerMesh,
  addBuildingSign
} from './texturesAndMaterials.js';

// =============================================================================
// 5. GROUND, ROADS, YAMUNA EXPRESSWAY & RESERVED BUILDING PADS
// =============================================================================
export function buildGroundAndRoads({ scene, campus, materials, physics }) {
  const groundGroup = new THREE.Group();
  const { matAsphalt, matHedge, matConcrete, matCurb, grassTex } = materials;

  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 1100),
    new THREE.MeshStandardMaterial({ color: 0x6f7f54, roughness: 0.95 })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  groundGroup.add(outerGround);

  const campusTurf = new THREE.Mesh(
    new THREE.PlaneGeometry(campus.width, campus.depth),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      bumpMap: grassTex,
      bumpScale: 0.04,
      roughness: 0.94,
      metalness: 0.0
    })
  );
  campusTurf.rotation.x = -Math.PI / 2;
  campusTurf.position.set((campus.minX + campus.maxX) / 2, 0.0, (campus.minZ + campus.maxZ) / 2);
  campusTurf.receiveShadow = true;
  groundGroup.add(campusTurf);

  // Main 6-lane Yamuna Expressway running North-South along the West side
  const expressway = new THREE.Mesh(new THREE.PlaneGeometry(24, 900), matAsphalt);
  expressway.rotation.x = -Math.PI / 2;
  expressway.position.set(-186, 0.01, 0);
  expressway.receiveShadow = true;
  groundGroup.add(expressway);

  const laneStripeMat = new THREE.MeshBasicMaterial({ color: 0xeaeaea });
  for (let z = -340; z <= 340; z += 16) {
    const stripeL = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 7), laneStripeMat);
    stripeL.rotation.x = -Math.PI / 2;
    stripeL.position.set(-190, 0.025, z);
    groundGroup.add(stripeL);

    const stripeR = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 7), laneStripeMat);
    stripeR.rotation.x = -Math.PI / 2;
    stripeR.position.set(-182, 0.025, z);
    groundGroup.add(stripeR);
  }

  // Median strip + 4 satellite landscape rings
  groundGroup.add(makeBox(16, 0.22, 900, matHedge, -166, 0.08, 0, true, false));
  for (const ringZ of [-90, -25, 45, 110]) {
    const ringOuter = new THREE.Mesh(new THREE.RingGeometry(4.2, 6.2, 24), matConcrete);
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.set(-166, 0.21, ringZ);
    groundGroup.add(ringOuter);
  }

  // Frontage Service Road directly outside campus gates
  const serviceRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 900), matAsphalt);
  serviceRoad.rotation.x = -Math.PI / 2;
  serviceRoad.position.set(-144, 0.015, 0);
  serviceRoad.receiveShadow = true;
  groundGroup.add(serviceRoad);

  // Distant parody circuit silhouette across Expressway
  const trackCurve = new THREE.Mesh(
    new THREE.RingGeometry(46, 56, 36, 1, -Math.PI * 0.45, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ color: 0x3b3f46, roughness: 0.9 })
  );
  trackCurve.rotation.x = -Math.PI / 2;
  trackCurve.position.set(-250, 0.02, 70);
  groundGroup.add(trackCurve);
  groundGroup.add(makeBox(14, 10, 56, matConcrete, -245, 5, 70, true, true));

  function addRoad(cx, cz, w, d, withCurbs = true) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(w, d), matAsphalt);
    road.rotation.x = -Math.PI / 2;
    road.position.set(cx, 0.02, cz);
    road.receiveShadow = true;
    groundGroup.add(road);

    if (withCurbs) {
      if (w >= d) {
        groundGroup.add(makeBox(w, 0.14, 0.45, matCurb, cx, 0.07, cz - d / 2 - 0.22, true, false));
        groundGroup.add(makeBox(w, 0.14, 0.45, matCurb, cx, 0.07, cz + d / 2 + 0.22, true, false));
      } else {
        groundGroup.add(makeBox(0.45, 0.14, d, matCurb, cx - w / 2 - 0.22, 0.07, cz, true, false));
        groundGroup.add(makeBox(0.45, 0.14, d, matCurb, cx + w / 2 + 0.22, 0.07, cz, true, false));
      }
    }
  }

  addRoad(-2, campus.mainGateZ, 268, 9, true);
  addRoad(-112, campus.gate2Z, 44, 8, true);
  addRoad(-74, 68, 9, 72, false);
  addRoad(campus.spineRoadX, 11, 9, 188, true);

  // Central Roundabout near Block C & Lawn
  const roundaboutApron = new THREE.Mesh(new THREE.CircleGeometry(10.5, 28), matAsphalt);
  roundaboutApron.rotation.x = -Math.PI / 2;
  roundaboutApron.position.set(campus.spineRoadX, 0.025, campus.roundaboutZ);
  roundaboutApron.receiveShadow = true;
  groundGroup.add(roundaboutApron);

  const roundaboutIsland = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.45, 24), matConcrete);
  roundaboutIsland.position.set(campus.spineRoadX, 0.22, campus.roundaboutZ);
  roundaboutIsland.receiveShadow = true;
  roundaboutIsland.castShadow = true;
  groundGroup.add(roundaboutIsland);
  physics.addCollider(campus.spineRoadX, campus.roundaboutZ, 8.6, 8.6, 'Roundabout Island');

  const roundaboutLawn = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.52, 24), matHedge);
  roundaboutLawn.position.set(campus.spineRoadX, 0.25, campus.roundaboutZ);
  groundGroup.add(roundaboutLawn);

  addRoad(15, -82, 118, 7, true);
  addRoad(campus.eastRoadX, 22, 7, 155, false);
  addRoad(-135, campus.mainGateZ, 12, 14, false);
  addRoad(-135, campus.gate2Z, 12, 13, false);

  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(18, 22), matConcrete);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(-73, 0.026, 70);
  plaza.receiveShadow = true;
  groundGroup.add(plaza);

  for (const pad of campus.pads) {
    const apronColor = pad.id === 'SPORTS' || pad.id === 'AGRI' ? 0x3e6f48 : 0xc3bdb1;
    const padMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(pad.w + 4, pad.d + 4),
      new THREE.MeshStandardMaterial({ color: apronColor, roughness: 0.95 })
    );
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(pad.x, 0.028, pad.z);
    padMesh.receiveShadow = true;
    groundGroup.add(padMesh);
  }

  for (let i = 0; i < 6; i++) {
    const slotZ = 18 - i * 4.5;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.2), laneStripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(-139, 0.025, slotZ);
    groundGroup.add(line);
  }

  scene.add(groundGroup);
}

// =============================================================================
// 6. PERIMETER WALLS, GATES, GUARD CABIN & ATM KIOSK
// =============================================================================
export function buildSandstoneGate({ scene, campus, materials, physics }, zCenter, gateLabel, gateLeaveOpen = true) {
  const gateGroup = new THREE.Group();
  const gateX = campus.minX;
  const { matSandstone, matHedge, matCreamWall, matDarkMetal, speedBumpTex } = materials;

  const pierW = 4.2;
  const pierD = 4.2;
  const pierH = 5.4;
  gateGroup.add(makeBox(pierD, pierH, pierW, matSandstone, gateX, pierH / 2, zCenter - 9.2));
  gateGroup.add(makeBox(pierD, pierH, pierW, matSandstone, gateX, pierH / 2, zCenter + 9.2));
  physics.addCollider(gateX, zCenter - 9.2, pierD, pierW, `${gateLabel} North Pier`);
  physics.addCollider(gateX, zCenter + 9.2, pierD, pierW, `${gateLabel} South Pier`);
  physics.addCoverBox(gateX, zCenter - 9.2, pierD, pierW);
  physics.addCoverBox(gateX, zCenter + 9.2, pierD, pierW);

  for (const dz of [-3.6, 3.6]) {
    gateGroup.add(makeBox(1.2, 5.4, 1.2, matSandstone, gateX, 2.7, zCenter + dz));
    gateGroup.add(makeBox(2.0, 0.55, 2.0, matSandstone, gateX, 0.275, zCenter + dz));
    gateGroup.add(makeBox(1.75, 0.35, 1.75, matHedge, gateX, 0.65, zCenter + dz));
    physics.addCollider(gateX, zCenter + dz, 1.2, 1.2, `${gateLabel} Pillar Shaft`);
    physics.addCollider(gateX, zCenter + dz, 2.0, 2.0, `${gateLabel} Planter Base`, 0, 0.72);
    physics.addCoverBox(gateX, zCenter + dz, 1.4, 1.4);
  }

  gateGroup.add(makeBox(4.8, 1.5, 23.2, matSandstone, gateX, 6.05, zCenter));
  gateGroup.add(makeBox(5.1, 0.24, 23.6, matCreamWall, gateX, 6.85, zCenter));

  const frontSign = createSignBannerMesh('LANGOTIAS UNIVERSITY', 16.8, 1.35, null, '#eef1f5');
  frontSign.rotation.y = -Math.PI / 2;
  frontSign.position.set(gateX - 2.43, 6.05, zCenter);
  gateGroup.add(frontSign);

  const backSign = createSignBannerMesh('LANGOTIAS UNIVERSITY', 16.8, 1.35, null, '#eef1f5');
  backSign.rotation.y = Math.PI / 2;
  backSign.position.set(gateX + 2.43, 6.05, zCenter);
  gateGroup.add(backSign);

  const plaqueTex = makeCanvasTexture(256, 96, (ctx, w, h) => {
    ctx.fillStyle = '#c23426';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gateLabel, w / 2, h / 2);
  });
  const plaque = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.55, 1.4),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.4 })
  );
  plaque.position.set(gateX - 2.15, 2.7, zCenter - 9.2);
  gateGroup.add(plaque);

  function buildMetalGateLeaf(zStart, zEnd, swungOpen) {
    const leafGroup = new THREE.Group();
    const span = Math.abs(zEnd - zStart);
    const midZ = (zStart + zEnd) / 2;
    leafGroup.add(makeBox(0.12, 0.1, span, matDarkMetal, 0, 2.0, 0));
    leafGroup.add(makeBox(0.12, 0.1, span, matDarkMetal, 0, 0.35, 0));
    const barCount = Math.max(4, Math.floor(span / 0.45));
    for (let i = 0; i <= barCount; i++) {
      const zBar = -span / 2 + (i / barCount) * span;
      leafGroup.add(makeBox(0.08, 2.1, 0.08, matDarkMetal, 0, 1.15, zBar));
    }
    if (swungOpen) {
      leafGroup.position.set(gateX + 1.8, 0, zStart > zCenter ? zEnd - 0.5 : zStart + 0.5);
      leafGroup.rotation.y = Math.PI / 2;
    } else {
      leafGroup.position.set(gateX, 0, midZ);
    }
    return leafGroup;
  }

  gateGroup.add(buildMetalGateLeaf(zCenter - 3.0, zCenter + 3.0, gateLeaveOpen));
  gateGroup.add(buildMetalGateLeaf(zCenter + 4.2, zCenter + 7.1, true));
  gateGroup.add(buildMetalGateLeaf(zCenter - 7.1, zCenter - 4.2, true));

  const bump = makeBox(
    1.1,
    0.1,
    13.5,
    new THREE.MeshStandardMaterial({ map: speedBumpTex, roughness: 0.7 }),
    gateX - 8.5,
    0.05,
    zCenter,
    true,
    false
  );
  gateGroup.add(bump);

  scene.add(gateGroup);
}

export function buildGuardCabinAndBarriers({ scene, campus, materials, physics }) {
  const group = new THREE.Group();
  const { matSandstone, matCreamWall, matDarkMetal, matGlass, matConcrete, matRedSign } = materials;
  const cabinX = campus.minX + 3.2;
  const cabinZ = campus.mainGateZ + 12.2;

  group.add(makeBox(5.2, 3.2, 4.4, matSandstone, cabinX, 1.6, cabinZ));
  group.add(makeBox(5.7, 0.25, 4.9, matCreamWall, cabinX, 3.3, cabinZ));
  physics.addCollider(cabinX, cabinZ, 5.4, 4.6, 'Guard Cabin');
  physics.addCoverBox(cabinX, cabinZ, 5.4, 4.6);

  group.add(makeBox(1.5, 2.2, 0.14, matDarkMetal, cabinX - 0.4, 1.2, cabinZ - 2.22, false, false));
  group.add(makeBox(1.25, 2.0, 0.16, matGlass, cabinX - 0.4, 1.2, cabinZ - 2.23, false, false));
  group.add(makeBox(0.16, 1.7, 0.7, matGlass, cabinX - 2.62, 1.65, cabinZ - 0.7, false, false));
  group.add(makeBox(0.16, 1.7, 0.7, matGlass, cabinX - 2.62, 1.65, cabinZ + 0.7, false, false));

  for (let s = 0; s < 3; s++) {
    group.add(makeBox(2.2, 0.14, 0.45, matConcrete, cabinX - 0.4, 0.07 + s * 0.14, cabinZ - 2.8 + s * 0.28, true, false));
  }

  const postX = campus.minX + 1.8;
  const postZ = campus.mainGateZ + 3.4;
  group.add(makeBox(0.38, 1.1, 0.38, matRedSign, postX, 0.55, postZ));
  const gate1BoomPivot = new THREE.Group();
  gate1BoomPivot.position.set(postX, 0.95, postZ);
  const armTex = makeCanvasTexture(
    256,
    32,
    (ctx, w, h) => {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#d93829' : '#f4f4f4';
        ctx.fillRect(x, 0, 32, h);
      }
    },
    2,
    1
  );
  const arm = makeBox(0.1, 0.12, 6.2, new THREE.MeshStandardMaterial({ map: armTex, roughness: 0.4 }), 0, 0, -3.1);
  gate1BoomPivot.add(arm);
  gate1BoomPivot.rotation.x = 0.0;
  group.add(gate1BoomPivot);

  const gate1BoomCollider = physics.addCollider(
    postX,
    campus.mainGateZ + 0.1,
    0.7,
    6.2,
    'Boom Barrier',
    0,
    1.05
  );
  gate1BoomCollider.minZ = campus.mainGateZ - 3.0;
  gate1BoomCollider.maxZ = campus.mainGateZ + 3.2;

  for (const bz of [campus.mainGateZ - 6.0, campus.mainGateZ + 5.8]) {
    group.add(makeBox(0.65, 1.15, 2.2, matRedSign, campus.minX - 4.2, 0.575, bz));
    physics.addCollider(campus.minX - 4.2, bz, 0.75, 2.2, 'Road Barrier');
    physics.addCoverBox(campus.minX - 4.2, bz, 0.85, 2.4);
  }

  group.add(makeBox(0.65, 1.15, 2.2, matRedSign, campus.minX - 4.2, 0.575, campus.gate2Z - 5.8));
  physics.addCollider(campus.minX - 4.2, campus.gate2Z - 5.8, 0.75, 2.2, 'Gate 2 Barrier');
  physics.addCoverBox(campus.minX - 4.2, campus.gate2Z - 5.8, 0.85, 2.4);

  scene.add(group);
  return { gate1BoomPivot, gate1BoomCollider };
}

export function buildATMKiosk({ scene, campus, materials, physics }) {
  const group = new THREE.Group();
  const { matSandstone, matCreamWall, matGlass } = materials;
  const atmX = campus.minX + 2.8;
  const atmZ = campus.gate2Z + 12.6;

  group.add(makeBox(4.0, 3.1, 3.6, matSandstone, atmX, 1.55, atmZ));
  group.add(makeBox(4.3, 0.25, 3.9, matCreamWall, atmX, 3.2, atmZ));
  physics.addCollider(atmX, atmZ, 4.2, 3.8, 'Lango Bank ATM');
  physics.addCoverBox(atmX, atmZ, 4.2, 3.8);

  const atmSign = createSignBannerMesh('LANGO BANK ATM', 3.4, 0.75, '#7a1c24', '#ffd84d', true);
  atmSign.rotation.y = -Math.PI / 2;
  atmSign.position.set(atmX - 2.04, 2.55, atmZ);
  group.add(atmSign);

  group.add(makeBox(0.14, 2.0, 1.5, matGlass, atmX - 2.02, 1.05, atmZ, false, false));
  const screenMat = new THREE.MeshBasicMaterial({ color: 0x5ec6ff });
  group.add(makeBox(0.18, 0.45, 0.55, screenMat, atmX - 1.98, 1.3, atmZ + 0.45, false, false));

  scene.add(group);
}

export function buildPerimeterWalls({ scene, campus, materials, physics }) {
  const wallGroup = new THREE.Group();
  const xW = campus.minX;
  const { matCreamWall, matDarkMetal } = materials;

  function addWestWallSegment(z1, z2) {
    const len = Math.abs(z2 - z1);
    if (len < 0.5) return;
    const cz = (z1 + z2) / 2;
    wallGroup.add(makeBox(0.45, 1.35, len, matCreamWall, xW, 0.675, cz));
    wallGroup.add(makeBox(0.18, 0.1, len, matDarkMetal, xW, 2.35, cz));
    const postCount = Math.floor(len / 2.4);
    for (let i = 0; i <= postCount; i++) {
      const pz = z1 + (i / Math.max(1, postCount)) * len;
      wallGroup.add(makeBox(0.12, 1.0, 0.12, matDarkMetal, xW, 1.85, pz, false, true));
    }
    physics.addCollider(xW, cz, 1.0, len, 'West Perimeter Wall');
  }

  addWestWallSegment(campus.minZ, campus.gate2Z - 11.3);
  addWestWallSegment(campus.gate2Z + 11.3, campus.mainGateZ - 11.3);
  addWestWallSegment(campus.mainGateZ + 11.3, campus.maxZ);

  const wallH = 2.0;
  wallGroup.add(makeBox(campus.width, wallH, 0.45, matCreamWall, 3, wallH / 2, campus.minZ));
  physics.addCollider(3, campus.minZ, campus.width, 1.0, 'North Boundary Wall');
  wallGroup.add(makeBox(campus.width, wallH, 0.45, matCreamWall, 3, wallH / 2, campus.maxZ));
  physics.addCollider(3, campus.maxZ, campus.width, 1.0, 'South Boundary Wall');
  wallGroup.add(makeBox(0.45, wallH, campus.depth, matCreamWall, campus.maxX, wallH / 2, -2.5));
  physics.addCollider(campus.maxX, -2.5, 1.0, campus.depth, 'East Boundary Wall');

  scene.add(wallGroup);
}

// =============================================================================
// 6B. ALL CAMPUS BUILDINGS (INCLUDING WALKABLE G+5 BLOCK C)
// =============================================================================
function addCourtyardBlock(group, physics, materials, cx, cz, outerW, outerD, wingThick, height, wallMat, roofMat, opts = {}) {
  const sideD = outerD - wingThick * 2;
  const nZ = cz - outerD / 2 + wingThick / 2;
  const sZ = cz + outerD / 2 - wingThick / 2;
  const wX = cx - outerW / 2 + wingThick / 2;
  const eX = cx + outerW / 2 - wingThick / 2;

  group.add(makeBox(outerW, height, wingThick, wallMat, cx, height / 2, nZ));
  group.add(makeBox(outerW, height, wingThick, wallMat, cx, height / 2, sZ));
  group.add(makeBox(wingThick, height, sideD, wallMat, wX, height / 2, cz));
  group.add(makeBox(wingThick, height, sideD, wallMat, eX, height / 2, cz));

  group.add(makeBox(outerW + 0.6, 0.45, wingThick + 0.4, roofMat, cx, height + 0.2, nZ));
  group.add(makeBox(outerW + 0.6, 0.45, wingThick + 0.4, roofMat, cx, height + 0.2, sZ));
  group.add(makeBox(wingThick + 0.4, 0.45, sideD + 0.4, roofMat, wX, height + 0.2, cz));
  group.add(makeBox(wingThick + 0.4, 0.45, sideD + 0.4, roofMat, eX, height + 0.2, cz));

  physics.addCollider(cx, nZ, outerW, wingThick, `${opts.name || 'Block'} N Wing`);
  physics.addCollider(cx, sZ, outerW, wingThick, `${opts.name || 'Block'} S Wing`);
  physics.addCollider(wX, cz, wingThick, sideD, `${opts.name || 'Block'} W Wing`);
  physics.addCollider(eX, cz, wingThick, sideD, `${opts.name || 'Block'} E Wing`);

  physics.addCameraSolid(cx, nZ, outerW, wingThick, 0, height);
  physics.addCameraSolid(cx, sZ, outerW, wingThick, 0, height);
  physics.addCameraSolid(wX, cz, wingThick, sideD, 0, height);
  physics.addCameraSolid(eX, cz, wingThick, sideD, 0, height);

  if (opts.windowBands) {
    const bandMat = opts.windowMat || materials.matWindowBand;
    group.add(makeBox(outerW - 4, height * 0.68, 0.16, bandMat, cx, height * 0.52, cz + outerD / 2 + 0.08));
    group.add(makeBox(outerW - 4, height * 0.68, 0.16, bandMat, cx, height * 0.52, cz - outerD / 2 - 0.08));
    group.add(makeBox(0.16, height * 0.68, outerD - 4, bandMat, cx - outerW / 2 - 0.08, height * 0.52, cz));
    group.add(makeBox(0.16, height * 0.68, outerD - 4, bandMat, cx + outerW / 2 + 0.08, height * 0.52, cz));
  }

  if (opts.solar) {
    for (const sx of [cx - outerW * 0.25, cx + outerW * 0.25]) {
      const panel = makeBox(8, 0.25, 4.5, materials.matSolar, sx, height + 0.65, nZ);
      panel.rotation.x = 0.22;
      group.add(panel);
      const panelS = makeBox(8, 0.25, 4.5, materials.matSolar, sx, height + 0.65, sZ);
      panelS.rotation.x = 0.22;
      group.add(panelS);
    }
  }
}

export function buildCampusBuildings({ scene, materials, physics }) {
  const {
    matCreamWall,
    matSandstone,
    matGlass,
    matTerracotta,
    matGRC,
    matWindowBand,
    matRoofLight,
    matRoofDark,
    matConcrete,
    matFloorTile,
    matCWing,
    matDarkMetal,
    matSolar,
    matHostelGrid,
    matRedSign
  } = materials;

  // 1) New Block / AI&DS
  {
    const g = new THREE.Group();
    const x = -98;
    const z = 58;
    const w = 26;
    const d = 42;
    const h = 19.2;

    g.add(makeBox(w, h, d, matCreamWall, x, h / 2, z));
    g.add(makeBox(w + 4, 15.5, 11, matSandstone, x, 7.75, z - d / 2 + 5.5));
    g.add(makeBox(w + 4, 15.5, 11, matSandstone, x, 7.75, z + d / 2 - 5.5));
    physics.addCollider(x, z, w + 4, d, 'New Block (AI&DS)');
    physics.addCameraSolid(x, z, w + 4, d, 0, h);

    g.add(makeBox(6.5, 1.8, d - 6, matGlass, x, h + 0.8, z));
    g.add(makeBox(w + 0.3, 3.6, d - 12, matTerracotta, x, h - 2.0, z));
    for (let fz = z - 12; fz <= z + 12; fz += 3.0) {
      g.add(makeBox(0.7, 3.8, 0.65, matCreamWall, x - w / 2 - 0.3, h - 1.9, fz));
      g.add(makeBox(0.7, 3.8, 0.65, matCreamWall, x + w / 2 + 0.3, h - 1.9, fz));
    }

    g.add(makeBox(0.35, 10.2, 22, matGRC, x - w / 2 - 0.25, 9.8, z));
    g.add(makeBox(0.25, 10.5, 24, matWindowBand, x + w / 2 + 0.15, 9.2, z));

    g.add(makeBox(5.0, 0.5, 10, matCreamWall, x - w / 2 - 2.5, 4.6, z));
    g.add(makeBox(0.6, 4.6, 0.6, matSandstone, x - w / 2 - 4.5, 2.3, z - 4.2));
    g.add(makeBox(0.6, 4.6, 0.6, matSandstone, x - w / 2 - 4.5, 2.3, z + 4.2));
    g.add(makeBox(0.2, 3.8, 6.5, matGlass, x - w / 2 - 0.15, 2.0, z));

    addBuildingSign(g, 'ARTIFICIAL INTEL & DATA BLOCK', 16, 1.35, x - w / 2 - 0.2, h + 1.0, z, -Math.PI / 2, '#c23426', '#ffffff');
    addBuildingSign(g, 'NEW BLOCK', 7.5, 1.0, x - w / 2 - 2.1, 14.5, z - d / 2 + 5.5, -Math.PI / 2, '#c23426', '#ffffff');
    addBuildingSign(g, 'LANGOTIAS UNIV', 8.0, 1.0, x, 17.5, z - d / 2 - 0.15, Math.PI, '#c23426', '#ffffff');
    scene.add(g);
  }

  // 2) Block A
  {
    const g = new THREE.Group();
    const x = -48;
    const z = 72;
    const w = 32;
    const d = 34;
    const h = 18.0;

    addCourtyardBlock(g, physics, materials, x, z, w, d, 7.5, h, matSandstone, matRoofLight, {
      name: 'Block A',
      windowBands: true,
      solar: true
    });
    for (let fx = x - 12; fx <= x + 12; fx += 4.8) {
      g.add(makeBox(0.75, h + 0.8, 0.75, matSandstone, fx, h / 2 + 0.3, z + d / 2 + 0.35));
      g.add(makeBox(0.75, h + 0.8, 0.75, matSandstone, fx, h / 2 + 0.3, z - d / 2 - 0.35));
    }
    g.add(makeBox(9.5, 0.6, 4.5, matCreamWall, x, 4.6, z + d / 2 + 2.2));
    g.add(makeBox(0.7, 4.6, 0.7, matSandstone, x - 4.0, 2.3, z + d / 2 + 4.0));
    g.add(makeBox(0.7, 4.6, 0.7, matSandstone, x + 4.0, 2.3, z + d / 2 + 4.0));
    g.add(makeBox(5.2, 3.6, 0.2, matGlass, x, 1.9, z + d / 2 + 0.12));
    addBuildingSign(g, 'BLOCK A  (ADMIN & LAW)', 11.5, 1.2, x, h + 0.9, z + d / 2 + 0.3, 0);
    scene.add(g);
  }

  // 3) Block B & Library Wing
  {
    const g = new THREE.Group();
    const x = -9;
    const z = 72;

    g.add(makeBox(30, 15.6, 13, matSandstone, x, 7.8, z - 10));
    g.add(makeBox(30.6, 0.45, 13.6, matRoofDark, x, 15.8, z - 10));
    g.add(makeBox(12, 13.5, 0.25, matGlass, x, 7.0, z - 16.6));
    physics.addCollider(x, z - 10, 30, 13, 'Block B Hospitality Wing');
    physics.addCameraSolid(x, z - 10, 30, 13, 0, 15.8);

    g.add(makeBox(32, 18.0, 14, matSandstone, x, 9.0, z + 9));
    g.add(makeBox(32.6, 0.45, 14.6, matRoofLight, x, 18.2, z + 9));
    g.add(makeBox(26, 12.2, 0.2, matWindowBand, x, 9.4, z + 16.1));
    physics.addCollider(x, z + 9, 32, 14, 'Block B Main Wing');
    physics.addCameraSolid(x, z + 9, 32, 14, 0, 18.0);

    g.add(makeBox(9.0, 0.55, 5.2, matCreamWall, x, 4.8, z + 18.5));
    g.add(makeBox(0.7, 4.8, 0.7, matSandstone, x - 3.8, 2.4, z + 20.6));
    g.add(makeBox(0.7, 4.8, 0.7, matSandstone, x + 3.8, 2.4, z + 20.6));
    g.add(makeBox(0.25, 4.4, 4.2, matGRC, x - 3.8, 2.2, z + 18.2));
    g.add(makeBox(0.25, 4.4, 4.2, matGRC, x + 3.8, 2.2, z + 18.2));

    addBuildingSign(g, 'BLOCK B  (BIO & MEDIA)', 10.5, 1.1, x, 19.0, z + 16.2, 0);
    addBuildingSign(g, 'LIBRARY (GUKC) & HOSPITALITY', 13.5, 1.1, x, 16.5, z - 16.7, Math.PI, '#1d4c6b', '#ffffff');
    scene.add(g);
  }

  // 4) Walkable G+5 Block C (CSE)
  {
    const g = new THREE.Group();
    const cx = 48;
    const cz = 22;
    const outerW = 36;
    const outerD = 38;
    const corrW = 7.4;
    const lobbyY = 0.75;
    const floorH = 3.3;
    const levels = 6;

    const minX = cx - outerW / 2;
    const maxX = cx + outerW / 2;
    const minZ = cz - outerD / 2;
    const maxZ = cz + outerD / 2;
    const innerMinX = minX + corrW;
    const innerMaxX = maxX - corrW;
    const innerMinZ = minZ + corrW;
    const innerMaxZ = maxZ - corrW;

    g.add(makeBox(outerW, lobbyY, outerD, matConcrete, cx, lobbyY / 2, cz));
    physics.addFlatFloor(minX, maxX, minZ, maxZ, lobbyY);

    for (let s = 0; s < 5; s++) {
      const stepH = (s + 1) * (lobbyY / 5);
      g.add(makeBox(0.8, stepH, 10, matConcrete, minX - 3.6 + s * 0.8, stepH / 2, cz));
    }
    physics.addRampSurface(minX - 4.0, minX + 0.1, cz - 5.2, cz + 5.2, 'x', 0, lobbyY);

    g.add(makeBox(2.4, levels * floorH + 1.0, 1.4, matSandstone, minX - 1.2, (levels * floorH + 1.0) / 2, cz - 5.5));
    g.add(makeBox(2.4, levels * floorH + 1.0, 1.4, matSandstone, minX - 1.2, (levels * floorH + 1.0) / 2, cz + 5.5));
    g.add(makeBox(2.8, 1.4, 12.6, matSandstone, minX - 1.2, levels * floorH + 1.0, cz));
    physics.addCollider(minX - 1.2, cz - 5.5, 2.4, 1.4, 'Block C Portico Pillar N');
    physics.addCollider(minX - 1.2, cz + 5.5, 2.4, 1.4, 'Block C Portico Pillar S');

    const totalH = lobbyY + levels * floorH;
    for (let pz = minZ + 2; pz <= maxZ - 2; pz += 6.5) {
      if (Math.abs(pz - cz) > 6) {
        g.add(makeBox(0.9, totalH, 1.1, matSandstone, minX - 0.35, totalH / 2, pz));
      }
      g.add(makeBox(0.9, totalH, 1.1, matSandstone, maxX + 0.35, totalH / 2, pz));
    }
    g.add(makeBox(0.3, totalH - 2, 4.2, matGRC, minX - 0.25, totalH / 2, minZ + 5.5));
    g.add(makeBox(0.3, totalH - 2, 4.2, matGRC, minX - 0.25, totalH / 2, maxZ - 5.5));
    g.add(makeBox(0.25, totalH - 2, 9.6, matGlass, minX + 0.05, totalH / 2 + 1.8, cz));

    const annexW = 10;
    const annexD = 18;
    const annexH = 11.4;
    const annexX = maxX + annexW / 2 - 0.5;
    const annexZ = cz + 5;
    g.add(makeBox(annexW, annexH, annexD, matSandstone, annexX, annexH / 2, annexZ));
    g.add(makeBox(annexW + 0.8, 0.45, annexD + 0.8, matRoofLight, annexX, annexH + 0.2, annexZ));
    g.add(makeBox(0.22, annexH - 1.6, annexD - 2, matCWing, annexX + annexW / 2 + 0.1, annexH / 2, annexZ));
    g.add(makeBox(annexW - 1.5, annexH - 1.6, 0.22, matCWing, annexX, annexH / 2, annexZ + annexD / 2 + 0.1));
    physics.addCollider(annexX, annexZ, annexW, annexD, 'Block C 3-Storey Annex');
    physics.addCameraSolid(annexX, annexZ, annexW, annexD, 0, annexH);

    for (let f = 0; f < levels; f++) {
      const yFloor = lobbyY + f * floorH;
      const yCeil = yFloor + floorH;

      if (f > 0) {
        const slabT = 0.28;
        g.add(makeBox(outerW, slabT, corrW, matFloorTile, cx, yFloor - slabT / 2, minZ + corrW / 2));
        physics.addFlatFloor(minX, maxX, minZ, minZ + corrW, yFloor);

        g.add(makeBox(12, slabT, corrW, matFloorTile, minX + 6, yFloor - slabT / 2, maxZ - corrW / 2));
        physics.addFlatFloor(minX, minX + 12, innerMaxZ, maxZ, yFloor);
        g.add(makeBox(10, slabT, corrW, matFloorTile, maxX - 5, yFloor - slabT / 2, maxZ - corrW / 2));
        physics.addFlatFloor(maxX - 10, maxX, innerMaxZ, maxZ, yFloor);
        g.add(makeBox(14, slabT, 1.9, matFloorTile, 49, yFloor - slabT / 2, maxZ - 0.95));
        physics.addFlatFloor(42, 56, 39.05, maxZ, yFloor);

        const midD = innerMaxZ - innerMinZ;
        g.add(makeBox(corrW, slabT, midD, matFloorTile, minX + corrW / 2, yFloor - slabT / 2, cz));
        physics.addFlatFloor(minX, innerMinX, innerMinZ, innerMaxZ, yFloor);
        g.add(makeBox(corrW, slabT, midD, matFloorTile, maxX - corrW / 2, yFloor - slabT / 2, cz));
        physics.addFlatFloor(innerMaxX, maxX, innerMinZ, innerMaxZ, yFloor);
      }

      const wallH = floorH - 0.25;
      const wallY = yFloor + wallH / 2;
      const wallThick = 0.45;

      g.add(makeBox(outerW, wallH, wallThick, matSandstone, cx, wallY, minZ + 0.2));
      physics.addCollider(cx, minZ + 0.2, outerW, 0.8, `Block C F${f} N Wall`, yFloor, yCeil);
      g.add(makeBox(outerW, wallH, wallThick, matSandstone, cx, wallY, maxZ - 0.2));
      physics.addCollider(cx, maxZ - 0.2, outerW, 0.8, `Block C F${f} S Wall`, yFloor, yCeil);
      g.add(makeBox(wallThick, wallH, outerD, matSandstone, maxX - 0.2, wallY, cz));
      physics.addCollider(maxX - 0.2, cz, 0.8, outerD, `Block C F${f} E Wall`, yFloor, yCeil);

      if (f === 0) {
        g.add(makeBox(wallThick, wallH, 14, matSandstone, minX + 0.2, wallY, minZ + 7));
        physics.addCollider(minX + 0.2, minZ + 7, 0.8, 14, 'Block C F0 W Wall N', yFloor, yCeil);
        g.add(makeBox(wallThick, wallH, 14, matSandstone, minX + 0.2, wallY, maxZ - 7));
        physics.addCollider(minX + 0.2, maxZ - 7, 0.8, 14, 'Block C F0 W Wall S', yFloor, yCeil);
      } else {
        g.add(makeBox(wallThick, wallH, outerD, matSandstone, minX + 0.2, wallY, cz));
        g.add(makeBox(0.18, wallH * 0.65, outerD - 10, matWindowBand, minX - 0.08, wallY, cz));
        physics.addCollider(minX + 0.2, cz, 0.8, outerD, `Block C F${f} W Wall`, yFloor, yCeil);
      }

      g.add(makeBox(outerW - 6, wallH * 0.62, 0.16, matWindowBand, cx, wallY, minZ - 0.06));
      g.add(makeBox(outerW - 6, wallH * 0.62, 0.16, matWindowBand, cx, wallY, maxZ + 0.06));

      if (f > 0) {
        const railH = 1.05;
        const ry = yFloor + railH / 2;
        const cwSpan = innerMaxX - innerMinX;
        const cdSpan = innerMaxZ - innerMinZ;
        g.add(makeBox(cwSpan, railH, 0.12, matGlass, cx, ry, innerMinZ));
        physics.addCollider(cx, innerMinZ, cwSpan, 0.4, `Block C F${f} Rail N`, yFloor, yCeil);
        g.add(makeBox(cwSpan, railH, 0.12, matGlass, cx, ry, innerMaxZ));
        physics.addCollider(cx, innerMaxZ, cwSpan, 0.4, `Block C F${f} Rail S`, yFloor, yCeil);
        g.add(makeBox(0.12, railH, cdSpan, matGlass, innerMinX, ry, cz));
        physics.addCollider(innerMinX, cz, 0.4, cdSpan, `Block C F${f} Rail W`, yFloor, yCeil);
        g.add(makeBox(0.12, railH, cdSpan, matGlass, innerMaxX, ry, cz));
        physics.addCollider(innerMaxX, cz, 0.4, cdSpan, `Block C F${f} Rail E`, yFloor, yCeil);
      }

      const floorLabel = f === 0 ? 'GROUND FLOOR - STAIRS ONLY' : `FLOOR ${f}  (C-${f}01 .. C-${f}12)`;
      addBuildingSign(g, floorLabel, 4.4, 0.65, 42.2, yFloor + 2.35, maxZ - 0.55, Math.PI, '#1b1d22', '#a1ff62');

      if (f < levels - 1) {
        const yMid = yFloor + floorH / 2;
        const yNext = yFloor + floorH;
        const stepsPerHalf = 8;

        for (let s = 0; s < stepsPerHalf; s++) {
          const sx = 42.5 + s * 1.1;
          const sh = yFloor + ((s + 1) / stepsPerHalf) * (floorH / 2);
          g.add(makeBox(1.15, 0.25, 2.15, matConcrete, sx, sh - 0.12, 37.8));
        }
        physics.addRampSurface(42.0, 51.4, 36.7, 38.95, 'x', yFloor, yMid);

        g.add(makeBox(4.4, 0.28, 4.95, matFloorTile, 53.6, yMid - 0.14, 36.47));
        physics.addFlatFloor(51.4, 55.8, 34.0, 38.95, yMid);

        for (let s = 0; s < stepsPerHalf; s++) {
          const sx = 51.0 - s * 1.1;
          const sh = yMid + ((s + 1) / stepsPerHalf) * (floorH / 2);
          g.add(makeBox(1.15, 0.25, 2.15, matConcrete, sx, sh - 0.12, 35.1));
        }
        physics.addRampSurface(42.0, 51.4, 34.0, 36.25, 'x', yNext, yMid);

        g.add(makeBox(9.0, 0.9, 0.1, matDarkMetal, 46.8, yMid + 0.45, 36.47));
        physics.addCollider(46.8, 36.47, 9.0, 0.18, `Block C Stair Center Rail F${f}`, yFloor, yNext);
        g.add(makeBox(13.2, 0.9, 0.1, matDarkMetal, 49.2, yMid + 0.45, 39.0));
        physics.addCollider(49.2, 39.0, 13.2, 0.18, `Block C Stair South Rail F${f}`, yFloor + 0.4, yNext);
      }
    }

    g.add(makeBox(3.4, 2.6, 0.35, matDarkMetal, cx, lobbyY + 1.3, minZ + 0.55));
    addBuildingSign(g, 'LIFT OUT OF ORDER - USE STAIRS', 3.2, 0.65, cx, lobbyY + 2.85, minZ + 0.75, 0, '#c23426', '#ffd84d');

    const roofY = lobbyY + levels * floorH;
    g.add(makeBox(outerW + 0.6, 0.45, corrW + 0.4, matRoofLight, cx, roofY + 0.2, minZ + corrW / 2));
    g.add(makeBox(outerW + 0.6, 0.45, corrW + 0.4, matRoofLight, cx, roofY + 0.2, maxZ - corrW / 2));
    g.add(makeBox(corrW + 0.4, 0.45, innerMaxZ - innerMinZ + 0.4, matRoofLight, minX + corrW / 2, roofY + 0.2, cz));
    g.add(makeBox(corrW + 0.4, 0.45, innerMaxZ - innerMinZ + 0.4, matRoofLight, maxX - corrW / 2, roofY + 0.2, cz));

    for (const sx of [cx - 9, cx + 9]) {
      const panel = makeBox(8, 0.25, 4, matSolar, sx, roofY + 0.65, minZ + corrW / 2);
      panel.rotation.x = 0.22;
      g.add(panel);
    }

    addBuildingSign(g, 'BLOCK C  (CSE - STAIRS ONLY)', 12.5, 1.25, minX - 0.3, roofY + 0.9, cz, -Math.PI / 2);
    addBuildingSign(g, 'SCHOOL OF COMPUTING', 11.0, 1.1, cx, roofY + 0.9, maxZ + 0.3, 0);

    physics.addCameraSolid(cx, minZ + 0.2, outerW, 0.8, 0, roofY);
    physics.addCameraSolid(cx, maxZ - 0.2, outerW, 0.8, 0, roofY);
    physics.addCameraSolid(maxX - 0.2, cz, 0.8, outerD, 0, roofY);
    physics.addCameraSolid(minX + 0.2, cz, 0.8, outerD, lobbyY + floorH, roofY);

    scene.add(g);
  }

  // 5) Boys Hostel, Mess & Girls Hostel
  {
    const g = new THREE.Group();
    const bx = -10;
    const bz = -55;
    const bw = 32;
    const bd = 36;
    const bh = 26.4;

    addCourtyardBlock(g, physics, materials, bx, bz, bw, bd, 7.5, bh, matSandstone, matRoofLight, {
      name: 'Boys Hostel',
      windowBands: true,
      windowMat: matHostelGrid
    });
    for (const sx of [bx - bw / 2 + 2.2, bx + bw / 2 - 2.2]) {
      g.add(makeBox(4.4, bh + 0.5, bd + 0.4, matSandstone, sx, bh / 2, bz));
    }
    addBuildingSign(g, 'LANGOTIAS BOYS HOSTEL', 16.5, 1.5, bx, bh + 1.05, bz + bd / 2 + 0.25, 0);

    const mx = -10;
    const mz = -102;
    g.add(makeBox(32, 4.8, 22, matCreamWall, mx, 2.4, mz));
    g.add(makeBox(32.5, 0.4, 11, matRoofLight, mx, 5.0, mz + 5.5));
    const roofSlopeF = makeBox(32.8, 0.35, 6.2, matTerracotta, mx, 5.8, mz - 2.7, true, true);
    roofSlopeF.rotation.x = 0.35;
    g.add(roofSlopeF);
    const roofSlopeB = makeBox(32.8, 0.35, 6.2, matTerracotta, mx, 5.8, mz - 8.3, true, true);
    roofSlopeB.rotation.x = -0.35;
    g.add(roofSlopeB);
    physics.addCollider(mx, mz, 32, 22, 'Hostel Mess');
    physics.addCameraSolid(mx, mz, 32, 22, 0, 6.5);
    addBuildingSign(g, 'HOSTEL MESS', 9.0, 1.0, mx, 4.2, mz + 11.1, 0, '#7a1c24', '#ffd84d');

    const gx = 40;
    const gz = -104;
    addCourtyardBlock(g, physics, materials, gx, gz, 28, 24, 6.5, 17.0, matCreamWall, matRoofLight, {
      name: 'Girls Hostel',
      windowBands: true,
      windowMat: matHostelGrid
    });
    addBuildingSign(g, 'GIRLS HOSTEL', 9.5, 1.0, gx, 17.8, gz + 12.15, 0);

    scene.add(g);
  }

  // 6) Cafeteria & Agriculture Dept
  {
    const g = new THREE.Group();
    const cx = -34;
    const cz = -22;
    g.add(makeBox(18, 4.2, 12, matCreamWall, cx, 2.1, cz));
    g.add(makeBox(19.6, 0.4, 13.6, matTerracotta, cx, 4.4, cz));
    g.add(makeBox(18.5, 0.3, 2.6, matRedSign, cx, 3.3, cz + 7.2));
    g.add(makeBox(12, 2.4, 0.2, matGlass, cx, 1.4, cz + 6.08));
    g.add(makeBox(22, 0.2, 6, matConcrete, cx, 0.1, cz + 8.5));
    physics.addCollider(cx, cz, 18, 12, 'Campus Cafeteria');
    physics.addCameraSolid(cx, cz, 18, 12, 0, 4.6);
    addBuildingSign(g, 'CHAI & HUSH CAFETERIA', 11.5, 1.1, cx, 5.2, cz + 6.4, 0, '#c23426', '#ffd84d');

    const ax = -58;
    const az = -102;
    g.add(makeBox(24, 4.4, 14, matCreamWall, ax, 2.2, az));
    g.add(makeBox(25.2, 0.65, 15.2, matTerracotta, ax, 4.7, az));
    g.add(makeBox(18, 1.8, 0.2, matGlass, ax, 2.3, az + 7.08));
    physics.addCollider(ax, az, 24, 14, 'Agriculture Dept');
    physics.addCameraSolid(ax, az, 24, 14, 0, 5.0);
    addBuildingSign(g, 'SCHOOL OF AGRICULTURE', 11.5, 0.95, ax, 4.7, az + 7.65, 0, '#2c5c33', '#ffffff');

    const netMat = new THREE.MeshStandardMaterial({ color: 0xdfeadf, transparent: true, opacity: 0.72, roughness: 0.9 });
    g.add(makeBox(14, 3.2, 10, netMat, ax - 7, 1.6, az - 16));
    physics.addCollider(ax - 7, az - 16, 14, 10, 'Agri Greenhouse');
    const cropMat = new THREE.MeshStandardMaterial({ color: 0xc2a13f, roughness: 0.95 });
    for (let i = 0; i < 3; i++) {
      g.add(makeBox(12, 0.35, 2.4, cropMat, ax + 8, 0.18, az - 13 - i * 3.5));
    }

    scene.add(g);
  }

  // 7) Under-Construction Block & Sports Complex
  {
    const g = new THREE.Group();
    const ux = 56;
    const uz = 72;
    const uw = 22;
    const ud = 22;
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x8f9399, roughness: 0.9 });
    for (let f = 0; f < 5; f++) {
      g.add(makeBox(uw, 0.38, ud, slabMat, ux, 0.2 + f * 3.4, uz));
    }
    for (const px of [ux - 9.5, ux, ux + 9.5]) {
      for (const pz of [uz - 9.5, uz, uz + 9.5]) {
        g.add(makeBox(0.75, 16.0, 0.75, slabMat, px, 8.0, pz));
      }
    }
    physics.addCollider(ux, uz, uw, ud, 'Construction Block');
    physics.addCameraSolid(ux, uz, uw, ud, 0, 16);

    g.add(makeBox(1.4, 24.5, 1.4, matRedSign, ux + 4, 12.25, uz - 4));
    g.add(makeBox(22, 1.1, 1.1, matRedSign, ux - 2, 24.2, uz - 4));
    g.add(makeBox(3.5, 1.8, 2.2, matConcrete, ux + 9.5, 23.8, uz - 4));
    addBuildingSign(g, 'NEW BLOCK UNDER CONSTRUCTION', 11, 1.0, ux, 2.0, uz + ud / 2 + 0.2, 0, '#f3c12b', '#1b1d21');

    const bbx = 97;
    const bbz = -24;
    g.add(makeBox(16, 0.08, 26, new THREE.MeshStandardMaterial({ color: 0xb63f34, roughness: 0.8 }), bbx, 0.05, bbz));
    g.add(makeBox(13.5, 0.1, 23, new THREE.MeshStandardMaterial({ color: 0x2a6696, roughness: 0.75 }), bbx, 0.06, bbz));
    for (const hz of [bbz - 12, bbz + 12]) {
      g.add(makeBox(0.3, 3.4, 0.3, matDarkMetal, bbx, 1.7, hz));
      g.add(makeBox(1.8, 1.1, 0.12, new THREE.MeshStandardMaterial({ color: 0xf4f4f4 }), bbx, 3.2, hz + (hz < bbz ? 0.5 : -0.5)));
    }

    const tx = 119;
    const tz = -24;
    g.add(makeBox(16, 0.08, 26, new THREE.MeshStandardMaterial({ color: 0x357546, roughness: 0.8 }), tx, 0.05, tz));
    g.add(makeBox(12.5, 0.1, 22.5, new THREE.MeshStandardMaterial({ color: 0x285c87, roughness: 0.75 }), tx, 0.06, tz));
    g.add(makeBox(12.5, 0.9, 0.12, new THREE.MeshStandardMaterial({ color: 0xeaeaea }), tx, 0.5, tz));

    const fx = 108;
    const fz = 14;
    g.add(makeBox(36, 0.1, 26, new THREE.MeshStandardMaterial({ color: 0x1f5f35, roughness: 0.9 }), fx, 0.06, fz));
    g.add(makeBox(34, 0.12, 0.25, new THREE.MeshBasicMaterial({ color: 0xffffff }), fx, 0.08, fz));
    g.add(makeBox(0.25, 0.12, 24, new THREE.MeshBasicMaterial({ color: 0xffffff }), fx, 0.08, fz));
    for (const px of [fx - 18, fx + 18]) {
      for (const pz of [fz - 13, fz + 13]) {
        g.add(makeBox(0.35, 9.5, 0.35, matDarkMetal, px, 4.75, pz));
        g.add(makeBox(1.4, 0.6, 0.4, new THREE.MeshBasicMaterial({ color: 0xfff8dc }), px, 9.5, pz));
      }
    }

    for (const cxOff of [-17, -3]) {
      g.add(makeBox(10, 0.1, 16, new THREE.MeshStandardMaterial({ color: 0x2b6ea6, roughness: 0.75 }), cxOff, 0.06, -26));
      g.add(makeBox(8.5, 0.9, 0.1, new THREE.MeshBasicMaterial({ color: 0xffffff }), cxOff, 0.5, -26));
    }

    g.add(makeBox(12, 0.9, 6, matCreamWall, -36, 0.45, 10));
    g.add(makeBox(12.6, 0.35, 6.6, matTerracotta, -36, 4.2, 10));
    g.add(makeBox(0.45, 3.6, 0.45, matCreamWall, -41.4, 2.2, 7.5));
    g.add(makeBox(0.45, 3.6, 0.45, matCreamWall, -30.6, 2.2, 7.5));
    physics.addCollider(-36, 10, 12, 6, 'Lawn Stage');

    g.add(makeBox(5.2, 0.4, 5.2, matSandstone, -73, 0.2, 70));
    g.add(makeBox(3.4, 0.8, 3.4, matCreamWall, -73, 0.8, 70));
    g.add(makeBox(1.5, 1.8, 1.5, matSandstone, -73, 2.1, 70));
    physics.addCollider(-73, 70, 5.2, 5.2, 'Saraswati Plaza Pedestal');

    scene.add(g);
  }
}

// =============================================================================
// 6E. STEP 4: MINOR DETAILS (Trees, Benches, Lamps, Bikes, Coolers, Railings)
// =============================================================================
export function buildMinorDetails({ scene, campus, materials, physics, animatedProps }) {
  const detailsGroup = new THREE.Group();
  const { matSandstone, matDarkMetal, matCreamWall, matTerracotta, matGlass } = materials;

  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 4.2, 8);
  const palmCrownGeo = new THREE.ConeGeometry(2.1, 1.6, 7);
  const shadeCrownGeo = new THREE.DodecahedronGeometry(2.2, 1);
  const matTrunk = new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.92 });
  const matPalmLeaf = new THREE.MeshStandardMaterial({ color: 0x3a7a38, roughness: 0.85 });
  const matShadeLeaf = new THREE.MeshStandardMaterial({ color: 0x488c42, roughness: 0.88 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.24, metalness: 0.85, envMapIntensity: 1.5 });
  const matBenchRed = new THREE.MeshStandardMaterial({ color: 0xb93829, roughness: 0.65 });
  const matBinBlue = new THREE.MeshStandardMaterial({ color: 0x2268a8, roughness: 0.55 });
  const matBinGreen = new THREE.MeshStandardMaterial({ color: 0x2c8a4b, roughness: 0.55 });
  const matLedGlow = new THREE.MeshBasicMaterial({ color: 0xfff3d1 });

  function addPalmTree(x, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const trunk = new THREE.Mesh(trunkGeo, matTrunk);
    trunk.position.y = 2.1 * scale;
    trunk.scale.set(scale, scale, scale);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const crown = new THREE.Group();
    crown.position.y = 4.2 * scale;
    for (let i = 0; i < 4; i++) {
      const frond = new THREE.Mesh(palmCrownGeo, matPalmLeaf);
      frond.scale.set(scale * 0.9, scale * 0.45, scale * 0.9);
      frond.rotation.z = 0.72;
      frond.rotation.y = (i * Math.PI) / 2;
      frond.position.y = 0.15;
      frond.castShadow = true;
      crown.add(frond);
    }
    tree.add(crown);
    detailsGroup.add(tree);
    animatedProps.push({ type: 'tree', mesh: crown, phase: x * 0.2 + z * 0.1 });
    physics.addCollider(x, z, 0.7, 0.7, 'Palm Tree');
  }

  function addShadeTree(x, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    const trunk = new THREE.Mesh(trunkGeo, matTrunk);
    trunk.position.y = 1.6 * scale;
    trunk.scale.set(scale * 1.1, scale * 0.75, scale * 1.1);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const crown = new THREE.Mesh(shadeCrownGeo, matShadeLeaf);
    crown.position.y = 3.8 * scale;
    crown.scale.set(scale * 1.15, scale * 0.78, scale * 1.15);
    crown.castShadow = true;
    crown.receiveShadow = true;
    tree.add(crown);
    detailsGroup.add(tree);
    animatedProps.push({ type: 'tree', mesh: crown, phase: x * 0.15 - z * 0.17 });
    physics.addCollider(x, z, 0.85, 0.85, 'Shade Tree');
  }

  for (let tz = -110; tz <= 125; tz += 22) {
    if (Math.abs(tz - campus.mainGateZ) < 15 || Math.abs(tz - campus.gate2Z) < 15) continue;
    addShadeTree(-136, tz, 1.05);
  }
  for (let tz = -65; tz <= 90; tz += 24) {
    if (Math.abs(tz - campus.roundaboutZ) < 14) continue;
    addShadeTree(8.5, tz, 0.95);
    addPalmTree(22, tz, 1.1);
  }
  for (const [tx, tz] of [
    [-116, 48], [-116, 68], [-82, 42], [-82, 84],
    [27, 11], [27, 33], [-24, -85], [4, -85],
    [-38, 125], [-10, 125], [22, 125]
  ]) {
    addPalmTree(tx, tz, 1.15);
  }

  const flagColors = [0xe04f33, 0x2a6fb8, 0xf2c144, 0x2f8a4c, 0xefefef];
  for (let i = 0; i < 5; i++) {
    const fx = -74;
    const fz = 18 - i * 6.5;
    detailsGroup.add(makeBox(0.12, 6.4, 0.12, matSteel, fx, 3.2, fz));
    const flag = makeBox(1.3, 0.78, 0.04, new THREE.MeshStandardMaterial({ color: flagColors[i], roughness: 0.6 }), fx + 0.68, 5.9, fz);
    detailsGroup.add(flag);
    animatedProps.push({ type: 'flag', mesh: flag, baseX: fx + 0.68, phase: i * 1.1 });
  }

  function addStreetLamp(x, z, faceDir = 1) {
    detailsGroup.add(makeBox(0.18, 5.2, 0.18, matDarkMetal, x, 2.6, z));
    detailsGroup.add(makeBox(1.25, 0.12, 0.14, matDarkMetal, x + faceDir * 0.55, 5.2, z));
    detailsGroup.add(makeBox(0.55, 0.08, 0.24, matLedGlow, x + faceDir * 0.92, 5.1, z, false, false));
  }
  for (let lz = -75; lz <= 95; lz += 26) addStreetLamp(10.0, lz, 1);
  for (let lx = -115; lx <= 105; lx += 32) addStreetLamp(lx, campus.mainGateZ - 5.2, 0);

  for (const [bx, bz] of [[-83, 62], [-83, 78], [-63, 62], [-63, 78]]) {
    detailsGroup.add(makeBox(0.36, 0.85, 0.36, matSandstone, bx, 0.425, bz));
    detailsGroup.add(makeBox(0.28, 0.22, 0.28, matLedGlow, bx, 0.94, bz, false, false));
  }

  function addRedBench(x, z, rotY = 0) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    bg.add(makeBox(1.85, 0.1, 0.55, matBenchRed, 0, 0.48, 0));
    bg.add(makeBox(1.85, 0.42, 0.08, matBenchRed, 0, 0.78, -0.24));
    bg.add(makeBox(0.1, 0.48, 0.48, matDarkMetal, -0.78, 0.24, 0));
    bg.add(makeBox(0.1, 0.48, 0.48, matDarkMetal, 0.78, 0.24, 0));
    detailsGroup.add(bg);
    physics.addCollider(x, z, rotY % Math.PI === 0 ? 1.9 : 0.7, rotY % Math.PI === 0 ? 0.7 : 1.9, 'Campus Bench');
  }
  for (const [bx, bz, rot] of [
    [-28, 22, Math.PI / 2], [-28, 6, Math.PI / 2],
    [24, 18, Math.PI / 2], [24, 28, Math.PI / 2],
    [-5, -36, 0], [-15, -36, 0],
    [-58, 52, 0], [-38, 52, 0]
  ]) {
    addRedBench(bx, bz, rot);
  }

  for (const [px, pz] of [[-26, 48], [6, 48], [26, 44]]) {
    detailsGroup.add(makeBox(2.6, 0.52, 2.6, matTerracotta, px, 0.26, pz));
    addShadeTree(px, pz, 0.8);
    physics.addCollider(px, pz, 2.6, 2.6, 'Tree Planter Bench');
  }

  const tableTopGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16);
  const tableLegGeo = new THREE.CylinderGeometry(0.08, 0.28, 0.72, 10);
  for (const [tx, tz] of [[-41, -13.5], [-34, -13.5], [-27, -13.5]]) {
    const tTop = new THREE.Mesh(tableTopGeo, matBenchRed);
    tTop.position.set(tx, 0.75, tz);
    tTop.castShadow = true;
    tTop.receiveShadow = true;
    detailsGroup.add(tTop);
    const tLeg = new THREE.Mesh(tableLegGeo, matDarkMetal);
    tLeg.position.set(tx, 0.36, tz);
    detailsGroup.add(tLeg);
    physics.addCollider(tx, tz, 1.4, 1.4, 'Cafeteria Table');
  }

  function addDustbinPair(x, z, yBase = 0) {
    detailsGroup.add(makeBox(0.36, 0.72, 0.36, matBinBlue, x - 0.22, yBase + 0.36, z));
    detailsGroup.add(makeBox(0.36, 0.72, 0.36, matBinGreen, x + 0.22, yBase + 0.36, z));
  }
  function addWaterCooler(x, z, yBase = 0, rotY = 0) {
    const wg = new THREE.Group();
    wg.position.set(x, yBase, z);
    wg.rotation.y = rotY;
    wg.add(makeBox(0.95, 1.25, 0.6, matSteel, 0, 0.625, 0));
    wg.add(makeBox(0.82, 0.14, 0.25, matDarkMetal, 0, 0.72, 0.34));
    wg.add(makeBox(0.18, 0.12, 0.08, matBinBlue, -0.22, 0.92, 0.32));
    wg.add(makeBox(0.18, 0.12, 0.08, matBenchRed, 0.22, 0.92, 0.32));
    addBuildingSign(wg, 'WATER COOLER', 0.9, 0.26, 0, 1.5, 0.31, 0, '#164570', '#ffffff');
    detailsGroup.add(wg);
  }

  addDustbinPair(-127, campus.mainGateZ - 6.5);
  addDustbinPair(-127, campus.gate2Z - 6.5);
  addDustbinPair(-22, -13.5);
  addWaterCooler(-21.5, -18, 0, 0);
  addWaterCooler(-35, 90, 0, 0);
  addWaterCooler(4, 90, 0, 0);

  const cZ = 22;
  const cLobbyY = 0.75;
  const cFloorH = 3.3;

  for (const rz of [cZ - 5.0, cZ + 5.0]) {
    const entryRail = makeBox(4.1, 0.07, 0.07, matSteel, 28.1, 0.8 + cLobbyY / 2, rz);
    entryRail.rotation.z = Math.atan2(cLobbyY, 4.0);
    detailsGroup.add(entryRail);
    detailsGroup.add(makeBox(0.08, 0.85, 0.08, matSteel, 26.2, 0.42, rz));
    detailsGroup.add(makeBox(0.08, 0.85, 0.08, matSteel, 29.8, cLobbyY + 0.42, rz));
  }

  for (let fx = -60; fx <= -36; fx += 6) {
    detailsGroup.add(makeBox(0.24, 12.8, 0.24, matCreamWall, fx, 9.2, 89.25));
  }
  for (let fx = -21; fx <= 3; fx += 6) {
    detailsGroup.add(makeBox(0.24, 12.4, 0.24, matCreamWall, fx, 9.4, 88.25));
  }

  const cRoomNames = ['C-001 LECTURE', 'C-104 LAB-1', 'C-208 COMPILERS', 'C-305 DBMS', 'C-404 CSE CLASS', 'C-502 CSE LAB'];
  const noticeMsgs = [
    '75% ATTENDANCE MANDATORY',
    'UNIFEST AUDITIONS 4PM',
    'NO LIFT: STAIRS = FREE CARDIO',
    'LOST ID? PAY RS.200 AT ADMIN'
  ];

  for (let f = 0; f < 6; f++) {
    const yf = cLobbyY + f * cFloorH;

    addBuildingSign(detailsGroup, f === 0 ? 'G FLOOR' : `FLOOR ${f}`, 1.8, 0.55, 31.2, yf + 2.3, 14.5, Math.PI / 2, '#1d4c6b', '#ffd84d');
    const isTargetRoom = f === 4;
    addBuildingSign(
      detailsGroup,
      cRoomNames[f],
      2.6,
      0.58,
      65.2,
      yf + 2.35,
      22,
      -Math.PI / 2,
      isTargetRoom ? '#185a32' : '#22262c',
      isTargetRoom ? '#a1ff62' : '#ffffff'
    );
    detailsGroup.add(
      makeBox(
        0.22,
        2.35,
        1.7,
        new THREE.MeshStandardMaterial({ color: isTargetRoom ? 0x2e7d47 : 0x6b4528, roughness: 0.72 }),
        65.5,
        yf + 1.175,
        22
      )
    );
    if (f === 4) {
      addBuildingSign(detailsGroup, 'C-401 AI SEMINAR', 2.4, 0.52, 48, yf + 2.35, 3.6, 0, '#22262c', '#ffffff');
      detailsGroup.add(makeBox(1.7, 2.35, 0.22, new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.72 }), 48, yf + 1.175, 3.4));
      addBuildingSign(detailsGroup, 'C-408 FACULTY ONLY', 2.4, 0.52, 30.6, yf + 2.35, 22, Math.PI / 2, '#7a1c24', '#ffd84d');
      detailsGroup.add(makeBox(0.22, 2.35, 1.7, new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.72 }), 30.4, yf + 1.175, 22));
    }

    if (f % 2 === 0) {
      const nbX = 30.8;
      const nbZ = 29.5;
      detailsGroup.add(makeBox(0.14, 1.45, 2.6, new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.7 }), nbX, yf + 1.55, nbZ));
      addBuildingSign(detailsGroup, noticeMsgs[f % noticeMsgs.length], 2.35, 1.2, nbX + 0.1, yf + 1.55, nbZ, Math.PI / 2, '#c89b62', '#16181c');
    }

    addWaterCooler(62.8, 6.2, yf, 0);
    addDustbinPair(60.6, 5.2, yf);

    if (f < 5) {
      const yMid = yf + cFloorH / 2;
      const flightSlope = Math.atan2(cFloorH / 2, 9.4);
      const railLen = Math.hypot(9.4, cFloorH / 2);

      const rA = makeBox(railLen, 0.06, 0.07, matSteel, 46.7, yf + cFloorH * 0.25 + 0.9, 36.55);
      rA.rotation.z = flightSlope;
      detailsGroup.add(rA);
      const rA2 = makeBox(railLen, 0.06, 0.07, matSteel, 46.7, yf + cFloorH * 0.25 + 0.9, 38.95);
      rA2.rotation.z = flightSlope;
      detailsGroup.add(rA2);

      const rB = makeBox(railLen, 0.06, 0.07, matSteel, 46.7, yMid + cFloorH * 0.25 + 0.9, 36.4);
      rB.rotation.z = -flightSlope;
      detailsGroup.add(rB);
      const rB2 = makeBox(railLen, 0.06, 0.07, matSteel, 46.7, yMid + cFloorH * 0.25 + 0.9, 34.05);
      rB2.rotation.z = -flightSlope;
      detailsGroup.add(rB2);
    }
  }

  addBuildingSign(detailsGroup, 'CONFISCATED ID CARDS: 42 TODAY', 2.8, 0.75, campus.minX + 0.52, 2.2, campus.mainGateZ + 12.2, -Math.PI / 2, '#7a1c24', '#ffd84d');

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 12);
  const bikeColors = [0xc23426, 0x225599, 0x20242a, 0xd8a828, 0x2c7848];

  function addMotorbike(x, z, rotY = 0, colorHex = 0xc23426) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    const paintMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.45 });

    const fw = new THREE.Mesh(wheelGeo, matDarkMetal);
    fw.rotation.z = Math.PI / 2;
    fw.position.set(0, 0.28, 0.52);
    bg.add(fw);
    const rw = new THREE.Mesh(wheelGeo, matDarkMetal);
    rw.rotation.z = Math.PI / 2;
    rw.position.set(0, 0.28, -0.52);
    bg.add(rw);

    bg.add(makeBox(0.26, 0.32, 0.95, paintMat, 0, 0.62, -0.05));
    bg.add(makeBox(0.24, 0.1, 0.55, matDarkMetal, 0, 0.78, -0.22));
    bg.add(makeBox(0.68, 0.06, 0.06, matSteel, 0, 0.96, 0.42));
    bg.add(makeBox(0.16, 0.16, 0.12, matLedGlow, 0, 0.85, 0.54, false, false));
    detailsGroup.add(bg);
  }

  function addParkedCar(x, z, rotY = 0, colorHex = 0xdadce0) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: colorHex, roughness: 0.25, metalness: 0.35, clearcoat: 0.85 });
    cg.add(makeBox(1.85, 0.68, 4.1, bodyMat, 0, 0.52, 0));
    cg.add(makeBox(1.62, 0.55, 2.1, matGlass, 0, 1.12, -0.15));
    for (const [wx, wz] of [[-0.92, 1.25], [0.92, 1.25], [-0.92, -1.25], [0.92, -1.25]]) {
      const w = new THREE.Mesh(wheelGeo, matDarkMetal);
      w.rotation.z = Math.PI / 2;
      w.scale.set(1.2, 1.3, 1.2);
      w.position.set(wx, 0.32, wz);
      cg.add(w);
    }
    detailsGroup.add(cg);
    physics.addCollider(x, z, rotY % Math.PI === 0 ? 1.9 : 4.2, rotY % Math.PI === 0 ? 4.2 : 1.9, 'Parked Car');
  }

  for (let i = 0; i < 6; i++) {
    addMotorbike(-135.2, campus.mainGateZ - 16 - i * 2.2, Math.PI * 0.35, bikeColors[i % bikeColors.length]);
  }

  const pX = -10;
  const pZ = 117;
  detailsGroup.add(makeBox(26, 0.18, 6.5, matSteel, pX, 2.85, pZ));
  for (const px of [pX - 11.5, pX, pX + 11.5]) {
    detailsGroup.add(makeBox(0.22, 2.85, 0.22, matDarkMetal, px, 1.425, pZ - 2.8));
    detailsGroup.add(makeBox(0.22, 2.85, 0.22, matDarkMetal, px, 1.425, pZ + 2.8));
  }
  addBuildingSign(detailsGroup, 'STUDENT BIKE PARKING', 5.2, 0.75, pX, 3.3, pZ - 3.25, Math.PI, '#1d4c6b', '#ffffff');
  for (let i = 0; i < 10; i++) {
    addMotorbike(pX - 10 + i * 2.2, pZ, 0.22, bikeColors[i % bikeColors.length]);
  }
  physics.addCollider(pX, pZ, 24, 3.0, 'Bike Parking Row');

  addParkedCar(-139, 15.5, Math.PI / 2, 0xe8eaed);
  addParkedCar(-139, 6.5, Math.PI / 2, 0x355c7d);
  addParkedCar(-139, -2.5, Math.PI / 2, 0xb83b32);
  addParkedCar(18.5, -24, 0, 0xdfe3e8);
  addParkedCar(18.5, -34, 0, 0x2b3038);
  addParkedCar(24, 115, Math.PI / 2, 0x6b7785);

  scene.add(detailsGroup);
}
