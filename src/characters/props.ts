import * as THREE from 'three';
import { ASSET_PALETTE } from './types';

type Disposables = Array<{ dispose: () => void }>;

/**
 * Modular low-poly / stylized construction prop library matching the reference sheet.
 * Every prop pivots at bottom-center (y = 0) so it sits flush on any ground surface.
 */

export function createBrickWallProp(
  disposables: Disposables,
  options?: { cols?: number; rows?: number; brickColor?: string },
): THREE.Group {
  const g = new THREE.Group();
  const cols = options?.cols ?? 6;
  const rows = options?.rows ?? 5;
  const bW = 0.30;
  const bH = 0.14;
  const bD = 0.18;
  const gap = 0.018;

  // Dark recessed mortar backing slab so terracotta bricks pop sharply
  const mortarGeo = new THREE.BoxGeometry(cols * (bW + gap) - 0.04, rows * (bH + gap) - 0.02, bD * 0.78);
  const mortarMat = new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.94 });
  const mortar = new THREE.Mesh(mortarGeo, mortarMat);
  mortar.position.y = (rows * (bH + gap)) / 2;
  mortar.receiveShadow = true;
  g.add(mortar);

  const brickGeo = new THREE.BoxGeometry(bW, bH, bD);
  const mat1 = new THREE.MeshStandardMaterial({ color: options?.brickColor ?? ASSET_PALETTE.brickTerracotta, roughness: 0.68 });
  const mat2 = new THREE.MeshStandardMaterial({ color: '#CC5528', roughness: 0.72 });
  const mat3 = new THREE.MeshStandardMaterial({ color: '#8F2E14', roughness: 0.74 });
  const mats = [mat1, mat2, mat3];

  for (let r = 0; r < rows; r++) {
    const stagger = r % 2 === 1 ? (bW + gap) * 0.25 : 0;
    const count = r % 2 === 1 ? cols - 1 : cols;
    for (let c = 0; c < count; c++) {
      const m = new THREE.Mesh(brickGeo, mats[(r * 7 + c * 3) % mats.length]);
      const startX = -((count - 1) * (bW + gap)) / 2;
      m.position.set(startX + c * (bW + gap) + (r % 2 === 1 ? -0.02 : stagger), bH / 2 + r * (bH + gap), 0);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
  }

  disposables.push(mortarGeo, mortarMat, brickGeo, mat1, mat2, mat3);
  return g;
}

export function createBrickPalletProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.woodPallet, roughness: 0.82 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#9A6B32', roughness: 0.86 });

  const slatGeo = new THREE.BoxGeometry(1.15, 0.04, 0.16);
  for (let i = 0; i < 4; i++) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, 0.11, -0.30 + i * 0.20);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  const beamGeo = new THREE.BoxGeometry(0.10, 0.09, 0.78);
  [-0.48, 0, 0.48].forEach((x) => {
    const beam = new THREE.Mesh(beamGeo, darkWoodMat);
    beam.position.set(x, 0.045, 0);
    beam.castShadow = true;
    beam.receiveShadow = true;
    g.add(beam);
  });

  const brickGeo = new THREE.BoxGeometry(0.28, 0.13, 0.17);
  const brickMatA = new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.brickTerracotta, roughness: 0.74 });
  const brickMatB = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.72 });

  for (let layer = 0; layer < 3; layer++) {
    for (let x = -1; x <= 1; x++) {
      for (let z = -1; z <= 1; z++) {
        if (layer === 2 && x === 1 && z === 1) continue;
        const b = new THREE.Mesh(brickGeo, (layer + x + z) % 2 === 0 ? brickMatA : brickMatB);
        b.position.set(x * 0.31, 0.195 + layer * 0.135, z * 0.20);
        b.castShadow = true;
        b.receiveShadow = true;
        g.add(b);
      }
    }
  }

  disposables.push(woodMat, darkWoodMat, slatGeo, beamGeo, brickGeo, brickMatA, brickMatB);
  return g;
}

