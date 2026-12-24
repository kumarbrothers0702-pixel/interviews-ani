import * as THREE from 'three';
import {
  ASSET_PALETTE,
  CharacterAttachedProps,
  CharacterJoints,
  CharacterPresetId,
  ModularCharacterRig,
} from './types';

interface PresetLook {
  topHex: string;
  sleeveHex: string;
  pantsHex: string;
  shoeHex: string;
  skinHex: string;
  hairHex: string;
  handHex: string;
  scale: number;
  hasHardHat?: boolean;
  hasSafetyVest?: boolean;
  hasToolbelt?: boolean;
  hasHeadphones?: boolean;
  hasGlasses?: boolean;
  hasMustache?: boolean;
  hasBackpack?: boolean;
  hasTieBadge?: boolean;
  hasHoodie?: boolean;
  hasPonytail?: boolean;
  hasBook?: boolean;
}

const PRESET_LOOKS: Record<CharacterPresetId, PresetLook> = {
  'worker-orange': {
    topHex: ASSET_PALETTE.workerOrange,
    sleeveHex: ASSET_PALETTE.workerOrange,
    pantsHex: ASSET_PALETTE.pantsDark,
    shoeHex: ASSET_PALETTE.bootBrown,
    skinHex: ASSET_PALETTE.skinLight,
    hairHex: '#231A15',
    handHex: ASSET_PALETTE.gloveDark,
    scale: 1.0,
    hasHardHat: true,
    hasSafetyVest: true,
    hasToolbelt: true,
  },
  'worker-blue': {
    topHex: ASSET_PALETTE.workerBlue,
    sleeveHex: ASSET_PALETTE.workerBlue,
    pantsHex: ASSET_PALETTE.pantsDark,
    shoeHex: ASSET_PALETTE.bootBrown,
    skinHex: ASSET_PALETTE.skinWarm,
    hairHex: '#1F1B18',
    handHex: ASSET_PALETTE.gloveDark,
    scale: 1.0,
    hasHardHat: true,
    hasSafetyVest: true,
    hasToolbelt: true,
  },
  interviewer: {
    topHex: '#2D3748',
    sleeveHex: '#F1F5F9',
    pantsHex: '#27303F',
    shoeHex: '#111827',
    skinHex: ASSET_PALETTE.skinSoft,
    hairHex: '#1C1917',
    handHex: ASSET_PALETTE.skinSoft,
    scale: 1.0,
    hasHeadphones: true,
    hasGlasses: true,
    hasTieBadge: true,
  },
  father: {
    topHex: ASSET_PALETTE.burgundy,
    sleeveHex: ASSET_PALETTE.burgundy,
    pantsHex: ASSET_PALETTE.pantsKhaki,
    shoeHex: '#5C3A21',
    skinHex: ASSET_PALETTE.skinTan,
    hairHex: '#2A1D17',
    handHex: ASSET_PALETTE.skinTan,
    scale: 1.04,
    hasMustache: true,
  },
  son: {
    topHex: ASSET_PALETTE.workerBlue,
    sleeveHex: ASSET_PALETTE.workerBlue,
    pantsHex: '#334155',
    shoeHex: '#1E293B',
    skinHex: ASSET_PALETTE.skinSoft,
    hairHex: '#261C16',
    handHex: ASSET_PALETTE.skinSoft,
    scale: 0.78,
    hasBackpack: true,
    hasHoodie: true,
  },
  'student-blue': {
    topHex: ASSET_PALETTE.hoodieBlue,
    sleeveHex: ASSET_PALETTE.hoodieBlue,
    pantsHex: '#334155',
    shoeHex: '#1E293B',
    skinHex: ASSET_PALETTE.skinLight,
    hairHex: '#2B201A',
    handHex: ASSET_PALETTE.skinLight,
    scale: 0.94,
    hasBackpack: true,
    hasHoodie: true,
    hasBook: true,
  },
  'student-purple': {
    topHex: ASSET_PALETTE.hoodiePurple,
    sleeveHex: ASSET_PALETTE.hoodiePurple,
    pantsHex: '#334155',
    shoeHex: '#475569',
    skinHex: ASSET_PALETTE.skinPeach,
    hairHex: '#231917',
    handHex: ASSET_PALETTE.skinPeach,
    scale: 0.90,
    hasGlasses: true,
    hasHoodie: true,
    hasPonytail: true,
  },
  'student-green': {
    topHex: ASSET_PALETTE.hoodieGreen,
    sleeveHex: ASSET_PALETTE.hoodieGreen,
    pantsHex: '#2E3440',
    shoeHex: '#3F2E21',
    skinHex: ASSET_PALETTE.skinWarm,
    hairHex: '#1F1B18',
    handHex: ASSET_PALETTE.skinWarm,
    scale: 0.95,
    hasBackpack: true,
    hasHoodie: true,
  },
};

function makePBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 108, 108);
  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 74px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('P', 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Pure Three.js procedural articulated 3D character rig matching the
 * Modular Construction Character Asset Library reference sheet.
 * Zero external models or textures required.
 */
export function createModularCharacter(
  presetId: CharacterPresetId,
  options?: { scale?: number },
): ModularCharacterRig {
  const look = PRESET_LOOKS[presetId];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const root = new THREE.Group();
  root.scale.setScalar(look.scale * (options?.scale ?? 1));

  // Shared PBR materials
  const skinMat = track(new THREE.MeshStandardMaterial({ color: look.skinHex, roughness: 0.56 }));
  const topMat = track(new THREE.MeshStandardMaterial({ color: look.topHex, roughness: 0.66 }));
  const sleeveMat = track(new THREE.MeshStandardMaterial({ color: look.sleeveHex, roughness: 0.66 }));
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: look.pantsHex, roughness: 0.78 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: look.shoeHex, roughness: 0.62 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: look.hairHex, roughness: 0.72 }));
  const handMat = track(new THREE.MeshStandardMaterial({ color: look.handHex, roughness: 0.68 }));
  const eyeMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 }));
  const blushMat = track(new THREE.MeshStandardMaterial({ color: '#EA9988', roughness: 0.75, transparent: true, opacity: 0.35 }));
  const whiteMat = track(new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 }));
  const metalMat = track(new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.22 }));
  const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.6, roughness: 0.32 }));

  // ── Hips root (pivoted so feet touch y = 0) ─────────────────────────────────
  const baseHipsY = 0.54;
  const hips = new THREE.Group();
  hips.position.y = baseHipsY;
  root.add(hips);

  const pelvisGeo = track(new THREE.BoxGeometry(0.30, 0.14, 0.20));
  const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
  pelvis.castShadow = true;
  hips.add(pelvis);

  // Worker toolbelt & pouches
  if (look.hasToolbelt) {
    const beltGeo = track(new THREE.BoxGeometry(0.33, 0.065, 0.23));
    const beltMat = track(new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.beltLeather, roughness: 0.72 }));
    const belt = new THREE.Mesh(beltGeo, beltMat);
    belt.position.y = 0.04;
    hips.add(belt);

    const buckleGeo = track(new THREE.BoxGeometry(0.08, 0.068, 0.025));
    const buckleMat = track(new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.85, roughness: 0.25 }));
    const buckle = new THREE.Mesh(buckleGeo, buckleMat);
    buckle.position.set(0, 0.04, 0.115);
    hips.add(buckle);

    const pouchGeo = track(new THREE.BoxGeometry(0.085, 0.12, 0.10));
    [-0.175, 0.175].forEach((px) => {
      const pouch = new THREE.Mesh(pouchGeo, beltMat);
      pouch.position.set(px, 0.01, 0.02);
      pouch.castShadow = true;
      hips.add(pouch);
    });

    // Brass rivets & rear pouch
    const rearPouchGeo = track(new THREE.BoxGeometry(0.16, 0.10, 0.07));
    const rearPouch = new THREE.Mesh(rearPouchGeo, beltMat);
    rearPouch.position.set(0, 0.01, -0.13);
    hips.add(rearPouch);

    const rivetGeo = track(new THREE.SphereGeometry(0.012, 6, 6));
    [-0.16, 0.16].forEach((rx) => {
      const rv = new THREE.Mesh(rivetGeo, buckleMat);
      rv.position.set(rx, 0.045, 0.075);
      hips.add(rv);
    });

    // Hanging steel hammer on left hip loop
    const hammerHandleGeo = track(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 8));
    const hammerHandle = new THREE.Mesh(hammerHandleGeo, beltMat);
    hammerHandle.position.set(-0.225, -0.07, -0.02);
    hammerHandle.rotation.z = 0.14;
    const hammerHeadGeo = track(new THREE.BoxGeometry(0.08, 0.032, 0.032));
    const hammerHead = new THREE.Mesh(hammerHeadGeo, metalMat);
    hammerHead.position.set(-0.24, -0.16, -0.02);
    hips.add(hammerHandle, hammerHead);
  }

  // ── Spine & Torso ───────────────────────────────────────────────────────────
  const spine = new THREE.Group();
  spine.position.y = 0.07;
  hips.add(spine);

  const torsoGeo = track(new THREE.CapsuleGeometry(0.155, 0.22, 8, 16));
  const torso = new THREE.Mesh(torsoGeo, topMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.position.y = 0.22;
  torso.castShadow = true;
  torso.receiveShadow = true;
  spine.add(torso);

  // Shirt collar / hoodie hood / dual-tone safety vest / tie
  if (look.hasSafetyVest) {
    const vestNeonMat = track(new THREE.MeshStandardMaterial({
      color: ASSET_PALETTE.vestNeon,
      emissive: '#B45309',
      emissiveIntensity: 0.08,
      roughness: 0.38,
    }));
    const vestSilverMat = track(new THREE.MeshStandardMaterial({
      color: ASSET_PALETTE.vestReflect,
      roughness: 0.25,
      metalness: 0.45,
    }));
    const stripeVGeo = track(new THREE.BoxGeometry(0.048, 0.35, 0.256));
    const stripeVCoreGeo = track(new THREE.BoxGeometry(0.022, 0.355, 0.262));
    [-0.082, 0.082].forEach((sx) => {
      const sv = new THREE.Mesh(stripeVGeo, vestNeonMat);
      sv.position.set(sx, 0.22, 0);
      const sc = new THREE.Mesh(stripeVCoreGeo, vestSilverMat);
      sc.position.set(sx, 0.22, 0);
      spine.add(sv, sc);
    });
    const stripeHGeo = track(new THREE.BoxGeometry(0.328, 0.046, 0.258));
    const stripeHCoreGeo = track(new THREE.BoxGeometry(0.334, 0.022, 0.264));
    const sh = new THREE.Mesh(stripeHGeo, vestNeonMat);
    sh.position.set(0, 0.125, 0);
    const shc = new THREE.Mesh(stripeHCoreGeo, vestSilverMat);
    shc.position.set(0, 0.125, 0);
    spine.add(sh, shc);

    // Shirt collar
    const collarGeo = track(new THREE.TorusGeometry(0.085, 0.022, 8, 16));
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, topMat);
    collar.position.set(0, 0.415, 0);
    spine.add(collar);
  }

  if (look.hasTieBadge) {
    const shirtVGeo = track(new THREE.BoxGeometry(0.11, 0.21, 0.042));
    const shirtV = new THREE.Mesh(shirtVGeo, whiteMat);
    shirtV.position.set(0, 0.30, 0.108);
    spine.add(shirtV);

    const tieGeo = track(new THREE.BoxGeometry(0.042, 0.165, 0.022));
    const tieMat = track(new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.42 }));
    const tie = new THREE.Mesh(tieGeo, tieMat);
    tie.position.set(0, 0.28, 0.126);
    spine.add(tie);

    const pinGeo = track(new THREE.BoxGeometry(0.04, 0.04, 0.015));
    const pinMat = track(new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.85, roughness: 0.22 }));
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(0.085, 0.29, 0.126);
    spine.add(pin);
  }

  if (look.hasHoodie) {
    const hoodGeo = track(new THREE.TorusGeometry(0.112, 0.042, 8, 16));
    hoodGeo.rotateX(Math.PI / 2);
    const hood = new THREE.Mesh(hoodGeo, topMat);
    hood.position.set(0, 0.42, -0.02);
    spine.add(hood);

    // Front kangaroo pocket & drawstrings
    const pocketGeo = track(new THREE.BoxGeometry(0.19, 0.10, 0.032));
    const pocket = new THREE.Mesh(pocketGeo, topMat);
    pocket.position.set(0, 0.12, 0.122);
    spine.add(pocket);

    const cordGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6));
    [-0.038, 0.038].forEach((cx) => {
      const cord = new THREE.Mesh(cordGeo, whiteMat);
      cord.position.set(cx, 0.32, 0.125);
      spine.add(cord);
    });
  }

  if (look.hasBackpack) {
    const packGeo = track(new THREE.BoxGeometry(0.24, 0.28, 0.13));
    const packMat = track(new THREE.MeshStandardMaterial({ color: '#2B3442', roughness: 0.78 }));
    const pack = new THREE.Mesh(packGeo, packMat);
    pack.position.set(0, 0.24, -0.17);
    pack.castShadow = true;
    spine.add(pack);
    const strapGeo = track(new THREE.BoxGeometry(0.04, 0.30, 0.03));
    [-0.09, 0.09].forEach((sx) => {
      const strap = new THREE.Mesh(strapGeo, packMat);
      strap.position.set(sx, 0.26, 0.118);
      spine.add(strap);
    });
  }

  // Optional book carried against chest for student-blue
  if (look.hasBook) {
    const bookGeo = track(new THREE.BoxGeometry(0.16, 0.20, 0.045));
    const bookMat = track(new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.55 }));
    const book = new THREE.Mesh(bookGeo, bookMat);
    book.position.set(-0.08, 0.24, 0.165);
    book.rotation.set(0.15, 0.2, 0.28);
    spine.add(book);
  }

  // ── Head, Hair, Face & Accessories ──────────────────────────────────────────
  const head = new THREE.Group();
  head.position.set(0, 0.44, 0);
  spine.add(head);

  const neckGeo = track(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 10));
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.y = 0.02;
  head.add(neck);

  const skullGeo = track(new THREE.SphereGeometry(0.215, 22, 18));
  const skull = new THREE.Mesh(skullGeo, skinMat);
  skull.position.y = 0.23;
  skull.scale.set(1.04, 0.96, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  const earGeo = track(new THREE.SphereGeometry(0.045, 10, 8));
  [-0.215, 0.215].forEach((ex) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(ex, 0.22, -0.01);
    head.add(ear);
  });

  // Nose
  const noseGeo = track(new THREE.SphereGeometry(0.028, 10, 8));
  const nose = new THREE.Mesh(noseGeo, skinMat);
  nose.position.set(0, 0.205, 0.21);
  head.add(nose);

  // Eyes + eyelids for blinking
  const eyeGeo = track(new THREE.SphereGeometry(0.026, 10, 10));
  const lidGeo = track(new THREE.BoxGeometry(0.062, 0.012, 0.02));
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.072, 0.24, 0.188);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.072, 0.24, 0.188);
  const eyelidL = new THREE.Mesh(lidGeo, skinMat);
  eyelidL.position.set(-0.072, 0.275, 0.202);
  eyelidL.scale.y = 0.1;
  const eyelidR = new THREE.Mesh(lidGeo, skinMat);
  eyelidR.position.set(0.072, 0.275, 0.202);
  eyelidR.scale.y = 0.1;
  head.add(eyeL, eyeR, eyelidL, eyelidR);

  // Cheeks
  const cheekGeo = track(new THREE.SphereGeometry(0.036, 8, 8));
  [-0.12, 0.12].forEach((cx) => {
    const ch = new THREE.Mesh(cheekGeo, blushMat);
    ch.position.set(cx, 0.185, 0.175);
    ch.scale.set(1.2, 0.65, 0.4);
    head.add(ch);
  });

  // Eyebrows
  const browGeo = track(new THREE.BoxGeometry(0.068, 0.016, 0.018));
  [-0.072, 0.072].forEach((bx) => {
    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(bx, 0.292, 0.192);
    head.add(brow);
  });

  // Smile / mouth
  const mouthGeo = track(new THREE.TorusGeometry(0.042, 0.0085, 8, 16, Math.PI));
  const mouth = new THREE.Mesh(mouthGeo, eyeMat);
  mouth.position.set(0, 0.165, 0.195);
  mouth.rotation.z = Math.PI;
  head.add(mouth);

  if (look.hasMustache) {
    const stacheGeo = track(new THREE.CapsuleGeometry(0.022, 0.072, 6, 10));
    stacheGeo.rotateZ(Math.PI / 2);
    const stache = new THREE.Mesh(stacheGeo, hairMat);
    stache.position.set(0, 0.175, 0.208);
    head.add(stache);
  }

  // Hair cap
  const hairCapGeo = track(new THREE.SphereGeometry(0.228, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.set(0, 0.24, -0.018);
  hairCap.castShadow = true;
  head.add(hairCap);

  const backHairGeo = track(new THREE.SphereGeometry(0.19, 16, 12));
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.position.set(0, 0.22, -0.08);
  head.add(backHair);

  // Front sculpted hair tuft for richer 3/4 silhouette
  const bangGeo = track(new THREE.SphereGeometry(0.095, 12, 10));
  const bang = new THREE.Mesh(bangGeo, hairMat);
  bang.scale.set(1.5, 0.55, 0.85);
  bang.position.set(-0.02, 0.34, 0.14);
  bang.rotation.z = -0.18;
  head.add(bang);

  if (look.hasPonytail) {
    const tailGeo = track(new THREE.CapsuleGeometry(0.058, 0.18, 6, 12));
    const tail = new THREE.Mesh(tailGeo, hairMat);
    tail.position.set(0, 0.15, -0.24);
    tail.rotation.x = 0.45;
    tail.castShadow = true;
    head.add(tail);
  }

  // Glasses
  if (look.hasGlasses) {
    const frameGeo = track(new THREE.TorusGeometry(0.058, 0.0085, 8, 20));
    [-0.074, 0.074].forEach((gx) => {
      const f = new THREE.Mesh(frameGeo, darkMetalMat);
      f.position.set(gx, 0.24, 0.215);
      head.add(f);
    });
    const bridgeGeo = track(new THREE.BoxGeometry(0.04, 0.012, 0.012));
    const bridge = new THREE.Mesh(bridgeGeo, darkMetalMat);
    bridge.position.set(0, 0.242, 0.218);
    head.add(bridge);
  }

  // Headphones with boom microphone arm
  if (look.hasHeadphones) {
    const bandGeo = track(new THREE.TorusGeometry(0.248, 0.019, 8, 24, Math.PI));
    const band = new THREE.Mesh(bandGeo, darkMetalMat);
    band.position.set(0, 0.25, -0.01);
    head.add(band);

    const cupGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 0.055, 16));
    cupGeo.rotateZ(Math.PI / 2);
    [-0.245, 0.245].forEach((hx) => {
      const cup = new THREE.Mesh(cupGeo, darkMetalMat);
      cup.position.set(hx, 0.22, -0.01);
      cup.castShadow = true;
      head.add(cup);
    });

    const micBoomGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.20, 6));
    micBoomGeo.rotateZ(Math.PI / 2.2);
    const micBoom = new THREE.Mesh(micBoomGeo, metalMat);
    micBoom.position.set(-0.18, 0.16, 0.14);
    micBoom.rotation.y = 0.72;
    const micTipGeo = track(new THREE.SphereGeometry(0.02, 8, 8));
    const micTip = new THREE.Mesh(micTipGeo, darkMetalMat);
    micTip.position.set(-0.10, 0.145, 0.215);
    head.add(micBoom, micTip);
  }

  // Construction Hard Hat with front badge plate
  if (look.hasHardHat) {
    const hatMat = track(new THREE.MeshStandardMaterial({
      color: ASSET_PALETTE.hardHatYellow,
      roughness: 0.22,
      metalness: 0.20,
    }));
    const domeGeo = track(new THREE.SphereGeometry(0.248, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56));
    const dome = new THREE.Mesh(domeGeo, hatMat);
    dome.position.set(0, 0.275, 0);
    dome.castShadow = true;
    head.add(dome);

    const brimGeo = track(new THREE.CylinderGeometry(0.285, 0.295, 0.028, 22));
    const brim = new THREE.Mesh(brimGeo, hatMat);
    brim.position.set(0, 0.28, 0.03);
    brim.castShadow = true;
    head.add(brim);

    const ribGeo = track(new THREE.BoxGeometry(0.062, 0.038, 0.42));
    const rib = new THREE.Mesh(ribGeo, hatMat);
    rib.position.set(0, 0.505, 0);
    head.add(rib);

    const lampGeo = track(new THREE.BoxGeometry(0.075, 0.052, 0.03));
    const lampMat = track(new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      emissive: '#FDE047',
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }));
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(0, 0.37, 0.238);
    head.add(lamp);
  }

  // Floating lightbulb indicator for 'think' action
  const thinkBulb = new THREE.Group();
  thinkBulb.position.set(0.26, 0.64, 0);
  thinkBulb.visible = false;
  const bulbGeo = track(new THREE.SphereGeometry(0.085, 14, 12));
  const bulbMat = track(new THREE.MeshStandardMaterial({
    color: '#FDE047',
    emissive: '#F59E0B',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  }));
  const bulb = new THREE.Mesh(bulbGeo, bulbMat);
  const baseGeo = track(new THREE.CylinderGeometry(0.038, 0.034, 0.055, 10));
  const base = new THREE.Mesh(baseGeo, metalMat);
  base.position.y = -0.09;
  thinkBulb.add(bulb, base);
  head.add(thinkBulb);

  // ── Arms (articulated shoulder + elbow + hand) ──────────────────────────────
  const upperArmGeo = track(new THREE.CapsuleGeometry(0.052, 0.16, 6, 12));
  const foreArmGeo = track(new THREE.CapsuleGeometry(0.046, 0.15, 6, 12));
  const handGeo = track(new THREE.SphereGeometry(0.052, 10, 10));

  function makeArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.36, 0);
    spine.add(shoulder);

    const upper = new THREE.Mesh(upperArmGeo, sleeveMat);
    upper.position.y = -0.11;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.22;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(foreArmGeo, sleeveMat);
    fore.position.y = -0.10;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(handGeo, handMat);
    hand.position.y = -0.20;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // ── Attached Action Props (toggled cleanly by procedural action solver) ─────
  // Brick held in front between both hands
  const carriedBrickGeo = track(new THREE.BoxGeometry(0.32, 0.15, 0.19));
  const carriedBrickMat = track(new THREE.MeshStandardMaterial({ color: ASSET_PALETTE.brickTerracotta, roughness: 0.72 }));
  const carriedBrick = new THREE.Mesh(carriedBrickGeo, carriedBrickMat);
  carriedBrick.position.set(0, 0.22, 0.36);
  carriedBrick.castShadow = true;
  carriedBrick.visible = false;
  spine.add(carriedBrick);

  // Heavy box carried in front
  const carriedBoxGeo = track(new THREE.BoxGeometry(0.40, 0.34, 0.34));
  const carriedBoxMat = track(new THREE.MeshStandardMaterial({ color: '#C49A6C', roughness: 0.8 }));
  const carriedBox = new THREE.Mesh(carriedBoxGeo, carriedBoxMat);
  carriedBox.position.set(0, 0.26, 0.38);
  carriedBox.castShadow = true;
  carriedBox.visible = false;
  spine.add(carriedBox);

  // Mason trowel in right hand
  const trowel = new THREE.Group();
  trowel.position.set(0, -0.22, 0.04);
  trowel.visible = false;
  const tHandleGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8));
  tHandleGeo.rotateX(Math.PI / 2);
  const tHandle = new THREE.Mesh(tHandleGeo, shoeMat);
  const tBladeGeo = track(new THREE.ConeGeometry(0.048, 0.13, 3));
  tBladeGeo.rotateX(Math.PI / 2);
  tBladeGeo.scale(1, 0.16, 1);
  const tBlade = new THREE.Mesh(tBladeGeo, metalMat);
  tBlade.position.z = 0.11;
  trowel.add(tHandle, tBlade);
  armR.elbow.add(trowel);

  // Shovel held across right hand
  const shovel = new THREE.Group();
  shovel.position.set(-0.04, -0.20, 0.05);
  shovel.visible = false;
  const shShaftGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.88, 8));
  shShaftGeo.rotateX(Math.PI / 2.2);
  const shShaft = new THREE.Mesh(shShaftGeo, shoeMat);
  shShaft.position.set(0, -0.04, 0.26);
  const shHeadGeo = track(new THREE.BoxGeometry(0.18, 0.02, 0.22));
  const shHead = new THREE.Mesh(shHeadGeo, metalMat);
  shHead.position.set(0, -0.10, 0.68);
  shovel.add(shShaft, shHead);
  armR.elbow.add(shovel);

  // Tablet with 'P' badge
  const tablet = new THREE.Group();
  tablet.position.set(0.02, -0.20, 0.10);
  tablet.visible = false;
  const tabTex = track(makePBadgeTexture());
  const tabGeo = track(new THREE.BoxGeometry(0.24, 0.18, 0.02));
  const tabMat = track(new THREE.MeshStandardMaterial({ map: tabTex, roughness: 0.35 }));
  const tabMesh = new THREE.Mesh(tabGeo, tabMat);
  tabMesh.rotation.x = -0.35;
  tablet.add(tabMesh);
  armR.elbow.add(tablet);

  // ── Legs (articulated hip + knee + knee patch + boot w/ sole & toe cap) ────
  const thighGeo = track(new THREE.CapsuleGeometry(0.068, 0.15, 6, 12));
  const shinGeo = track(new THREE.CapsuleGeometry(0.060, 0.15, 6, 12));
  const shoeGeo = track(new THREE.BoxGeometry(0.122, 0.072, 0.225));
  const soleGeo = track(new THREE.BoxGeometry(0.128, 0.024, 0.236));
  const soleMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 }));
  const kneePadGeo = track(new THREE.BoxGeometry(0.088, 0.075, 0.035));
  const kneePadMat = track(new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.72 }));

  function makeLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.085, -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.12;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.24;
    hip.add(knee);

    if (look.hasToolbelt) {
      const pad = new THREE.Mesh(kneePadGeo, kneePadMat);
      pad.position.set(0, 0.0, 0.056);
      knee.add(pad);
    }

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    shin.position.y = -0.11;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(0, -0.22, 0.045);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    knee.add(shoe);

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.position.set(0, -0.262, 0.045);
    knee.add(sole);

    return { hip, knee };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);

  const joints: CharacterJoints = {
    hips,
    spine,
    head,
    leftShoulder: armL.shoulder,
    leftElbow: armL.elbow,
    rightShoulder: armR.shoulder,
    rightElbow: armR.elbow,
    leftHip: legL.hip,
    leftKnee: legL.knee,
    rightHip: legR.hip,
    rightKnee: legR.knee,
    eyelidL,
    eyelidR,
    mouth,
  };

  const attached: CharacterAttachedProps = {
    carriedBrick,
    carriedBox,
    trowel,
    shovel,
    tablet,
    thinkBulb,
  };

  return {
    presetId,
    root,
    joints,
    attached,
    baseHipsY,
    currentAction: 'idle',
    blinkTimer: 2.2 + Math.random() * 2.5,
    blinkPhase: 0,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
