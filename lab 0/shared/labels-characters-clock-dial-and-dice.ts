import * as THREE from 'three';

export interface DynamicLabel {
  sprite: THREE.Sprite;
  update: (text: string, subtext?: string, accentHex?: string) => void;
  dispose: () => void;
}

/**
 * Lightweight, crisp procedural CanvasTexture Sprite label integrated into 3D scenes.
 * Reuses its canvas and texture to prevent GC spikes during playback.
 */
export function createLabelSprite(
  initialText: string,
  options?: {
    subtext?: string;
    bgHex?: string;
    borderHex?: string;
    textHex?: string;
    accentHex?: string;
    scaleX?: number;
    scaleY?: number;
    widthPx?: number;
    heightPx?: number;
  },
): DynamicLabel {
  const widthPx = options?.widthPx ?? 320;
  const heightPx = options?.heightPx ?? 96;
  const bgHex = options?.bgHex ?? 'rgba(15, 23, 36, 0.88)';
  const borderHex = options?.borderHex ?? 'rgba(255, 255, 255, 0.24)';
  const textHex = options?.textHex ?? '#F8FAFC';

  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });

  const sprite = new THREE.Sprite(material);
  sprite.scale.set(options?.scaleX ?? 1.55, options?.scaleY ?? 0.46, 1);
  sprite.renderOrder = 20;

  let lastKey = '';
  const draw = (text: string, subtext?: string, accentHex?: string) => {
    const key = `${text}|${subtext ?? ''}|${accentHex ?? ''}`;
    if (key === lastKey) return;
    lastKey = key;

    ctx.clearRect(0, 0, widthPx, heightPx);

    // Rounded pill/panel background
    const r = 16;
    const pad = 4;
    ctx.beginPath();
    ctx.roundRect(pad, pad, widthPx - pad * 2, heightPx - pad * 2, r);
    ctx.fillStyle = bgHex;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accentHex ?? borderHex;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (subtext) {
      ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillStyle = accentHex ?? '#93C5FD';
      ctx.fillText(subtext, widthPx / 2, heightPx * 0.34);

      ctx.font = '700 30px "IBM Plex Mono", "Plus Jakarta Sans", monospace';
      ctx.fillStyle = textHex;
      ctx.fillText(text, widthPx / 2, heightPx * 0.70);
    } else {
      ctx.font = '700 32px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillStyle = textHex;
      ctx.fillText(text, widthPx / 2, heightPx / 2 + 1);
    }

    texture.needsUpdate = true;
  };

  draw(initialText, options?.subtext, options?.accentHex);

  return {
    sprite,
    update: draw,
    dispose: () => {
      texture.dispose();
      material.dispose();
    },
  };
}

/**
 * Helper to create a crisp studio pedestal base shared across educational dioramas.
 */
export function createDioramaBase(
  width: number,
  depth: number,
  topHex: string,
  edgeHex: string,
  disposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const g = new THREE.Group();

  const lowerGeo = new THREE.BoxGeometry(width + 0.24, 0.22, depth + 0.24);
  const lowerMat = new THREE.MeshStandardMaterial({
    color: edgeHex,
    roughness: 0.68,
    metalness: 0.14,
  });
  const lower = new THREE.Mesh(lowerGeo, lowerMat);
  lower.position.y = -0.21;
  lower.receiveShadow = true;
  lower.castShadow = true;
  g.add(lower);

  const topGeo = new THREE.BoxGeometry(width, 0.10, depth);
  const topMat = new THREE.MeshStandardMaterial({
    color: topHex,
    roughness: 0.80,
    metalness: 0.04,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = -0.05;
  top.receiveShadow = true;
  top.castShadow = true;
  g.add(top);

  disposables.push(lowerGeo, lowerMat, topGeo, topMat);
  return g;
}

/**
 * Clean stylized miniature human character used across Construction, Ratio, Ages,
 * Permutations/Combinations, Profit/Loss, and Averages dioramas.
 */
export function createMiniCharacter(
  shirtHex: string,
  skinHex: string,
  disposables: Array<{ dispose: () => void }>,
  options?: { hatHex?: string; scale?: number },
): THREE.Group {
  const g = new THREE.Group();
  const s = options?.scale ?? 1;

  const pantsGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.28, 12);
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#27313F', roughness: 0.82 });
  const pants = new THREE.Mesh(pantsGeo, pantsMat);
  pants.position.y = 0.14;
  pants.castShadow = true;
  g.add(pants);

  const bodyGeo = new THREE.CapsuleGeometry(0.14, 0.24, 8, 14);
  const bodyMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.62 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.44;
  body.castShadow = true;
  g.add(body);

  const headGeo = new THREE.SphereGeometry(0.155, 18, 14);
  const headMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.56 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 0.78;
  head.castShadow = true;
  g.add(head);

  const eyeGeo = new THREE.SphereGeometry(0.02, 8, 8);
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35 });
  const eL = new THREE.Mesh(eyeGeo, eyeMat);
  eL.position.set(-0.055, 0.80, 0.135);
  const eR = new THREE.Mesh(eyeGeo, eyeMat);
  eR.position.set(0.055, 0.80, 0.135);
  g.add(eL, eR);

  disposables.push(pantsGeo, pantsMat, bodyGeo, bodyMat, headGeo, headMat, eyeGeo, eyeMat);

  if (options?.hatHex) {
    const hatGeo = new THREE.SphereGeometry(0.17, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const hatMat = new THREE.MeshStandardMaterial({ color: options.hatHex, roughness: 0.35, metalness: 0.12 });
    const hat = new THREE.Mesh(hatGeo, hatMat);
    hat.position.y = 0.81;
    hat.castShadow = true;
    g.add(hat);

    const brimGeo = new THREE.CylinderGeometry(0.20, 0.21, 0.026, 18);
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 0.815, 0.02);
    g.add(brim);
    disposables.push(hatGeo, hatMat, brimGeo);
  }

  g.scale.setScalar(s);
  return g;
}

/**
 * Helper to create a die face texture (1–6 pips).
 */
export function createDieFaceTexture(value: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F7F5EF';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(20, 26, 36, 0.14)';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, size - 16, size - 16);

  const pipMap: Record<number, Array<[number, number]>> = {
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]],
    6: [[0.28, 0.24], [0.72, 0.24], [0.28, 0.5], [0.72, 0.5], [0.28, 0.76], [0.72, 0.76]],
  };

  ctx.fillStyle = value === 1 ? '#B91C1C' : '#1E293B';
  for (const [px, py] of pipMap[value] ?? []) {
    ctx.beginPath();
    ctx.arc(px * size, py * size, 23, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Helper to create a crisp analog clock dial CanvasTexture.
 */
export function createAptitudeClockDialTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#FBF9F4';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#D4CFC2';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 236, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const r1 = isHour ? 202 : 216;
    const r2 = 232;
    ctx.strokeStyle = isHour ? '#1E293B' : '#94A3B8';
    ctx.lineWidth = isHour ? 7 : 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.stroke();
  }

  ctx.fillStyle = '#1E293B';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Plus Jakarta Sans", Arial, sans-serif';
  for (let h = 1; h <= 12; h++) {
    const a = (h / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(String(h), cx + Math.cos(a) * 165, cy + Math.sin(a) * 165);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