export function createCementBagsProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const bagGeo = new THREE.BoxGeometry(0.86, 0.15, 0.50);
  const stripeGeo = new THREE.BoxGeometry(0.87, 0.045, 0.22);
  const bagMat = new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.cementBag, roughness: 0.88 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#4B6B94', roughness: 0.75 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });

  for (let i = 0; i < 4; i++) {
    const bagGroup = new THREE.Group();
    const bag = new THREE.Mesh(bagGeo, bagMat);
    bag.scale.set(1 - i * 0.02, 1, 1 - i * 0.02);
    bag.castShadow = true;
    bag.receiveShadow = true;
    const stripe = new THREE.Mesh(stripeGeo, i % 2 === 0 ? stripeMat : accentMat);
    bagGroup.add(bag, stripe);
    bagGroup.position.set((i % 2 === 0 ? -1 : 1) * 0.025, 0.075 + i * 0.145, 0);
    bagGroup.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.08;
    g.add(bagGroup);
  }

  disposables.push(bagGeo, stripeGeo, bagMat, stripeMat, accentMat);
  return g;
}

export interface WheelbarrowProp {
  group: THREE.Group;
  wheel: THREE.Mesh;
}

export function createWheelbarrowProp(disposables: Disposables): WheelbarrowProp {
  const g = new THREE.Group();
  const trayMat = new THREE.MeshStandardMaterial({
    color: ASSET_PALETTE.hardHatYellow,
    roughness: 0.34,
    metalness: 0.22,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: ASSET_PALETTE.metalDark,
    roughness: 0.42,
    metalness: 0.72,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.3, metalness: 0.8 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.82 });
  const sandMat = new THREE.MeshStandardMaterial({ color: '#D6B982', roughness: 0.94 });

  // Tray body (slightly angled open-top hopper)
  const trayGeo = new THREE.CylinderGeometry(0.38, 0.24, 0.30, 4);
  trayGeo.rotateY(Math.PI / 4);
  const tray = new THREE.Mesh(trayGeo, trayMat);
  tray.scale.set(1.0, 1.0, 1.38);
  tray.position.set(0, 0.44, 0.06);
  tray.castShadow = true;
  tray.receiveShadow = true;
  g.add(tray);

  // Sand load mound inside tray
  const sandGeo = new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const sand = new THREE.Mesh(sandGeo, sandMat);
  sand.scale.set(1.05, 0.65, 1.28);
  sand.position.set(0, 0.55, 0.06);
  g.add(sand);

  // Tubular frame rails + rear handles extending toward -Z (worker grips here)
  const railGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.32, 8);
  railGeo.rotateX(Math.PI / 2);
  const gripGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.16, 8);
  gripGeo.rotateX(Math.PI / 2);

  [-0.22, 0.22].forEach((side) => {
    const rail = new THREE.Mesh(railGeo, frameMat);
    rail.position.set(side, 0.33, -0.08);
    rail.rotation.x = 0.18;
    rail.castShadow = true;
    g.add(rail);

    const grip = new THREE.Mesh(gripGeo, gripMat);
    grip.position.set(side, 0.46, -0.72);
    g.add(grip);

    // Support leg
    const legGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8);
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(side * 0.85, 0.17, -0.22);
    leg.castShadow = true;
    g.add(leg);
    disposables.push(legGeo);
  });

  // Front rolling wheel (+Z)
  const wheelGeo = new THREE.TorusGeometry(0.15, 0.055, 10, 20);
  wheelGeo.rotateY(Math.PI / 2);
  const wheel = new THREE.Mesh(wheelGeo, tireMat);
  wheel.position.set(0, 0.205, 0.54);
  wheel.castShadow = true;
  const hubGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  wheel.add(hub);
  g.add(wheel);

  disposables.push(trayMat, frameMat, tireMat, rimMat, gripMat, sandMat, trayGeo, sandGeo, railGeo, gripGeo, wheelGeo, hubGeo);
  return { group: g, wheel };
}

