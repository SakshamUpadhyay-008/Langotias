import * as THREE from 'three';
import { makeBox, makeCanvasTexture, createSignBannerMesh } from './texturesAndMaterials.js';

// Shared helper to build an arm or leg anchored at a joint pivot (hip/shoulder)
function createPivotedLimb(w, h, d, mat, x, y, offY) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.add(makeBox(w, h, d, mat, 0, offY, 0));
  return pivot;
}

// Shortest angle turn helper so characters never spin 350 degrees the long way
export function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

/*
  PLAYER CHARACTER (Stylized 3D College Student with Backpack & Expired ID Card)
  We assemble the student inside a Group so rotating the Group turns every
  body part together, while arm/leg sub-groups swing at shoulder & hip joints!
*/
export function createPlayerStudent() {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a17c, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.9 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x254d8f, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.8 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2c3645, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xd94b34, roughness: 0.75 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.8 });
  const lanyardMat = new THREE.MeshStandardMaterial({ color: 0xe03d2c, roughness: 0.5 });

  // Ground contact shadow blob right under the shoes
  const blobShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
  );
  blobShadow.rotation.x = -Math.PI / 2;
  blobShadow.position.y = 0.04;
  root.add(blobShadow);

  const body = new THREE.Group();
  root.add(body);

  // Torso (inner white tee + open varsity jacket)
  body.add(makeBox(0.5, 0.62, 0.28, jacketMat, 0, 1.08, 0));
  body.add(makeBox(0.24, 0.58, 0.295, shirtMat, 0, 1.08, 0));

  // Parody EXPIRED ID card & red lanyard hanging down chest (+Z forward)
  const idTex = makeCanvasTexture(128, 160, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c23426';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANGOTIAS', w / 2, 22);
    ctx.fillStyle = '#d3b896';
    ctx.fillRect(36, 46, 56, 56);
    ctx.fillStyle = '#e04f33';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('EXPIRED', w / 2, 132);
  });
  const idCardMatTex = new THREE.MeshStandardMaterial({ map: idTex, roughness: 0.35 });
  body.add(makeBox(0.05, 0.34, 0.02, lanyardMat, 0, 1.18, 0.155));
  body.add(makeBox(0.16, 0.22, 0.025, idCardMatTex, 0, 0.98, 0.16));

  // Backpack on back (-Z)
  body.add(makeBox(0.42, 0.5, 0.22, bagMat, 0, 1.1, -0.23));
  body.add(makeBox(0.36, 0.2, 0.06, strapMat, 0, 0.98, -0.34));

  // Head & hair
  body.add(makeBox(0.34, 0.36, 0.34, skinMat, 0, 1.59, 0));
  body.add(makeBox(0.36, 0.13, 0.37, hairMat, 0, 1.75, -0.01));
  body.add(makeBox(0.36, 0.22, 0.1, hairMat, 0, 1.62, -0.14));
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x161616 });
  body.add(makeBox(0.045, 0.045, 0.02, eyeMat, -0.075, 1.6, 0.175, false, false));
  body.add(makeBox(0.045, 0.045, 0.02, eyeMat, 0.075, 1.6, 0.175, false, false));

  // Hinged Legs (pivot at hip y = 0.78)
  function makeLeg(xOffset) {
    const pivot = createPivotedLimb(0.19, 0.66, 0.21, jeansMat, xOffset, 0.78, -0.33);
    pivot.add(makeBox(0.2, 0.12, 0.28, shoeMat, 0, -0.72, 0.03));
    return pivot;
  }
  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);
  body.add(leftLeg, rightLeg);

  // Hinged Arms (pivot at shoulder y = 1.34)
  function makeArm(xOffset) {
    const pivot = createPivotedLimb(0.15, 0.44, 0.17, jacketMat, xOffset, 1.34, -0.22);
    pivot.add(makeBox(0.13, 0.14, 0.14, skinMat, 0, -0.5, 0));
    return pivot;
  }
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);
  body.add(leftArm, rightArm);

  return { root, body, blobShadow, leftLeg, rightLeg, leftArm, rightArm };
}

