import * as THREE from 'three';

/*
  =============================================================================
  1. CAMPUS LAYOUT BLUEPRINT & PHYSICS HELPERS
  -----------------------------------------------------------------------------
  Scale rule for the whole game:
    1 unit in Three.js = 1 meter in real life!
  Compass rule (like laying a printed map flat on your desk):
    -X = West  (Yamuna Expressway & Main Gates face West!)
    +X = East  (C Block & Sports Grounds go East!)
    -Z = North (Boys Hostel, Mess & Agriculture Farm go North!)
    +Z = South (Main South Road & Block A/B sit on the South side!)
    +Y = Up    (Skyward!)
  =============================================================================
*/

export const CAMPUS = {
  width: 270,       // East-West span inside walls: x from -132 to +138
  depth: 285,       // North-South span inside walls: z from -145 to +140
  minX: -132,
  maxX: 138,
  minZ: -145,
  maxZ: 140,
  mainGateZ: 105,   // SW Main Gate (Gate 1)
  gate2Z: 35,       // West Gate 2 (beside ATM & New Block)
  spineRoadX: 15,   // Central North-South road inside campus
  roundaboutZ: 5,   // Circular roundabout center
  eastRoadX: 80,    // Road separating Block C from Sports Complex
  pads: [
    { id: 'NEW', name: 'New Block / AI&DS', x: -98, z: 58, w: 30, d: 44, color: '#d8c5aa', zone: 'New Block (AI & DS)' },
    { id: 'A', name: 'Block A', x: -48, z: 72, w: 32, d: 34, color: '#cfa984', zone: 'Block A Courtyard' },
    { id: 'B', name: 'Block B + Hospitality', x: -9, z: 72, w: 32, d: 34, color: '#cfa984', zone: 'Block B / Library Wing' },
    { id: 'C', name: 'Block C (CSE)', x: 48, z: 22, w: 36, d: 38, color: '#d4b494', zone: 'Block C (CSE)' },
    { id: 'CAFE', name: 'Chai & Hush Cafe', x: -34, z: -22, w: 20, d: 14, color: '#d6684f', zone: 'Campus Cafeteria' },
    { id: 'HOSTEL', name: 'Boys Hostel', x: -10, z: -55, w: 32, d: 36, color: '#d8c8b4', zone: 'Boys Hostel' },
    { id: 'MESS', name: 'Hostel Mess', x: -10, z: -102, w: 32, d: 22, color: '#b85a46', zone: 'Hostel Mess' },
    { id: 'GHOSTEL', mini: 'G-HST', name: 'Girls Hostel', x: 40, z: -104, w: 28, d: 24, color: '#dccab6', zone: 'Girls Hostel' },
    { id: 'AGRI', mini: 'AGRI', name: 'Agri Dept & Farm', x: -58, z: -110, w: 32, d: 34, color: '#859c5b', zone: 'Agriculture Dept' },
    { id: 'CONST', mini: 'CONST', name: 'Under Construction', x: 56, z: 72, w: 24, d: 24, color: '#8b8f96', zone: 'Construction Site' },
    { id: 'SPORTS', name: 'Courts & Sports Turf', x: 109, z: -8, w: 46, d: 82, color: '#3b7b56', zone: 'Sports Complex' }
  ]
};

// Spawn just outside the Main Entry Gate looking East toward campus!
export const SPAWN = {
  x: -148,
  z: CAMPUS.mainGateZ,
  yaw: Math.PI / 2
};

/*
  Creates one isolated physics & spatial query world per game instance
  (important in React StrictMode so remounting starts completely fresh!).
*/
export function createCollisionWorld() {
  const colliders = [];
  const coverBoxes = [];
  const walkSurfaces = [];
  const cameraSolids = [];

  function addCollider(cx, cz, width, depth, label = 'wall', minY = 0, maxY = 999) {
    const entry = {
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
      minY,
      maxY,
      label
    };
    colliders.push(entry);
    return entry;
  }

  function addCoverBox(cx, cz, width, depth) {
    coverBoxes.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2
    });
  }

  function addCameraSolid(cx, cz, width, depth, minY = 0, maxY = 999) {
    cameraSolids.push({
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
      minY,
      maxY
    });
  }

  function addFlatFloor(minX, maxX, minZ, maxZ, y) {
    walkSurfaces.push({ type: 'flat', minX, maxX, minZ, maxZ, y });
  }

  function addRampSurface(minX, maxX, minZ, maxZ, axis, yStart, yEnd) {
    walkSurfaces.push({ type: 'ramp', minX, maxX, minZ, maxZ, axis, yStart, yEnd });
  }

  function getSurfaceHeightAt(x, z, currentY) {
    let bestY = 0;
    for (const s of walkSurfaces) {
      if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
        let sy = s.y;
        if (s.type === 'ramp') {
          const t =
            s.axis === 'x'
              ? THREE.MathUtils.clamp((x - s.minX) / (s.maxX - s.minX), 0, 1)
              : THREE.MathUtils.clamp((z - s.minZ) / (s.maxZ - s.minZ), 0, 1);
          sy = s.yStart + (s.yEnd - s.yStart) * t;
        }
        // Only step onto surfaces up to 1.1m above our feet (prevents snapping through ceilings!)
        if (sy <= currentY + 1.1 && sy > bestY) {
          bestY = sy;
        }
      }
    }
    return bestY;
  }

  function hitsAnyCollider(testX, testZ, testY, radius) {
    for (const box of colliders) {
      if (testY + 1.5 <= box.minY || testY + 0.12 >= box.maxY) continue;
      if (
        testX + radius > box.minX &&
        testX - radius < box.maxX &&
        testZ + radius > box.minZ &&
        testZ - radius < box.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  // Prevents camera from clipping behind exterior walls when indoors (e.g. Block C!)
  function clampCameraAgainstWalls(lookAtPt, desiredPos) {
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(lookAtPt.x, desiredPos.x, t);
      const py = THREE.MathUtils.lerp(lookAtPt.y, desiredPos.y, t);
      const pz = THREE.MathUtils.lerp(lookAtPt.z, desiredPos.z, t);
      for (const s of cameraSolids) {
        if (py >= s.minY && py <= s.maxY && px >= s.minX && px <= s.maxX && pz >= s.minZ && pz <= s.maxZ) {
          const safeT = Math.max(0.22, (i - 1) / steps);
          return new THREE.Vector3(
            THREE.MathUtils.lerp(lookAtPt.x, desiredPos.x, safeT),
            THREE.MathUtils.lerp(lookAtPt.y, desiredPos.y, safeT),
            THREE.MathUtils.lerp(lookAtPt.z, desiredPos.z, safeT)
          );
        }
      }
    }
    return desiredPos;
  }

  // 2D Segment-vs-AABB test to check if a red road barrier or stone pier blocks Guard's sight!
  function lineBlockedByCover(ax, az, bx, bz) {
    const steps = 14;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = ax + (bx - ax) * t;
      const pz = az + (bz - az) * t;
      for (const box of coverBoxes) {
        if (px >= box.minX && px <= box.maxX && pz >= box.minZ && pz <= box.maxZ) {
          return true;
        }
      }
    }
    return false;
  }

  return {
    colliders,
    coverBoxes,
    walkSurfaces,
    cameraSolids,
    addCollider,
    addCoverBox,
    addCameraSolid,
    addFlatFloor,
    addRampSurface,
    getSurfaceHeightAt,
    hitsAnyCollider,
    clampCameraAgainstWalls,
    lineBlockedByCover
  };
}
