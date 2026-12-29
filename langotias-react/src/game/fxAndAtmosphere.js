import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { makeBox, makeCanvasTexture } from './texturesAndMaterials.js';

export function buildPlanarReflections({ scene, campus, materials }) {
  const reflectors = [];

  /*
    4) PLANAR REFLECTION (Reflector)
    -------------------------------------------------------------------------
    A Reflector sets up a secret second mirror camera flipped upside-down
    underneath the water/stone floor so the Gate, buildings, sky, and
    student reflect crisply in real time!
  */
  const gatePuddle = new Reflector(new THREE.PlaneGeometry(10.5, 6.2), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x6c808b,
    multisample: 0
  });
  gatePuddle.rotation.x = -Math.PI / 2;
  gatePuddle.position.set(-124, 0.036, campus.mainGateZ);
  scene.add(gatePuddle);
  reflectors.push({ mesh: gatePuddle, x: -124, z: campus.mainGateZ });

  const poolBorder = makeBox(12.4, 0.22, 12.4, materials.matSandstone, -73, 0.08, 70, true, false);
  scene.add(poolBorder);

  const plazaPool = new Reflector(new THREE.PlaneGeometry(11.4, 11.4), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: 0x5c8094,
    multisample: 0
  });
  plazaPool.rotation.x = -Math.PI / 2;
  plazaPool.position.set(-73, 0.205, 70);
  scene.add(plazaPool);
  reflectors.push({ mesh: plazaPool, x: -73, z: 70 });

  return reflectors;
}

export function buildVolumetricAtmosphere({ scene, campus }) {
  const volumetricMists = [];

  /*
    5) VOLUMETRIC FOG & SUNBEAMS
    -------------------------------------------------------------------------
    Alongside exponential air fog (`FogExp2`), these glowing volumetric
    light cones fade gently at their edges using a Fresnel shader so
    sunlight visibly streams through Main Gate, Gate 2, and Block C!
  */
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffe7b8) },
      uOpacity: { value: 0.14 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 n = normalize(vNormalView);
        vec3 v = normalize(vViewPos);
        float fresnel = pow(abs(dot(n, v)), 1.75);
        float vertFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float alpha = fresnel * vertFade * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const shaftGeo = new THREE.CylinderGeometry(3.2, 8.8, 30, 24, 1, true);
  const shaftSpots = [
    { x: -127, y: 12.5, z: campus.mainGateZ },
    { x: -127, y: 12.5, z: campus.gate2Z },
    { x: 15, y: 13.5, z: campus.roundaboutZ },
    { x: 26, y: 13.5, z: 22 }
  ];
  for (const spot of shaftSpots) {
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.set(spot.x, spot.y, spot.z);
    shaft.rotation.z = -0.42;
    shaft.rotation.x = 0.26;
    scene.add(shaft);
    volumetricMists.push({ mesh: shaft, type: 'shaft' });
  }

  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xe6eff5) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 4.0;
        float w = sin(p.x + uTime * 0.28) * cos(p.y - uTime * 0.22);
        float w2 = sin(p.x * 2.1 - uTime * 0.18 + p.y * 1.4);
        float density = (w * 0.5 + w2 * 0.5) * 0.5 + 0.5;
        float edge = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x)
                   * smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        gl_FragColor = vec4(uColor, density * edge * 0.13);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const mistAreas = [
    { x: -65, z: -30, w: 95, d: 90, y: 0.45 },
    { x: -165, z: 20, w: 45, d: 180, y: 0.55 },
    { x: 90, z: -20, w: 65, d: 85, y: 0.4 }
  ];
  for (const m of mistAreas) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.d), mistMat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(m.x, m.y, m.z);
    scene.add(plane);
    volumetricMists.push({ mesh: plane, type: 'mist', mat: mistMat });
  }

  return volumetricMists;
}