export function createGuardMesh(name) {
  const root = new THREE.Group();
  const khakiMat = new THREE.MeshStandardMaterial({ color: 0x9b8658, roughness: 0.78 });
  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1d2633, roughness: 0.6 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc98f6b, roughness: 0.75 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x261d17, roughness: 0.5 });

  const body = new THREE.Group();
  root.add(body);

  body.add(makeBox(0.56, 0.68, 0.32, khakiMat, 0, 1.12, 0));
  body.add(makeBox(0.58, 0.08, 0.34, beltMat, 0, 0.85, 0));
  body.add(makeBox(0.35, 0.35, 0.35, skinMat, 0, 1.66, 0));
  body.add(makeBox(0.38, 0.14, 0.38, darkCapMat, 0, 1.86, 0));
  body.add(makeBox(0.36, 0.04, 0.18, darkCapMat, 0, 1.8, 0.18));
  body.add(makeBox(0.18, 0.04, 0.03, beltMat, 0, 1.58, 0.18));

  const leftLeg = createPivotedLimb(0.2, 0.78, 0.22, khakiMat, -0.14, 0.78, -0.39);
  const rightLeg = createPivotedLimb(0.2, 0.78, 0.22, khakiMat, 0.14, 0.78, -0.39);
  const leftArm = createPivotedLimb(0.16, 0.54, 0.16, khakiMat, -0.37, 1.4, -0.27);
  const rightArm = createPivotedLimb(0.16, 0.54, 0.16, khakiMat, 0.37, 1.4, -0.27);
  rightArm.add(makeBox(0.06, 0.06, 0.48, beltMat, 0, -0.5, 0.2));
  body.add(leftLeg, rightLeg, leftArm, rightArm);

  // Ground Vision Cone (+Z forward fan in local space!)
  const fovRad = THREE.MathUtils.degToRad(66);
  const coneRange = 14.5;
  const coneGeo = new THREE.CircleGeometry(coneRange, 28, Math.PI / 2 - fovRad / 2, fovRad);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf5b942,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.rotation.x = Math.PI / 2;
  coneMesh.position.y = 0.06;
  root.add(coneMesh);

  const badge = createSignBannerMesh(`${name}: CHECKING ID`, 2.6, 0.48, '#181a1f', '#ffd84d', true);
  badge.position.set(0, 2.35, 0);
  root.add(badge);

  return { root, leftLeg, rightLeg, leftArm, rightArm, coneMesh, coneMat, badge };
}

export function createNPCPerson(shirtColor, bagColor, hasID = true, isTeacher = false) {
  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd59b75, roughness: 0.75 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isTeacher ? 0x62666e : 0x1b1917, roughness: 0.9 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: isTeacher ? 0x262930 : 0x334155, roughness: 0.85 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
  const bagMat = new THREE.MeshStandardMaterial({ color: bagColor, roughness: 0.78 });

  const body = new THREE.Group();
  root.add(body);

  body.add(makeBox(0.48, 0.62, 0.27, shirtMat, 0, 1.08, 0));
  body.add(makeBox(0.33, 0.35, 0.33, skinMat, 0, 1.59, 0));
  body.add(makeBox(0.35, 0.13, 0.36, hairMat, 0, 1.75, -0.01));
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x141414 });
  body.add(makeBox(0.04, 0.04, 0.02, eyeMat, -0.07, 1.6, 0.17, false, false));
  body.add(makeBox(0.04, 0.04, 0.02, eyeMat, 0.07, 1.6, 0.17, false, false));

  if (hasID) {
    body.add(makeBox(0.045, 0.32, 0.02, new THREE.MeshStandardMaterial({ color: 0xe03d2c }), 0, 1.18, 0.145));
    body.add(makeBox(0.14, 0.19, 0.025, new THREE.MeshStandardMaterial({ color: 0xffffff }), 0, 0.99, 0.15));
  }

  if (!isTeacher) {
    body.add(makeBox(0.38, 0.46, 0.2, bagMat, 0, 1.09, -0.22));
  } else {
    body.add(makeBox(0.28, 0.06, 0.03, new THREE.MeshStandardMaterial({ color: 0x151515 }), 0, 1.61, 0.18));
    body.add(makeBox(0.3, 0.04, 0.36, new THREE.MeshStandardMaterial({ color: 0x992b22 }), 0.36, 1.05, 0.22));
  }

  const leftLeg = createPivotedLimb(0.18, 0.72, 0.2, pantsMat, -0.12, 0.76, -0.36);
  const rightLeg = createPivotedLimb(0.18, 0.72, 0.2, pantsMat, 0.12, 0.76, -0.36);
  leftLeg.add(makeBox(0.19, 0.11, 0.25, shoeMat, 0, -0.7, 0.03));
  rightLeg.add(makeBox(0.19, 0.11, 0.25, shoeMat, 0, -0.7, 0.03));

  const leftArm = createPivotedLimb(0.14, 0.52, 0.15, shirtMat, -0.32, 1.34, -0.25);
  const rightArm = createPivotedLimb(0.14, 0.52, 0.15, shirtMat, 0.32, 1.34, -0.25);
  body.add(leftLeg, rightLeg, leftArm, rightArm);

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}