export function createBucketAndConeProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();

  // Brushed steel bucket with wire bail handle & wood grip
  const bucketGeo = new THREE.CylinderGeometry(0.17, 0.13, 0.32, 16);
  const bucketMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    metalness: 0.88,
    roughness: 0.22,
  });
  const bucket = new THREE.Mesh(bucketGeo, bucketMat);
  bucket.position.set(-0.24, 0.16, 0);
  bucket.castShadow = true;
  g.add(bucket);

  const rimGeo = new THREE.TorusGeometry(0.172, 0.015, 8, 18);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, bucketMat);
  rim.position.set(-0.24, 0.32, 0);
  g.add(rim);

  const bailGeo = new THREE.TorusGeometry(0.175, 0.008, 6, 18, Math.PI);
  const bail = new THREE.Mesh(bailGeo, bucketMat);
  bail.position.set(-0.24, 0.30, 0);
  bail.rotation.x = 0.55;
  g.add(bail);

  // Orange traffic cone with weighted dark rubber base & dual reflective collars
  const rubberMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.92 });
  const coneBaseGeo = new THREE.BoxGeometry(0.38, 0.045, 0.38);
  const coneMat = new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.coneOrange, roughness: 0.42 });
  const coneBase = new THREE.Mesh(coneBaseGeo, rubberMat);
  coneBase.position.set(0.24, 0.0225, 0);
  coneBase.castShadow = true;
  coneBase.receiveShadow = true;
  g.add(coneBase);

  const coneGeo = new THREE.ConeGeometry(0.15, 0.50, 18);
  const cone = new THREE.Mesh(coneGeo, coneMat);
  cone.position.set(0.24, 0.29, 0);
  cone.castShadow = true;
  g.add(cone);

  const bandMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.25, metalness: 0.15 });
  const band1Geo = new THREE.CylinderGeometry(0.095, 0.116, 0.072, 18);
  const band1 = new THREE.Mesh(band1Geo, bandMat);
  band1.position.set(0.24, 0.23, 0);
  const band2Geo = new THREE.CylinderGeometry(0.056, 0.076, 0.068, 18);
  const band2 = new THREE.Mesh(band2Geo, bandMat);
  band2.position.set(0.24, 0.36, 0);
  g.add(band1, band2);

  disposables.push(bucketGeo, bucketMat, rimGeo, bailGeo, rubberMat, coneBaseGeo, coneMat, coneGeo, bandMat, band1Geo, band2Geo);
  return g;
}

export function createScaffoldingProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    metalness: 0.78,
    roughness: 0.32,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: ASSET_PALETTE.woodPallet,
    roughness: 0.78,
  });

  const poleGeo = new THREE.CylinderGeometry(0.026, 0.026, 1.55, 8);
  const corners: Array<[number, number]> = [
    [-0.78, -0.34],
    [0.78, -0.34],
    [-0.78, 0.34],
    [0.78, 0.34],
  ];
  corners.forEach(([x, z]) => {
    const p = new THREE.Mesh(poleGeo, metalMat);
    p.position.set(x, 0.775, z);
    p.castShadow = true;
    g.add(p);
  });

  const crossXGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.6, 8);
  crossXGeo.rotateZ(Math.PI / 2);
  [0.24, 0.88, 1.48].forEach((y) => {
    [-0.34, 0.34].forEach((z) => {
      const bar = new THREE.Mesh(crossXGeo, metalMat);
      bar.position.set(0, y, z);
      g.add(bar);
    });
  });

  const crossZGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.70, 8);
  crossZGeo.rotateX(Math.PI / 2);
  [0.24, 0.88].forEach((y) => {
    [-0.78, 0.78].forEach((x) => {
      const bar = new THREE.Mesh(crossZGeo, metalMat);
      bar.position.set(x, y, 0);
      g.add(bar);
    });
  });

  const deckGeo = new THREE.BoxGeometry(1.52, 0.06, 0.64);
  const deck = new THREE.Mesh(deckGeo, woodMat);
  deck.position.set(0, 0.91, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Diagonal X-brace cross bars on front and back
  const diagGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.72, 6);
  [-0.34, 0.34].forEach((z) => {
    const d1 = new THREE.Mesh(diagGeo, metalMat);
    d1.position.set(0, 0.56, z);
    d1.rotation.z = 1.18;
    const d2 = new THREE.Mesh(diagGeo, metalMat);
    d2.position.set(0, 0.56, z);
    d2.rotation.z = -1.18;
    g.add(d1, d2);
  });

  disposables.push(metalMat, woodMat, poleGeo, crossXGeo, crossZGeo, deckGeo, diagGeo);
  return g;
}

