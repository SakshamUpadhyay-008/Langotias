import * as THREE from 'three';

/*
  1) HDRI LIGHTING (Image-Based Lighting)
  ---------------------------------------------------------------------------
  Think of an HDRI like wrapping a glowing 360-degree sky photograph around
  the entire campus. Shiny metal signs, glass windows, wet stone puddles,
  and solar panels look up this sky light to reflect bright sunlight and blue sky!
*/
export function buildProceduralHDRI(webglRenderer) {
  const w = 256;
  const h = 128;
  const data = new Float32Array(w * h * 4);
  const sunDir = new THREE.Vector3(-0.55, 0.62, 0.56).normalize();
  const dir = new THREE.Vector3();

  for (let y = 0; y < h; y++) {
    const v = 1 - y / (h - 1); // 1 = top of sky, 0 = bottom of ground
    const phi = (1 - v) * Math.PI;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const theta = u * Math.PI * 2;
      dir.set(
        -Math.sin(phi) * Math.sin(theta),
        Math.cos(phi),
        -Math.sin(phi) * Math.cos(theta)
      );

      let r, g, b;
      if (dir.y >= 0) {
        // Sky gradient: warm golden haze at horizon -> rich sky blue overhead
        const skyT = Math.pow(dir.y, 0.55);
        r = THREE.MathUtils.lerp(1.48, 0.44, skyT);
        g = THREE.MathUtils.lerp(1.24, 0.74, skyT);
        b = THREE.MathUtils.lerp(0.98, 1.28, skyT);

        // Real HDR sun core (> 1.0 brightness!) so metallic highlights sparkle
        const sunDot = Math.max(0, dir.dot(sunDir));
        const sunGlow = Math.pow(sunDot, 22) * 2.2 + Math.pow(sunDot, 360) * 11.0;
        r += sunGlow * 1.05;
        g += sunGlow * 0.92;
        b += sunGlow * 0.7;
      } else {
        // Soft warm-green earth bounce from below
        const gT = Math.min(1, -dir.y * 3.0);
        r = THREE.MathUtils.lerp(1.1, 0.24, gT);
        g = THREE.MathUtils.lerp(0.96, 0.3, gT);
        b = THREE.MathUtils.lerp(0.8, 0.19, gT);
      }

      const idx = (y * w + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const hdrTex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  hdrTex.mapping = THREE.EquirectangularReflectionMapping;
  hdrTex.magFilter = THREE.LinearFilter;
  hdrTex.minFilter = THREE.LinearFilter;
  hdrTex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(webglRenderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(hdrTex);
  hdrTex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

/*
  2) COLOR GRADING POST-PROCESSING SHADER
  ---------------------------------------------------------------------------
  Think of Color Grading like applying a cinema film filter after the 3D camera
  finishes drawing: warm golden sandstone highlights, cool blue shadows, richer
  saturation, and a gentle vignette around the screen edges.
*/
export const ColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    contrast: { value: 1.07 },
    saturation: { value: 1.12 },
    warmth: { value: 0.06 },
    vignette: { value: 0.2 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float contrast;
    uniform float saturation;
    uniform float warmth;
    uniform float vignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // S-curve film contrast
      col = (col - 0.18) * contrast + 0.18;
      col = max(col, vec3(0.0));

      // Split-tone warmth on bright highlights vs cool tint in shadows
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.95, 0.98, 1.05);
      vec3 highTint = vec3(1.0 + warmth, 1.0 + warmth * 0.45, 1.0 - warmth * 0.45);
      col *= mix(shadowTint, highTint, smoothstep(0.08, 0.75, lum));

      // Saturation boost
      vec3 gray = vec3(dot(col, vec3(0.2126, 0.7152, 0.0722)));
      col = mix(gray, col, saturation);

      // Gentle corner vignette
      vec2 d = vUv - vec2(0.5);
      col *= 1.0 - dot(d, d) * vignette;

      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `
};

/*
  3) PROCEDURAL TEXTURES & SIGN HELPERS
  ---------------------------------------------------------------------------
  Instead of downloading external PNG files that could fail offline, we paint
  grass, asphalt, Dholpur sandstone blocks, and signboards right in code.
*/
export function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1, isDataMap = false) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(c);
  // Color textures use sRGB, while PBR Bump & Roughness data maps stay linear!
  tex.colorSpace = isDataMap ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = 4;
  return tex;
}

// Helper to build a mesh with shadows turned on in one clean line.
export function makeBox(w, h, d, material, x, y, z, receiveShadow = true, castShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

export function createSignBannerMesh(text, width, height, bgColor, textColor, border = false) {
  // Match canvas pixel dimensions to the 3D plane's width/height ratio so text never stretches!
  const texW = 1536;
  const texH = Math.max(128, Math.round(texW * (height / width)));
  const tex = makeCanvasTexture(texW, texH, (ctx, w, h) => {
    if (bgColor) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
    if (border) {
      ctx.strokeStyle = '#f2c144';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }
    let fontSize = Math.round(h * 0.62);
    ctx.font = `800 ${fontSize}px Georgia, "Times New Roman", serif`;
    const measuredW = ctx.measureText(text).width;
    const maxTextW = w * 0.92;
    if (measuredW > maxTextW) {
      fontSize = Math.max(18, Math.floor(fontSize * (maxTextW / measuredW)));
      ctx.font = `800 ${fontSize}px Georgia, "Times New Roman", serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(30, 24, 18, 0.55)';
    ctx.fillText(text, w / 2 + 4, h / 2 + 4);
    ctx.fillStyle = textColor;
    ctx.fillText(text, w / 2, h / 2);
  });
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    transparent: !bgColor,
    roughness: 0.25,
    metalness: bgColor ? 0.1 : 0.78
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
}

export function addBuildingSign(parent, text, w, h, x, y, z, rotY = 0, bg = '#c23426', fg = '#ffffff') {
  const sign = createSignBannerMesh(text, w, h, bg, fg, false);
  sign.position.set(x, y, z);
  sign.rotation.y = rotY;
  parent.add(sign);
}

export function createCampusMaterials() {
  const grassTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#538642';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        const shade = i % 3 === 0 ? '#60964d' : i % 3 === 1 ? '#477637' : '#658b47';
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, 3, 4);
      }
    },
    48,
    48
  );

  const sandstoneTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d3b896';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 4;
      const rowH = h / rows;
      const colW = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          const tone = (r * 7 + c * 13) & 3;
          ctx.fillStyle = ['#d6bc9b', '#cfb390', '#dbc2a2', '#cbb08c'][tone];
          ctx.fillRect(c * colW + offset + 1, r * rowH + 1, colW - 2, rowH - 2);
        }
      }
    },
    3,
    2
  );

  const asphaltTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#36393f';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#40444b' : '#2d3035';
        ctx.fillRect((i * 59) % w, (i * 101) % h, 2, 2);
      }
    },
    12,
    12
  );

  const curbTex = makeCanvasTexture(
    256,
    32,
    (ctx, w, h) => {
      const stripe = 32;
      for (let x = 0; x < w; x += stripe) {
        ctx.fillStyle = (x / stripe) % 2 === 0 ? '#f0be2e' : '#1b1d21';
        ctx.fillRect(x, 0, stripe, h);
      }
    },
    16,
    1
  );

  const speedBumpTex = makeCanvasTexture(
    64,
    256,
    (ctx, w, h) => {
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#f3c12b' : '#1d1f23';
        ctx.fillRect(0, y, w, 32);
      }
    },
    1,
    5
  );

  const grcScreenTex = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#efe6d8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2d3238';
      for (let y = 16; y < h; y += 32) {
        for (let x = 16; x < w; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, y - 10);
          ctx.lineTo(x + 10, y);
          ctx.lineTo(x, y + 10);
          ctx.lineTo(x - 10, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    },
    4,
    3
  );

  const windowBandTex = makeCanvasTexture(
    256,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#e7d6c0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#274759';
      ctx.fillRect(6, 18, w - 12, h - 36);
      ctx.fillStyle = '#3f6d82';
      ctx.fillRect(10, 22, w - 20, (h - 44) * 0.45);
      ctx.fillStyle = '#d4c3ac';
      for (let x = 64; x < w; x += 64) {
        ctx.fillRect(x - 2, 18, 4, h - 36);
      }
    },
    6,
    1
  );

  const hostelGridTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#eadac4';
      ctx.fillRect(0, 0, w, h);
      const cols = 7;
      const rows = 4;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = '#3a342e';
          ctx.fillRect(c * cw + 4, r * rh + 6, cw - 8, rh - 14);
          ctx.fillStyle = '#628399';
          ctx.fillRect(c * cw + 7, r * rh + 9, cw - 14, (rh - 20) * 0.65);
          ctx.fillStyle = '#f2e6d5';
          ctx.fillRect(c * cw + 3, (r + 1) * rh - 9, cw - 6, 4);
        }
      }
    },
    1,
    2
  );

  const solarPanelTex = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#182b4d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#9db4d4';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    3,
    2
  );

  const cWingSpandrelTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d3b695';
      ctx.fillRect(0, 0, w, h);
      const colors = ['#2b6088', '#bfa132', '#7a2b36', '#336c8e'];
      const cols = 3;
      const rows = 3;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cw + 14;
          const y = r * rh + 14;
          ctx.fillStyle = '#1e242b';
          ctx.fillRect(x - 2, y - 2, cw - 24, rh - 24);
          ctx.fillStyle = '#36657c';
          ctx.fillRect(x, y, cw - 28, (rh - 28) * 0.62);
          ctx.fillStyle = colors[(r * 3 + c) % colors.length];
          ctx.fillRect(x, y + (rh - 28) * 0.64, cw - 28, (rh - 28) * 0.34);
        }
      }
    },
    1,
    1
  );

  const sandstoneBumpTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8d8d8';
      ctx.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 4;
      const rowH = h / rows;
      const colW = w / cols;
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 2;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (colW * 0.5);
        for (let c = -1; c <= cols; c++) {
          ctx.strokeRect(c * colW + offset + 1, r * rowH + 1, colW - 2, rowH - 2);
        }
      }
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#bdbdbd' : '#ededed';
        ctx.fillRect((i * 83) % w, (i * 149) % h, 2, 2);
      }
    },
    3,
    2,
    true
  );

  const sandstoneRoughTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1000; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b2b2b2' : '#e4e4e4';
        ctx.fillRect((i * 67) % w, (i * 113) % h, 6, 4);
      }
    },
    3,
    2,
    true
  );

  const asphaltBumpTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b5b5b5' : '#4a4a4a';
        ctx.fillRect((i * 59) % w, (i * 101) % h, 2, 2);
      }
    },
    12,
    12,
    true
  );

  const asphaltRoughTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d4d4d4';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = 'rgba(135, 135, 135, 0.5)';
        ctx.beginPath();
        ctx.arc((i * 71) % w, (i * 131) % h, 14 + (i % 10), 0, Math.PI * 2);
        ctx.fill();
      }
    },
    12,
    12,
    true
  );

  return {
    grassTex,
    speedBumpTex,
    matSandstone: new THREE.MeshStandardMaterial({
      map: sandstoneTex,
      bumpMap: sandstoneBumpTex,
      bumpScale: 0.055,
      roughnessMap: sandstoneRoughTex,
      roughness: 0.88,
      metalness: 0.04
    }),
    matCreamWall: new THREE.MeshStandardMaterial({ color: 0xeadbc5, roughness: 0.82, metalness: 0.03 }),
    matDarkMetal: new THREE.MeshStandardMaterial({
      color: 0x1e2126,
      roughness: 0.34,
      metalness: 0.78,
      envMapIntensity: 1.4
    }),
    matAsphalt: new THREE.MeshStandardMaterial({
      map: asphaltTex,
      bumpMap: asphaltBumpTex,
      bumpScale: 0.045,
      roughnessMap: asphaltRoughTex,
      roughness: 0.85,
      metalness: 0.08
    }),
    matCurb: new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.72 }),
    matConcrete: new THREE.MeshStandardMaterial({ color: 0xbcb8ae, roughness: 0.88 }),
    matGlass: new THREE.MeshPhysicalMaterial({
      color: 0x2f6a82,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 0.95,
      envMapIntensity: 1.75
    }),
    matHedge: new THREE.MeshStandardMaterial({ color: 0x2f6831, roughness: 0.92 }),
    matRedSign: new THREE.MeshStandardMaterial({ color: 0xc23426, roughness: 0.45, metalness: 0.08 }),
    matTerracotta: new THREE.MeshStandardMaterial({ color: 0xb8523d, roughness: 0.82 }),
    matGRC: new THREE.MeshStandardMaterial({
      map: grcScreenTex,
      bumpMap: grcScreenTex,
      bumpScale: 0.04,
      roughness: 0.72
    }),
    matWindowBand: new THREE.MeshPhysicalMaterial({
      map: windowBandTex,
      roughness: 0.22,
      metalness: 0.25,
      clearcoat: 0.85,
      envMapIntensity: 1.45
    }),
    matHostelGrid: new THREE.MeshStandardMaterial({ map: hostelGridTex, roughness: 0.65 }),
    matSolar: new THREE.MeshPhysicalMaterial({
      map: solarPanelTex,
      roughness: 0.14,
      metalness: 0.55,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8
    }),
    matCWing: new THREE.MeshStandardMaterial({ map: cWingSpandrelTex, roughness: 0.55 }),
    matRoofLight: new THREE.MeshStandardMaterial({ color: 0xc7c3ba, roughness: 0.9 }),
    matRoofDark: new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.85 }),
    matFloorTile: new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.8 })
  };
}