export function buildParticleSystem({ scene, campus }) {
  /*
    6) PARTICLE SYSTEM (Sunlit Dust Motes + Sprint Dust Puffs)
    -------------------------------------------------------------------------
    Instead of creating 400 heavy 3D spheres, `THREE.Points` draws hundreds
    of tiny glowing circles in ONE fast GPU draw call!
  */
  const spriteTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255, 248, 224, 1)');
    grad.addColorStop(0.45, 'rgba(255, 232, 180, 0.55)');
    grad.addColorStop(1, 'rgba(255, 232, 180, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  const count = 420;
  const dustPositions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    dustPositions[i * 3] = -148 + (Math.random() - 0.5) * 54;
    dustPositions[i * 3 + 1] = 0.4 + Math.random() * 14;
    dustPositions[i * 3 + 2] = campus.mainGateZ + (Math.random() - 0.5) * 54;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    map: spriteTex,
    size: 0.34,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);

  const puffCount = 64;
  const puffPos = new Float32Array(puffCount * 3);
  const puffVel = new Float32Array(puffCount * 3);
  const puffLife = new Float32Array(puffCount);
  for (let i = 0; i < puffCount; i++) {
    puffPos[i * 3 + 1] = -999;
    puffLife[i] = 0;
  }
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const puffPoints = new THREE.Points(
    puffGeo,
    new THREE.PointsMaterial({
      map: spriteTex,
      color: 0xdccbb0,
      size: 0.55,
      transparent: true,
      opacity: 0.5,
      depthWrite: false
    })
  );
  puffPoints.frustumCulled = false;
  scene.add(puffPoints);

  const footstepSystem = {
    geo: puffGeo,
    pos: puffPos,
    vel: puffVel,
    life: puffLife,
    cursor: 0,
    count: puffCount
  };

  return { dustPoints, dustPositions, footstepSystem };
}

export function spawnDustPuff(footstepSystem, x, y, z, amount = 1) {
  if (!footstepSystem) return;
  for (let a = 0; a < amount; a++) {
    const i = footstepSystem.cursor;
    footstepSystem.cursor = (footstepSystem.cursor + 1) % footstepSystem.count;
    footstepSystem.pos[i * 3] = x + (Math.random() - 0.5) * 0.45;
    footstepSystem.pos[i * 3 + 1] = y + 0.14;
    footstepSystem.pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
    footstepSystem.vel[i * 3] = (Math.random() - 0.5) * 0.9;
    footstepSystem.vel[i * 3 + 1] = 0.7 + Math.random() * 0.8;
    footstepSystem.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    footstepSystem.life[i] = 0.55;
  }
  footstepSystem.geo.attributes.position.needsUpdate = true;
}

export function updateParticles({ dustPoints, dustPositions, footstepSystem, volumetricMists }, playerState, dt, elapsed) {
  if (dustPoints && dustPositions) {
    const halfBox = 27;
    for (let i = 0; i < dustPositions.length; i += 3) {
      dustPositions[i] += Math.sin(elapsed * 0.7 + i) * 0.25 * dt;
      dustPositions[i + 1] += Math.cos(elapsed * 0.5 + i * 0.3) * 0.15 * dt;
      dustPositions[i + 2] += Math.cos(elapsed * 0.6 + i) * 0.2 * dt;

      if (dustPositions[i] < playerState.x - halfBox) dustPositions[i] += halfBox * 2;
      if (dustPositions[i] > playerState.x + halfBox) dustPositions[i] -= halfBox * 2;
      if (dustPositions[i + 2] < playerState.z - halfBox) dustPositions[i + 2] += halfBox * 2;
      if (dustPositions[i + 2] > playerState.z + halfBox) dustPositions[i + 2] -= halfBox * 2;
    }
    dustPoints.geometry.attributes.position.needsUpdate = true;
  }

  if (footstepSystem) {
    let dirty = false;
    for (let i = 0; i < footstepSystem.count; i++) {
      if (footstepSystem.life[i] > 0) {
        footstepSystem.life[i] -= dt;
        footstepSystem.pos[i * 3] += footstepSystem.vel[i * 3] * dt;
        footstepSystem.pos[i * 3 + 1] += footstepSystem.vel[i * 3 + 1] * dt;
        footstepSystem.pos[i * 3 + 2] += footstepSystem.vel[i * 3 + 2] * dt;
        if (footstepSystem.life[i] <= 0) {
          footstepSystem.pos[i * 3 + 1] = -999;
        }
        dirty = true;
      }
    }
    if (dirty) footstepSystem.geo.attributes.position.needsUpdate = true;
  }

  for (const m of volumetricMists) {
    if (m.type === 'mist' && m.mat) {
      m.mat.uniforms.uTime.value = elapsed;
    }
  }
}