export function createBuildingFrameProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.86 });
  const slabDarkMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.88 });
  const rebarMat = new THREE.MeshStandardMaterial({ color: '#525C6B', metalness: 0.8, roughness: 0.45 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#9A6B32', roughness: 0.76 });

  const baseGeo = new THREE.BoxGeometry(2.6, 0.14, 1.85);
  const base = new THREE.Mesh(baseGeo, slabDarkMat);
  base.position.y = 0.07;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);

  // Corner & mid structural columns
  const colGeo = new THREE.BoxGeometry(0.18, 0.96, 0.18);
  const rebarGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6);
  const colPos: Array<[number, number]> = [
    [-1.15, -0.78], [0, -0.78], [1.15, -0.78],
    [-1.15, 0.78], [0, 0.78], [1.15, 0.78],
  ];
  colPos.forEach(([x, z]) => {
    const col = new THREE.Mesh(colGeo, concreteMat);
    col.position.set(x, 0.62, z);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);

    // Rebar rods sticking out top
    [[-0.04, -0.04], [0.04, -0.04], [-0.04, 0.04], [0.04, 0.04]].forEach(([rx, rz]) => {
      const r = new THREE.Mesh(rebarGeo, rebarMat);
      r.position.set(x + rx, 1.28, z + rz);
      g.add(r);
    });
  });

  // Back partial wall & doorway
  const backWallGeo = new THREE.BoxGeometry(2.48, 0.90, 0.12);
  const backWall = new THREE.Mesh(backWallGeo, concreteMat);
  backWall.position.set(0, 0.59, -0.78);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  g.add(backWall);

  const doorGeo = new THREE.BoxGeometry(0.38, 0.62, 0.15);
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(-0.56, 0.45, -0.78);
  g.add(door);

  // Upper slab ring beams
  const beamXGeo = new THREE.BoxGeometry(2.58, 0.12, 0.22);
  [-0.78, 0.78].forEach((z) => {
    const bx = new THREE.Mesh(beamXGeo, concreteMat);
    bx.position.set(0, 1.12, z);
    bx.castShadow = true;
    g.add(bx);
  });
  const beamZGeo = new THREE.BoxGeometry(0.22, 0.12, 1.76);
  [-1.15, 1.15].forEach((x) => {
    const bz = new THREE.Mesh(beamZGeo, concreteMat);
    bz.position.set(x, 1.12, 0);
    bz.castShadow = true;
    g.add(bz);
  });

  disposables.push(concreteMat, slabDarkMat, rebarMat, doorMat, baseGeo, colGeo, rebarGeo, backWallGeo, doorGeo, beamXGeo, beamZGeo);
  return g;
}

export function createSandPileProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(0.72, 0.52, 16);
  const mat = new THREE.MeshStandardMaterial({ color: '#D6B982', roughness: 0.95 });
  const mound = new THREE.Mesh(geo, mat);
  mound.position.y = 0.26;
  mound.castShadow = true;
  mound.receiveShadow = true;
  g.add(mound);
  disposables.push(geo, mat);
  return g;
}

export function createSitCrateProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(0.46, 0.40, 0.46);
  const mat = new THREE.MeshStandardMaterial({ color: '#8A8F98', roughness: 0.84 });
  const crate = new THREE.Mesh(geo, mat);
  crate.position.y = 0.20;
  crate.castShadow = true;
  crate.receiveShadow = true;
  g.add(crate);
  disposables.push(geo, mat);
  return g;
}

export function createPresentationBoardProp(disposables: Disposables): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 });
  const legGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.38, 8);
  [-0.58, 0.58].forEach((x) => {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(x, 0.69, 0);
    leg.castShadow = true;
    g.add(leg);
  });

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 176);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 164);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(26, i * 38);
    ctx.lineTo(232, i * 38);
    ctx.stroke();
  }
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(30, 134);
  ctx.lineTo(86, 102);
  ctx.lineTo(138, 114);
  ctx.lineTo(218, 44);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const boardGeo = new THREE.BoxGeometry(1.24, 0.86, 0.05);
  const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(0, 1.24, 0);
  board.castShadow = true;
  g.add(board);

  disposables.push(frameMat, legGeo, tex, boardGeo, boardMat);
  return g;
}
