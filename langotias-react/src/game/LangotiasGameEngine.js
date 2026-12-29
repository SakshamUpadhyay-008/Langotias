import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { CAMPUS, SPAWN, createCollisionWorld } from './campusLayout.js';
import {
  buildProceduralHDRI,
  ColorGradeShader,
  createCampusMaterials,
  makeBox,
  createSignBannerMesh,
  addBuildingSign
} from './texturesAndMaterials.js';
import {
  buildGroundAndRoads,
  buildPerimeterWalls,
  buildSandstoneGate,
  buildGuardCabinAndBarriers,
  buildATMKiosk,
  buildCampusBuildings,
  buildMinorDetails
} from './worldBuilders.js';
import {
  buildPlanarReflections,
  buildVolumetricAtmosphere,
  buildParticleSystem,
  spawnDustPuff,
  updateParticles
} from './fxAndAtmosphere.js';
import {
  createPlayerStudent,
  createGuardMesh,
  createNPCPerson,
  lerpAngle
} from './characters.js';
import { getCurrentZoneName, getCompassHeading, drawMiniMap } from './minimap.js';

export function formatClock(seconds) {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.floor(Math.max(0, seconds) % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/*
  Creates one self-contained Three.js game session bound to the mounted React canvases.
  Returns control methods for React UI buttons/touch inputs and a `destroy()` cleanup
  method so React StrictMode unmounts release all GPU resources & event listeners cleanly.
*/
export function createLangotiasEngine({ canvas, minimapCanvas, onHudUpdate, onReady, onError }) {
  let destroyed = false;
  let renderer = null;
  let composer = null;
  let hdriEnvMap = null;
  let scene = null;
  let reflectors = [];

  try {
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xd2e1ee, 0.0022);

    const camera = new THREE.PerspectiveCamera(
      56,
      window.innerWidth / window.innerHeight,
      0.2,
      700
    );

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    hdriEnvMap = buildProceduralHDRI(renderer);
    scene.environment = hdriEnvMap;
    scene.environmentIntensity = 0.85;
    scene.background = hdriEnvMap;
    scene.backgroundBlurriness = 0.04;

    const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x62744f, 0.6);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff0d4, 2.25);
    sunLight.position.set(-70, 82, 65);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    const shadowHalf = 40;
    sunLight.shadow.camera.left = -shadowHalf;
    sunLight.shadow.camera.right = shadowHalf;
    sunLight.shadow.camera.top = shadowHalf;
    sunLight.shadow.camera.bottom = -shadowHalf;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 250;
    sunLight.shadow.bias = -0.00025;
    sunLight.shadow.normalBias = 0.035;
    scene.add(sunLight);
    scene.add(sunLight.target);

    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(ColorGradeShader));
    composer.addPass(new OutputPass());

    let fxUltra = true;
    const materials = createCampusMaterials();
    const physics = createCollisionWorld();
    const animatedProps = [];
    const ctx = { scene, campus: CAMPUS, materials, physics, animatedProps };

    // Build campus 3D world
    buildGroundAndRoads(ctx);
    buildPerimeterWalls(ctx);
    buildSandstoneGate(ctx, CAMPUS.mainGateZ, 'GATE 1', true);
    buildSandstoneGate(ctx, CAMPUS.gate2Z, 'GATE 2', true);
    const { gate1BoomPivot, gate1BoomCollider } = buildGuardCabinAndBarriers(ctx);
    buildATMKiosk(ctx);
    buildCampusBuildings(ctx);
    reflectors = buildPlanarReflections(ctx);
    const volumetricMists = buildVolumetricAtmosphere(ctx);
    const particles = buildParticleSystem(ctx);
    buildMinorDetails(ctx);

    const fxState = {
      ...particles,
      volumetricMists
    };

    // Guards & Level 1 stealth bells
    const guards = [];
    const distractBells = [];

    function createDistractionBell(x, z, guardIndex) {
      const g = new THREE.Group();
      g.add(makeBox(0.95, 0.75, 0.95, materials.matSandstone, x, 0.375, z));
      g.add(
        makeBox(
          0.32,
          0.36,
          0.32,
          new THREE.MeshStandardMaterial({ color: 0xf2c144, metalness: 0.75, roughness: 0.25 }),
          x,
          0.93,
          z
        )
      );
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.25, 24),
        new THREE.MeshBasicMaterial({ color: 0xa1ff62, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.05, z);
      g.add(ring);
      addBuildingSign(g, '[E] CHAI BELL', 1.65, 0.4, x, 1.45, z, -Math.PI / 2, '#1b1d22', '#a1ff62');
      scene.add(g);
      distractBells.push({ x, z, ring, guardIndex, cooldown: 0 });
    }

    const g1 = createGuardMesh('GUARD BHIM');
    scene.add(g1.root);
    guards.push({
      name: 'Guard Bhim',
      mesh: g1,
      x: CAMPUS.minX + 1.2,
      z: CAMPUS.mainGateZ,
      zMin: CAMPUS.mainGateZ - 6.0,
      zMax: CAMPUS.mainGateZ + 6.5,
      patrolDir: 1,
      speed: 2.2,
      yaw: -Math.PI / 2,
      homeYaw: -Math.PI / 2,
      lookAwayYaw: Math.PI * 0.15,
      cycleTimer: 0,
      lookingAway: false,
      distractedTimer: 0,
      distractTargetYaw: 0,
      range: 14.5,
      fovCos: Math.cos(THREE.MathUtils.degToRad(33))
    });

    const g2 = createGuardMesh('GUARD RAMLAL');
    scene.add(g2.root);
    guards.push({
      name: 'Guard Ramlal',
      mesh: g2,
      x: CAMPUS.minX + 1.2,
      z: CAMPUS.gate2Z,
      zMin: CAMPUS.gate2Z - 6.0,
      zMax: CAMPUS.gate2Z + 6.0,
      patrolDir: -1,
      speed: 2.0,
      yaw: -Math.PI / 2,
      homeYaw: -Math.PI / 2,
      lookAwayYaw: Math.PI * 0.05,
      cycleTimer: 2.2,
      lookingAway: false,
      distractedTimer: 0,
      distractTargetYaw: 0,
      range: 14.0,
      fovCos: Math.cos(THREE.MathUtils.degToRad(32))
    });

    createDistractionBell(-139, CAMPUS.mainGateZ + 9.2, 0);
    createDistractionBell(-139, CAMPUS.gate2Z + 9.2, 1);

    // Campus NPCs, Bunty & Prof. Sharma
    const npcStudents = [];
    const studentRoutes = [
      { ax: -110, az: 103, bx: -35, bz: 103, y: 0, speed: 2.3, shirt: 0x3b82f6, bag: 0x1f2937 },
      { ax: -65, az: 106, bx: 12, bz: 106, y: 0, speed: 2.6, shirt: 0x10b981, bag: 0xf59e0b },
      { ax: -74, az: 45, bx: -74, bz: 95, y: 0, speed: 2.1, shirt: 0xf59e0b, bag: 0x111827 },
      { ax: 13, az: 90, bx: 13, bz: 15, y: 0, speed: 2.8, shirt: 0xec4899, bag: 0x374151 },
      { ax: 17, az: -15, bx: 17, bz: 55, y: 0, speed: 2.4, shirt: 0x8b5cf6, bag: 0x1f2937 },
      { ax: -28, az: -12, bx: 8, bz: -12, y: 0, speed: 2.0, shirt: 0xef4444, bag: 0x1e293b },
      { ax: 20, az: 24, bx: -15, bz: 24, y: 0, speed: 2.2, shirt: 0x06b6d4, bag: 0x0f172a },
      { ax: -12, az: -40, bx: -12, bz: -78, y: 0, speed: 2.1, shirt: 0x84cc16, bag: 0x27272a },
      { ax: 34, az: 16, bx: 34, bz: 30, y: 0.75, speed: 1.9, shirt: 0xf97316, bag: 0x1e293b },
      { ax: 35, az: 6.5, bx: 62, bz: 6.5, y: 0.75 + 2 * 3.3, speed: 2.0, shirt: 0x14b8a6, bag: 0x1e293b }
    ];
    const studentLines = [
      'Student: "Bhai dekh ke chal, assignment gir gaya!"',
      'Student: "Bro Block C mein aaj bhi lift kharab hai!"',
      'Student: "74% attendance club join karega kya?"',
      'Student: "Hurry! Prof. Sharma register band karne wale hain!"'
    ];

    studentRoutes.forEach((r, idx) => {
      const mesh = createNPCPerson(r.shirt, r.bag, true, false);
      scene.add(mesh.root);
      npcStudents.push({
        mesh,
        ax: r.ax,
        az: r.az,
        bx: r.bx,
        bz: r.bz,
        y: r.y,
        speed: r.speed,
        t: (idx * 0.23) % 1,
        dir: idx % 2 === 0 ? 1 : -1,
        x: r.ax,
        z: r.az,
        line: studentLines[idx % studentLines.length]
      });
    });

    const bx = 10.5;
    const bz = 58;
    const buntyMesh = createNPCPerson(0xeab308, 0x1e3a8a, true, false);
    buntyMesh.root.position.set(bx, 0, bz);
    buntyMesh.root.rotation.y = -Math.PI * 0.35;
    scene.add(buntyMesh.root);

    const buntyRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.85, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    buntyRing.rotation.x = -Math.PI / 2;
    buntyRing.position.set(bx, 0.06, bz);
    scene.add(buntyRing);

    const buntyBadge = createSignBannerMesh('BUNTY: "CHAL CANTEEN!"', 3.4, 0.56, '#181a1f', '#ffd84d', true);
    buntyBadge.position.set(0, 2.35, 0);
    buntyMesh.root.add(buntyBadge);
    const buntyFriend = { x: bx, z: bz, mesh: buntyMesh, ring: buntyRing, badge: buntyBadge };

    const chaiCafeBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 7.5, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd84d, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })
    );
    chaiCafeBeacon.position.set(-34, 3.8, -13.5);
    chaiCafeBeacon.visible = false;
    scene.add(chaiCafeBeacon);

    const level2Beacon = new THREE.Group();
    const l2Col = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.8, 12, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xa1ff62, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })
    );
    l2Col.position.y = 6;
    level2Beacon.add(l2Col);
    const l2Ring = new THREE.Mesh(
      new THREE.RingGeometry(1.8, 2.3, 28),
      new THREE.MeshBasicMaterial({ color: 0xa1ff62, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    l2Ring.rotation.x = -Math.PI / 2;
    l2Ring.position.y = 0.08;
    level2Beacon.add(l2Ring);
    level2Beacon.position.set(25.5, 0, 22);
    level2Beacon.visible = false;
    scene.add(level2Beacon);

    const f4Y = 0.75 + 4 * 3.3;
    const profMesh = createNPCPerson(0x4b5563, 0x111827, false, true);
    profMesh.root.position.set(63.8, f4Y, 22 - 1.4);
    profMesh.root.rotation.y = -Math.PI / 2;
    scene.add(profMesh.root);

    const profBadge = createSignBannerMesh('PROF. SHARMA (C-404)', 3.2, 0.55, '#185a32', '#a1ff62', true);
    profBadge.position.set(0, 2.35, 0);
    profMesh.root.add(profBadge);
    const profSharma = { x: 63.8, y: f4Y, z: 22, mesh: profMesh, badge: profBadge };

    const level3Beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.5, 3.0, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xa1ff62, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide })
    );
    level3Beacon.position.set(63.4, f4Y + 1.5, 22);
    level3Beacon.visible = false;
    scene.add(level3Beacon);

    // Player & Camera state
    const player = createPlayerStudent();
    const playerState = {
      x: SPAWN.x,
      y: 0,
      z: SPAWN.z,
      vy: 0,
      onGround: true,
      yaw: SPAWN.yaw,
      walkCycle: 0,
      speed: 0,
      radius: 0.45
    };
    player.root.position.set(playerState.x, 0, playerState.z);
    player.root.rotation.y = playerState.yaw;
    scene.add(player.root);

    const camState = {
      yaw: -Math.PI / 2,
      pitch: 0.27,
      distance: 13.5,
      pos: new THREE.Vector3(SPAWN.x - 13, 5, SPAWN.z),
      lookAt: new THREE.Vector3(SPAWN.x + 2, 1.45, SPAWN.z),
      dragging: false,
      lastX: 0,
      lastY: 0
    };

    const gameState = {
      timeLeft: 300,
      attendance: 74.0,
      suspicion: 0,
      suspicionText: 'Guard watching! Hide or wait',
      level: 1,
      level1Cleared: false,
      level2Cleared: false,
      gameOver: false,
      won: false,
      caughtCooldown: 0,
      toastTimer: 0,
      toastVisible: false,
      toastText: '',
      toastTone: 'info',
      chaiBoostTimer: 0,
      chaiOffered: false,
      chaiTaken: false,
      chaiQuestActive: false,
      bellsUsed: 0,
      caughtCount: 0,
      bumpCooldown: 0,
      wrongDoorCooldown: 0,
      objectiveText: 'Lv 1: Sneak past Gate Guard (No ID!)',
      objectiveClear: false,
      attendanceText: 'Attendance 74%',
      attendanceSafe: false,
      endTag: 'ATTENDANCE SAVED',
      endTitle: 'Present Sir!',
      endDesc: 'Prof. Sharma marked you present in Room C-404 just before closing the register.',
      endTime: '02:14',
      endAtt: '75.0%',
      endExtra: '0',
      endExtraLbl: 'Gate Catches'
    };

    let lastHudSignature = '';
    function emitHudSnapshot(force = false) {
      if (destroyed || !onHudUpdate) return;
      const snapshot = {
        zone: getCurrentZoneName(playerState.x, playerState.z, playerState.y),
        coords: `X ${Math.round(playerState.x)} Z ${Math.round(playerState.z)}`,
        heading: getCompassHeading(playerState.yaw),
        timeText: formatClock(gameState.timeLeft),
        isUrgent: gameState.timeLeft < 60,
        attendance: gameState.attendance,
        attendanceText: gameState.attendanceText,
        attendanceSafe: gameState.attendanceSafe,
        objectiveText: gameState.objectiveText,
        objectiveClear: gameState.objectiveClear,
        chaiBoostSeconds: Math.ceil(gameState.chaiBoostTimer),
        suspicionVisible: !gameState.level1Cleared && !gameState.gameOver && gameState.suspicion > 4,
        suspicionPct: Math.round(gameState.suspicion),
        suspicionText: gameState.suspicionText,
        toastVisible: gameState.toastVisible,
        toastText: gameState.toastText,
        toastTone: gameState.toastTone,
        endOpen: gameState.gameOver,
        endWon: gameState.won,
        endTag: gameState.endTag,
        endTitle: gameState.endTitle,
        endDesc: gameState.endDesc,
        endTime: gameState.endTime,
        endAtt: gameState.endAtt,
        endExtra: gameState.endExtra,
        endExtraLbl: gameState.endExtraLbl,
        fxUltra
      };
      const signature = JSON.stringify(snapshot);
      if (force || signature !== lastHudSignature) {
        lastHudSignature = signature;
        onHudUpdate(snapshot);
      }
    }

    function showToast(msg, tone = 'info', duration = 3.2) {
      gameState.toastText = msg;
      gameState.toastTone = tone;
      gameState.toastVisible = true;
      gameState.toastTimer = duration;
      emitHudSnapshot(true);
    }

    function setBoomOpen(open) {
      if (!gate1BoomPivot || !gate1BoomCollider) return;
      gate1BoomPivot.rotation.x = open ? 1.15 : 0.0;
      gate1BoomCollider.maxY = open ? 0.0 : 1.05;
    }

    function activateChaiBoost() {
      if (gameState.chaiTaken) return;
      gameState.chaiTaken = true;
      gameState.chaiQuestActive = false;
      gameState.chaiBoostTimer = 25.0;
      gameState.timeLeft = Math.max(0, gameState.timeLeft - 15);
      showToast('CHAI & SAMOSA BOOST! (-15s) +35% Sprint Speed for 25s — RUN TO C BLOCK!', 'success', 4.2);
    }

    function finishGame(won) {
      if (gameState.gameOver) return;
      gameState.gameOver = true;
      gameState.won = won;
      gameState.endTime = formatClock(gameState.timeLeft);
      gameState.endExtra = String(gameState.caughtCount);
      gameState.endExtraLbl = 'Gate Catches';

      if (won) {
        gameState.attendance = 75.0;
        gameState.attendanceText = 'Attendance 75.0% SAFE!';
        gameState.attendanceSafe = true;
        gameState.objectiveText = 'Class Reached! 75% Saved!';
        gameState.objectiveClear = true;
        gameState.endTag = 'ATTENDANCE SAVED';
        gameState.endTitle = 'Present Sir!';
        gameState.endDesc =
          'Prof. Sharma marked you present in Room C-404 just before closing the register. 75% attendance bach gayi!';
        gameState.endAtt = '75.0%';
      } else {
        gameState.endTag = 'TIME UP — GATE CLOSED';
        gameState.endTitle = 'Attendance Closed!';
        gameState.endDesc =
          'The 5-minute register closed before you reached Room C-404 in Block C. Better sprint past Bunty next time!';
        gameState.endAtt = `${gameState.attendance.toFixed(1)}%`;
      }
      emitHudSnapshot(true);
    }

    function triggerInteract() {
      if (gameState.gameOver) return;

      for (const bell of distractBells) {
        const dist = Math.hypot(playerState.x - bell.x, playerState.z - bell.z);
        if (dist <= 3.6 && bell.cooldown <= 0) {
          const guard = guards[bell.guardIndex];
          guard.distractedTimer = 5.2;
          guard.distractTargetYaw = Math.atan2(bell.x - guard.x, bell.z - guard.z);
          bell.cooldown = 7.0;
          gameState.bellsUsed += 1;
          showToast(`${guard.name}: "Kaun baja raha hai bell?!" (5s distraction!)`, 'success', 3.4);
          return;
        }
      }

      if (buntyFriend && !gameState.chaiTaken) {
        const distBunty = Math.hypot(playerState.x - buntyFriend.x, playerState.z - buntyFriend.z);
        if (distBunty <= 4.5 && !gameState.chaiQuestActive) {
          gameState.chaiQuestActive = true;
          showToast('Bunty: "Aaja CHAI & HUSH CAFETERIA (North-West)! Samosa boost milega!"', 'info', 4.2);
          return;
        }
        const distCafe = Math.hypot(playerState.x - (-34), playerState.z - (-13.5));
        if (distCafe <= 5.5) {
          activateChaiBoost();
          return;
        }
      }

      if (!gameState.level1Cleared) {
        showToast('Walk near a green [E] CHAI BELL crate outside Gate 1 or Gate 2!', 'info', 2.4);
      } else {
        showToast('Head to Block C (East-Center) and climb to Room C-404 on Floor 4!', 'info', 2.4);
      }
    }

    function resetPlayerToGate(fullReplay = true) {
      playerState.x = SPAWN.x;
      playerState.y = 0;
      playerState.z = SPAWN.z;
      playerState.vy = 0;
      playerState.onGround = true;
      playerState.yaw = SPAWN.yaw;
      playerState.speed = 0;
      camState.yaw = -Math.PI / 2;
      camState.pitch = 0.27;
      camState.distance = 13.5;
      const horiz = Math.cos(camState.pitch) * camState.distance;
      camState.pos.set(
        playerState.x + Math.sin(camState.yaw) * horiz,
        1.4 + Math.sin(camState.pitch) * camState.distance,
        playerState.z + Math.cos(camState.yaw) * horiz
      );
      camState.lookAt.set(playerState.x, 1.45, playerState.z);

      if (fullReplay) {
        gameState.timeLeft = 300;
        gameState.attendance = 74.0;
        gameState.attendanceText = 'Attendance 74%';
        gameState.attendanceSafe = false;
        gameState.suspicion = 0;
        gameState.level = 1;
        gameState.level1Cleared = false;
        gameState.level2Cleared = false;
        gameState.gameOver = false;
        gameState.won = false;
        gameState.chaiBoostTimer = 0;
        gameState.chaiOffered = false;
        gameState.chaiTaken = false;
        gameState.chaiQuestActive = false;
        gameState.bellsUsed = 0;
        gameState.caughtCount = 0;
        gameState.objectiveText = 'Lv 1: Sneak past Gate Guard (No ID!)';
        gameState.objectiveClear = false;
        setBoomOpen(false);
        showToast('New Run: 5 mins to reach Room C-404! Wait behind barriers or ring [E] Chai Bell!', 'info', 3.4);
      }
      emitHudSnapshot(true);
    }

    // Input state + listeners (cleaned up cleanly on unmount!)
    const keys = new Set();
    let touchMoveX = 0;
    let touchMoveY = 0;
    let touchSprint = false;
    let jumpQueued = false;

    const handleKeyDown = (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      keys.add(code);
      if (code === 'Space') jumpQueued = true;
      if (code === 'KeyE') triggerInteract();
      if (code === 'KeyR') resetPlayerToGate(true);
    };

    const handleKeyUp = (e) => {
      keys.delete(e.code);
    };

    const handlePointerDown = (e) => {
      camState.dragging = true;
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
    };

    const handlePointerMove = (e) => {
      if (!camState.dragging) return;
      const dx = e.clientX - camState.lastX;
      const dy = e.clientY - camState.lastY;
      camState.lastX = e.clientX;
      camState.lastY = e.clientY;
      camState.yaw -= dx * 0.0065;
      camState.pitch = THREE.MathUtils.clamp(camState.pitch + dy * 0.0055, 0.12, 1.15);
    };

    const handlePointerUp = () => {
      camState.dragging = false;
    };

    const handleWheel = (e) => {
      e.preventDefault();
      camState.distance = THREE.MathUtils.clamp(camState.distance + e.deltaY * 0.01, 5.5, 22);
    };

    const handleResize = () => {
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(pr);
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.setPixelRatio(pr);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('resize', handleResize);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('wheel', handleWheel, { passive: false });

    function updateGuardsAndLevel1(dt, elapsed) {
      if (gameState.gameOver) return;

      if (gameState.toastTimer > 0) {
        gameState.toastTimer -= dt;
        if (gameState.toastTimer <= 0) {
          gameState.toastVisible = false;
        }
      }

      if (gameState.caughtCooldown > 0) gameState.caughtCooldown -= dt;
      if (gameState.bumpCooldown > 0) gameState.bumpCooldown -= dt;
      if (gameState.wrongDoorCooldown > 0) gameState.wrongDoorCooldown -= dt;
      if (gameState.chaiBoostTimer > 0) {
        gameState.chaiBoostTimer = Math.max(0, gameState.chaiBoostTimer - dt);
      }

      if (gameState.timeLeft > 0) {
        gameState.timeLeft = Math.max(0, gameState.timeLeft - dt);
      }
      if (gameState.timeLeft <= 0) {
        finishGame(false);
        return;
      }

      let nearBell = false;
      for (const bell of distractBells) {
        if (bell.cooldown > 0) bell.cooldown = Math.max(0, bell.cooldown - dt);
        const s = 1 + Math.sin(elapsed * 4.5) * 0.1;
        bell.ring.scale.set(s, s, 1);
        if (!gameState.level1Cleared && Math.hypot(playerState.x - bell.x, playerState.z - bell.z) < 3.4) {
          nearBell = true;
        }
      }

      let maxGuardSeen = false;
      for (const guard of guards) {
        if (guard.distractedTimer > 0) {
          guard.distractedTimer -= dt;
          guard.yaw = lerpAngle(guard.yaw, guard.distractTargetYaw, 1 - Math.exp(-8 * dt));
        } else {
          guard.cycleTimer += dt;
          const phase = guard.cycleTimer % 8.4;
          guard.lookingAway = phase > 4.6;

          if (!guard.lookingAway) {
            guard.z += guard.patrolDir * guard.speed * dt;
            if (guard.z >= guard.zMax) {
              guard.z = guard.zMax;
              guard.patrolDir = -1;
            } else if (guard.z <= guard.zMin) {
              guard.z = guard.zMin;
              guard.patrolDir = 1;
            }
          }
          const targetYaw = guard.lookingAway ? guard.lookAwayYaw : guard.homeYaw;
          guard.yaw = lerpAngle(guard.yaw, targetYaw, 1 - Math.exp(-5 * dt));
        }

        guard.mesh.root.position.set(guard.x, 0, guard.z);
        guard.mesh.root.rotation.y = guard.yaw;
        guard.mesh.badge.rotation.y = camState.yaw - guard.yaw;

        const isMoving = guard.distractedTimer <= 0 && !guard.lookingAway;
        if (isMoving) {
          const sw = Math.sin(elapsed * 6.5) * 0.42;
          guard.mesh.leftLeg.rotation.x = sw;
          guard.mesh.rightLeg.rotation.x = -sw;
          guard.mesh.leftArm.rotation.x = -sw * 0.6;
          guard.mesh.rightArm.rotation.x = sw * 0.6;
        } else {
          guard.mesh.leftLeg.rotation.x = 0;
          guard.mesh.rightLeg.rotation.x = 0;
        }

        let seesPlayer = false;
        if (!gameState.level1Cleared && gameState.caughtCooldown <= 0) {
          const dx = playerState.x - guard.x;
          const dz = playerState.z - guard.z;
          const dist = Math.hypot(dx, dz);
          if (dist < guard.range && dist > 0.1) {
            const fwdX = Math.sin(guard.yaw);
            const fwdZ = Math.cos(guard.yaw);
            const dot = (dx * fwdX + dz * fwdZ) / dist;
            if (dot >= guard.fovCos && !physics.lineBlockedByCover(guard.x, guard.z, playerState.x, playerState.z)) {
              seesPlayer = true;
            }
          }
        }

        if (seesPlayer) maxGuardSeen = true;

        if (seesPlayer) {
          guard.mesh.coneMat.color.setHex(0xe04f33);
          guard.mesh.coneMat.opacity = 0.45;
        } else if (guard.distractedTimer > 0 || guard.lookingAway) {
          guard.mesh.coneMat.color.setHex(0x6bd46b);
          guard.mesh.coneMat.opacity = 0.18;
        } else {
          guard.mesh.coneMat.color.setHex(0xf5b942);
          guard.mesh.coneMat.opacity = 0.28;
        }
      }

      if (!gameState.level1Cleared) {
        if (maxGuardSeen) {
          gameState.suspicion = Math.min(100, gameState.suspicion + dt * 165);
        } else {
          gameState.suspicion = Math.max(0, gameState.suspicion - dt * 95);
        }
        gameState.suspicionText = maxGuardSeen
          ? 'GUARD WATCHING! Duck behind red barrier!'
          : 'Escaping sight...';

        if (gameState.suspicion >= 100) {
          gameState.suspicion = 0;
          gameState.caughtCooldown = 1.6;
          gameState.caughtCount += 1;
          gameState.timeLeft = Math.max(0, gameState.timeLeft - 10);
          resetPlayerToGate(false);
          showToast('Guard: "OYE! ID CARD DIKHAO!" (-10s) Hide behind red barriers or ring [E] Chai Bell!', 'danger', 4.2);
          return;
        }

        if (nearBell && gameState.toastTimer <= 0.1) {
          showToast('Press [E] (or tap ACT) to distract the Guard!', 'info', 1.2);
        }

        if (playerState.x >= -121.5 && gameState.suspicion < 95) {
          gameState.level1Cleared = true;
          gameState.level = 2;
          gameState.attendance = 74.3;
          gameState.attendanceText = 'Attendance 74.3%';
          gameState.suspicion = 0;
          setBoomOpen(true);
          gameState.objectiveText = 'Lv 2: Cross campus to Block C!';
          showToast('LEVEL 1 CLEARED! Lv 2: Cross campus to Block C (East-Center) — watch out for Bunty!', 'success', 4.5);
        }
      }
    }

    function updatePeopleAndLevels23(dt, elapsed) {
      if (gameState.gameOver) return;

      for (const s of npcStudents) {
        const distSeg = Math.max(1, Math.hypot(s.bx - s.ax, s.bz - s.az));
        s.t += s.dir * (s.speed / distSeg) * dt;
        if (s.t >= 1) {
          s.t = 1;
          s.dir = -1;
        } else if (s.t <= 0) {
          s.t = 0;
          s.dir = 1;
        }
        s.x = THREE.MathUtils.lerp(s.ax, s.bx, s.t);
        s.z = THREE.MathUtils.lerp(s.az, s.bz, s.t);
        const yaw = Math.atan2((s.bx - s.ax) * s.dir, (s.bz - s.az) * s.dir);

        s.mesh.root.position.set(s.x, s.y, s.z);
        s.mesh.root.rotation.y = yaw;
        const sw = Math.sin(elapsed * 7.2 + s.ax) * 0.5;
        s.mesh.leftLeg.rotation.x = sw;
        s.mesh.rightLeg.rotation.x = -sw;
        s.mesh.leftArm.rotation.x = -sw * 0.7;
        s.mesh.rightArm.rotation.x = sw * 0.7;

        if (Math.abs(playerState.y - s.y) < 1.2) {
          const dx = playerState.x - s.x;
          const dz = playerState.z - s.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.92 && d > 0.01) {
            const push = (0.92 - d) * 0.65;
            const nx = playerState.x + (dx / d) * push;
            const nz = playerState.z + (dz / d) * push;
            if (!physics.hitsAnyCollider(nx, playerState.z, playerState.y, playerState.radius)) playerState.x = nx;
            if (!physics.hitsAnyCollider(playerState.x, nz, playerState.y, playerState.radius)) playerState.z = nz;
            if (gameState.bumpCooldown <= 0) {
              gameState.bumpCooldown = 2.5;
              showToast(s.line, 'info', 2.2);
            }
          }
        }
      }

      if (buntyFriend) {
        buntyFriend.mesh.rightArm.rotation.x = -2.3 + Math.sin(elapsed * 6.5) * 0.45;
        buntyFriend.badge.rotation.y = camState.yaw - buntyFriend.mesh.root.rotation.y;
        const brScale = 1 + Math.sin(elapsed * 4.0) * 0.1;
        buntyFriend.ring.scale.set(brScale, brScale, 1);

        const distB = Math.hypot(playerState.x - buntyFriend.x, playerState.z - buntyFriend.z);
        if (distB < 5.0 && !gameState.chaiOffered && !gameState.chaiTaken && gameState.level >= 2) {
          gameState.chaiOffered = true;
          showToast('Bunty: "Oye class chhod — CHAL CANTEEN! Press [E] or visit Cafeteria for Speed Boost!"', 'info', 4.5);
        }
      }

      chaiCafeBeacon.visible = gameState.level >= 2 && !gameState.chaiTaken;
      chaiCafeBeacon.rotation.y = elapsed * 1.4;
      if (!gameState.chaiTaken && gameState.chaiQuestActive) {
        if (Math.hypot(playerState.x - (-34), playerState.z - (-13.5)) < 3.4) {
          activateChaiBoost();
        }
      }

      level2Beacon.visible = gameState.level === 2;
      level2Beacon.rotation.y = elapsed * 1.2;
      if (gameState.level === 2 && playerState.x >= 30.8 && playerState.x <= 65 && playerState.z >= 4 && playerState.z <= 40) {
        gameState.level = 3;
        gameState.level2Cleared = true;
        gameState.attendance = 74.6;
        gameState.attendanceText = 'Attendance 74.6%';
        gameState.objectiveText = 'Lv 3: Find C-404 (Floor 4, No Lift!)';
        showToast('LEVEL 2 CLEARED! Lift is broken! Climb South Stairs to Room C-404 on Floor 4!', 'success', 4.8);
      }

      level3Beacon.visible = gameState.level === 3;
      level3Beacon.rotation.y = elapsed * 1.8;
      if (profSharma) {
        profSharma.badge.rotation.y = camState.yaw - profSharma.mesh.root.rotation.y;
        profSharma.mesh.rightArm.rotation.x = -0.8 + Math.sin(elapsed * 5.0) * 0.25;
      }

      if (gameState.level === 3) {
        const curFloor = Math.max(0, Math.round((playerState.y - 0.75) / 3.3));
        gameState.objectiveText = `Lv 3: Room C-404 (Floor ${curFloor} / 4)`;

        if (curFloor !== 4 && playerState.x >= 61.5 && Math.abs(playerState.z - 22) < 2.8 && gameState.wrongDoorCooldown <= 0) {
          gameState.wrongDoorCooldown = 3.0;
          showToast(`Wrong Room (Floor ${curFloor})! Your class is Room C-404 on Floor 4!`, 'info', 2.8);
        }

        if (
          curFloor === 4 &&
          playerState.x >= 60.5 &&
          Math.abs(playerState.z - 22) <= 4.2 &&
          Math.abs(playerState.y - (0.75 + 4 * 3.3)) < 1.2
        ) {
          finishGame(true);
        }
      }
    }

    function updatePlayerAndCamera(dt, elapsed = 0) {
      let inputRight = touchMoveX;
      let inputForward = -touchMoveY;

      if (keys.has('KeyW') || keys.has('ArrowUp')) inputForward += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) inputForward -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) inputRight += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inputRight -= 1;

      if (gameState.gameOver) {
        inputForward = 0;
        inputRight = 0;
        jumpQueued = false;
      }

      const inputLen = Math.hypot(inputForward, inputRight);
      const isSprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchSprint;
      const boostMul = gameState.chaiBoostTimer > 0 ? 1.35 : 1.0;
      const targetSpeed = inputLen > 0.08 ? (isSprinting ? 13.5 : 7.5) * boostMul : 0;

      if (inputLen > 0.08) {
        const normF = inputForward / Math.max(1, inputLen);
        const normR = inputRight / Math.max(1, inputLen);

        const camFwdX = -Math.sin(camState.yaw);
        const camFwdZ = -Math.cos(camState.yaw);
        const camRightX = Math.cos(camState.yaw);
        const camRightZ = -Math.sin(camState.yaw);

        const moveX = camFwdX * normF + camRightX * normR;
        const moveZ = camFwdZ * normF + camRightZ * normR;
        const moveLen = Math.hypot(moveX, moveZ) || 1;
        const dirX = moveX / moveLen;
        const dirZ = moveZ / moveLen;

        playerState.speed = THREE.MathUtils.lerp(playerState.speed, targetSpeed, 1 - Math.exp(-12 * dt));
        const step = playerState.speed * dt;

        const nextX = THREE.MathUtils.clamp(playerState.x + dirX * step, -210, CAMPUS.maxX - 1);
        if (!physics.hitsAnyCollider(nextX, playerState.z, playerState.y, playerState.radius)) {
          playerState.x = nextX;
        }
        const nextZ = THREE.MathUtils.clamp(playerState.z + dirZ * step, -155, 155);
        if (!physics.hitsAnyCollider(playerState.x, nextZ, playerState.y, playerState.radius)) {
          playerState.z = nextZ;
        }

        const targetYaw = Math.atan2(dirX, dirZ);
        playerState.yaw = lerpAngle(playerState.yaw, targetYaw, 1 - Math.exp(-14 * dt));
      } else {
        playerState.speed = THREE.MathUtils.lerp(playerState.speed, 0, 1 - Math.exp(-14 * dt));
      }

      const floorY = physics.getSurfaceHeightAt(playerState.x, playerState.z, playerState.y);

      if (jumpQueued && playerState.onGround) {
        playerState.vy = 7.4;
        playerState.onGround = false;
      }
      jumpQueued = false;

      if (playerState.onGround) {
        if (playerState.y > floorY + 0.15) {
          playerState.onGround = false;
        } else {
          playerState.y = floorY;
        }
      }

      if (!playerState.onGround) {
        playerState.vy -= 21 * dt;
        playerState.y += playerState.vy * dt;
        if (playerState.y <= floorY) {
          if (playerState.vy < -3.5) {
            spawnDustPuff(fxState.footstepSystem, playerState.x, floorY, playerState.z, 5);
          }
          playerState.y = floorY;
          playerState.vy = 0;
          playerState.onGround = true;
        }
      }

      player.root.position.set(playerState.x, playerState.y, playerState.z);
      player.root.rotation.y = playerState.yaw;

      const heightAboveFloor = Math.max(0, playerState.y - floorY);
      player.body.position.y = 0;
      const shadowScale = THREE.MathUtils.clamp(1 - heightAboveFloor * 0.28, 0.45, 1);
      player.blobShadow.scale.set(shadowScale, shadowScale, 1);
      player.blobShadow.position.y = floorY - playerState.y + 0.04;

      if (playerState.speed > 0.4 && playerState.onGround) {
        playerState.walkCycle += dt * playerState.speed * 1.65;
        const swing = Math.sin(playerState.walkCycle) * (isSprinting ? 0.78 : 0.55);
        player.leftLeg.rotation.x = swing;
        player.rightLeg.rotation.x = -swing;
        player.leftArm.rotation.x = -swing * 0.85;
        player.rightArm.rotation.x = swing * 0.85;
        player.body.position.y = Math.abs(Math.cos(playerState.walkCycle)) * 0.06;
        if (isSprinting && Math.random() < dt * 16) {
          spawnDustPuff(fxState.footstepSystem, playerState.x, floorY, playerState.z, 1);
        }
      } else {
        const settle = 1 - Math.exp(-12 * dt);
        player.leftLeg.rotation.x = THREE.MathUtils.lerp(player.leftLeg.rotation.x, 0, settle);
        player.rightLeg.rotation.x = THREE.MathUtils.lerp(player.rightLeg.rotation.x, 0, settle);
        player.leftArm.rotation.x = THREE.MathUtils.lerp(player.leftArm.rotation.x, 0, settle);
        player.rightArm.rotation.x = THREE.MathUtils.lerp(player.rightArm.rotation.x, 0, settle);
      }

      const sunDrift = Math.sin(elapsed * 0.08) * 18;
      const texelSize = (shadowHalf * 2) / 2048;
      const sx = Math.round(playerState.x / texelSize) * texelSize;
      const sz = Math.round(playerState.z / texelSize) * texelSize;
      sunLight.position.set(sx - 68 + sunDrift, 78 - Math.abs(sunDrift) * 0.35, sz + 62 - sunDrift * 0.45);
      sunLight.target.position.set(sx, playerState.y, sz);

      const insideC = playerState.x >= 30 && playerState.x <= 66 && playerState.z >= 3 && playerState.z <= 41;
      const effDist = insideC ? Math.min(camState.distance, 4.8) : camState.distance;
      const effPitch = insideC ? Math.min(camState.pitch, 0.28) : camState.pitch;

      const horizDist = Math.cos(effPitch) * effDist;
      const rawCamPos = new THREE.Vector3(
        playerState.x + Math.sin(camState.yaw) * horizDist,
        Math.max(playerState.y + 1.1, playerState.y + 1.45 + Math.sin(effPitch) * effDist),
        playerState.z + Math.cos(camState.yaw) * horizDist
      );
      const desiredLookAt = new THREE.Vector3(playerState.x, playerState.y + 1.45, playerState.z);
      const desiredCamPos = physics.clampCameraAgainstWalls(desiredLookAt, rawCamPos);

      const camSmooth = 1 - Math.exp(-10 * dt);
      camState.pos.lerp(desiredCamPos, camSmooth);
      camState.lookAt.lerp(desiredLookAt, camSmooth);
      camera.position.copy(camState.pos);
      camera.lookAt(camState.lookAt);
    }

    const miniCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;
    let lastTime = performance.now();
    const startClock = lastTime;

    showToast('Level 1: Sneak past Gate Guard! Hide behind red barriers or ring [E] Chai Bell.', 'info', 4.5);
    emitHudSnapshot(true);
    onReady?.();

    renderer.setAnimationLoop((now) => {
      if (destroyed) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      const elapsed = (now - startClock) / 1000;
      lastTime = now;

      updatePlayerAndCamera(dt, elapsed);
      updateGuardsAndLevel1(dt, elapsed);
      updatePeopleAndLevels23(dt, elapsed);
      updateParticles(fxState, playerState, dt, elapsed);

      for (const prop of animatedProps) {
        if (prop.type === 'tree') {
          prop.mesh.rotation.z = Math.sin(elapsed * 1.6 + prop.phase) * 0.045;
          prop.mesh.rotation.x = Math.cos(elapsed * 1.2 + prop.phase) * 0.035;
        } else if (prop.type === 'flag') {
          prop.mesh.rotation.y = Math.sin(elapsed * 4.5 + prop.phase) * 0.25;
        }
      }

      drawMiniMap({ miniCanvas: minimapCanvas, miniCtx, guards, buntyFriend, gameState, playerState });

      for (const r of reflectors) {
        const dist = Math.hypot(playerState.x - r.x, playerState.z - r.z);
        r.mesh.visible = fxUltra && dist < 85;
      }

      emitHudSnapshot(false);

      if (fxUltra) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    });

    return {
      resetRun() {
        resetPlayerToGate(true);
      },
      toggleFxUltra() {
        fxUltra = !fxUltra;
        for (const r of reflectors) r.mesh.visible = fxUltra;
        for (const m of volumetricMists) m.mesh.visible = fxUltra;
        if (fxState.dustPoints) fxState.dustPoints.visible = fxUltra;
        emitHudSnapshot(true);
        return fxUltra;
      },
      triggerInteract,
      setTouchInput(x, y) {
        touchMoveX = x;
        touchMoveY = y;
      },
      setTouchSprint(active) {
        touchSprint = active;
      },
      queueJump() {
        jumpQueued = true;
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerUp);
        window.removeEventListener('resize', handleResize);
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('wheel', handleWheel);

        renderer.setAnimationLoop(null);
        for (const r of reflectors) {
          r.mesh.dispose?.();
        }
        scene.traverse((obj) => {
          obj.geometry?.dispose?.();
          const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
          for (const m of mats) {
            m.map?.dispose?.();
            m.bumpMap?.dispose?.();
            m.roughnessMap?.dispose?.();
            m.dispose?.();
          }
        });
        hdriEnvMap?.dispose?.();
        composer?.dispose?.();
        renderer?.dispose?.();
      }
    };
  } catch (err) {
    onError?.(err);
    return {
      resetRun() {},
      toggleFxUltra() {
        return true;
      },
      triggerInteract() {},
      setTouchInput() {},
      setTouchSprint() {},
      queueJump() {},
      destroy() {
        destroyed = true;
        renderer?.setAnimationLoop?.(null);
        composer?.dispose?.();
        renderer?.dispose?.();
      }
    };
  }
}
