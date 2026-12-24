import * as THREE from 'three';
import { CharacterAction, ModularCharacterRig } from './types';

function dampRot(target: THREE.Euler, x: number, y: number, z: number, lambda: number, dt: number): void {
  target.x = THREE.MathUtils.damp(target.x, x, lambda, dt);
  target.y = THREE.MathUtils.damp(target.y, y, lambda, dt);
  target.z = THREE.MathUtils.damp(target.z, z, lambda, dt);
}

/**
 * Smoothly rotates a character around Y to face `targetYaw` along the shortest arc.
 */
export function dampCharacterYaw(
  rig: ModularCharacterRig,
  targetYaw: number,
  dt: number,
  speed = 10,
): void {
  let diff = targetYaw - rig.root.rotation.y;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  rig.root.rotation.y += diff * Math.min(1, dt * speed);
}

/**
 * 100% pure-code procedural kinematics & pose solver.
 * Smoothly blends joint rotations, hip heights, blinking, breathing,
 * and hand-attached props. Set `staticPose: true` for stationary display
 * characters so they hold props naturally without walking in place.
 */
export function updateCharacterRig(
  rig: ModularCharacterRig,
  action: CharacterAction,
  timeSec: number,
  dt: number,
  options?: { speed?: number; staticPose?: boolean },
): void {
  rig.currentAction = action;
  const j = rig.joints;
  const p = rig.attached;
  const spd = options?.speed ?? 1;
  const staticPose = options?.staticPose ?? false;
  const d = Math.min(0.05, Math.max(0.004, dt));
  const lam = 12;

  // Natural blinking
  rig.blinkTimer -= d;
  if (rig.blinkTimer <= 0) {
    rig.blinkPhase += d * 7.5;
    if (rig.blinkPhase >= Math.PI) {
      rig.blinkPhase = 0;
      rig.blinkTimer = 2.6 + Math.sin(timeSec * 1.7 + rig.root.id) * 0.9 + 1.1;
    }
    const lidScale = 0.1 + Math.sin(rig.blinkPhase) * 4.4;
    j.eyelidL.scale.y = lidScale;
    j.eyelidR.scale.y = lidScale;
  } else {
    j.eyelidL.scale.y = 0.1;
    j.eyelidR.scale.y = 0.1;
  }

  // Toggle contextual attached props purely from action state
  p.carriedBrick.visible = action === 'carry_brick';
  p.carriedBox.visible = action === 'carry_heavy';
  p.trowel.visible = action === 'lay_bricks';
  p.shovel.visible = action === 'shovel';
  p.tablet.visible = action === 'tablet';
  p.thinkBulb.visible = action === 'think';

  let hipsY = rig.baseHipsY;
  let spineX = 0;
  let spineY = 0;
  let spineZ = 0;
  let headX = 0;
  let headY = 0;
  let headZ = 0;

  let lShX = 0;
  let lShZ = 0.12;
  let lElX = -0.16;
  let rShX = 0;
  let rShZ = -0.12;
  let rElX = -0.16;

  let lHipX = 0;
  let lKnX = 0;
  let rHipX = 0;
  let rKnX = 0;

  const breath = Math.sin(timeSec * 2.2 + rig.root.id * 0.5) * 0.025;

  switch (action) {
    case 'idle': {
      hipsY = rig.baseHipsY + breath * 0.35;
      spineX = breath * 0.8;
      headY = Math.sin(timeSec * 0.85 + rig.root.id) * 0.08;
      lShX = breath * 1.1;
      rShX = -breath * 1.1;
      break;
    }

    case 'walk': {
      if (staticPose) {
        hipsY = rig.baseHipsY + breath * 0.3;
        spineX = breath * 0.7;
        headY = Math.sin(timeSec * 0.7 + rig.root.id) * 0.06;
        break;
      }
      const t = timeSec * 6.4 * spd;
      const swing = Math.sin(t);
      const lift = Math.abs(Math.sin(t));
      hipsY = rig.baseHipsY + lift * 0.044;
      spineX = 0.07;
      spineY = swing * 0.10;
      headY = -swing * 0.05;

      lHipX = swing * 0.56;
      lKnX = Math.max(0, -Math.sin(t + 0.6)) * 0.66;
      rHipX = -swing * 0.56;
      rKnX = Math.max(0, Math.sin(t + 0.6)) * 0.66;

      lShX = -swing * 0.52;
      lElX = -0.34;
      rShX = swing * 0.52;
      rElX = -0.34;
      break;
    }

    case 'run': {
      if (staticPose) {
        hipsY = rig.baseHipsY + breath * 0.3;
        spineX = 0.16;
        lShX = -0.5;
        lElX = -1.1;
        rShX = 0.4;
        rElX = -1.0;
        break;
      }
      const t = timeSec * 10.6 * spd;
      const swing = Math.sin(t);
      hipsY = rig.baseHipsY + Math.abs(Math.sin(t)) * 0.088;
      spineX = 0.25;
      spineY = swing * 0.15;
      headX = -0.18;

      lHipX = swing * 0.88;
      lKnX = Math.max(0.15, -Math.sin(t + 0.55)) * 1.16;
      rHipX = -swing * 0.88;
      rKnX = Math.max(0.15, Math.sin(t + 0.55)) * 1.16;

      lShX = -swing * 0.86;
      lElX = -1.25;
      rShX = swing * 0.86;
      rElX = -1.25;
      break;
    }

    case 'carry_brick': {
      const t = timeSec * 5.2 * spd;
      const swing = staticPose ? 0 : Math.sin(t);
      hipsY = rig.baseHipsY + (staticPose ? breath * 0.28 : Math.abs(Math.sin(t)) * 0.032);
      spineX = 0.12;

      lHipX = swing * 0.44;
      lKnX = staticPose ? 0.06 : Math.max(0, -Math.sin(t + 0.6)) * 0.48;
      rHipX = -swing * 0.44;
      rKnX = staticPose ? 0.06 : Math.max(0, Math.sin(t + 0.6)) * 0.48;

      lShX = -0.78;
      lShZ = -0.14;
      lElX = -0.85;
      rShX = -0.78;
      rShZ = 0.14;
      rElX = -0.85;
      break;
    }

    case 'carry_heavy': {
      const t = timeSec * 4.2 * spd;
      const swing = staticPose ? 0 : Math.sin(t);
      hipsY = rig.baseHipsY - 0.015 + (staticPose ? breath * 0.22 : Math.abs(Math.sin(t)) * 0.024);
      spineX = -0.11;
      spineZ = swing * 0.04;

      lHipX = swing * 0.36;
      lKnX = staticPose ? 0.08 : Math.max(0, -Math.sin(t + 0.5)) * 0.44;
      rHipX = -swing * 0.36;
      rKnX = staticPose ? 0.08 : Math.max(0, Math.sin(t + 0.5)) * 0.44;

      lShX = -1.05;
      lShZ = -0.26;
      lElX = -0.72;
      rShX = -1.05;
      rShZ = 0.26;
      rElX = -0.72;
      break;
    }

    case 'push_wheelbarrow': {
      const t = timeSec * 5.2 * spd;
      const swing = staticPose ? 0 : Math.sin(t);
      hipsY = rig.baseHipsY - 0.03 + (staticPose ? breath * 0.2 : Math.abs(Math.sin(t)) * 0.032);
      spineX = 0.27;
      headX = -0.17;

      lHipX = swing * 0.45;
      lKnX = staticPose ? 0.08 : Math.max(0.05, -Math.sin(t + 0.6)) * 0.55;
      rHipX = -swing * 0.45;
      rKnX = staticPose ? 0.08 : Math.max(0.05, Math.sin(t + 0.6)) * 0.55;

      lShX = -0.92;
      lShZ = 0.10;
      lElX = -0.28;
      rShX = -0.92;
      rShZ = -0.10;
      rElX = -0.28;
      break;
    }

    case 'lay_bricks': {
      const beat = staticPose ? 0.15 : Math.sin(timeSec * 5.5 * spd);
      hipsY = rig.baseHipsY - 0.09;
      spineX = 0.30 + beat * 0.07;
      headX = 0.16;
      lHipX = -0.42;
      lKnX = 0.68;
      rHipX = -0.42;
      rKnX = 0.68;

      lShX = -0.75;
      lElX = -0.65;
      rShX = -1.08 + beat * 0.36;
      rElX = -0.55 + (staticPose ? 0 : Math.cos(timeSec * 5.5 * spd) * 0.28);
      break;
    }

    case 'shovel': {
      const cycle = staticPose ? 0 : Math.sin(timeSec * 3.8 * spd);
      hipsY = rig.baseHipsY - 0.04;
      spineX = 0.26 + cycle * 0.16;
      spineY = cycle * 0.20;
      lHipX = -0.26;
      lKnX = 0.34;
      rHipX = 0.16;
      rKnX = 0.10;

      lShX = -0.95 + cycle * 0.28;
      lElX = -0.42;
      rShX = -0.55 + cycle * 0.25;
      rElX = -0.78;
      break;
    }

    case 'sit': {
      hipsY = rig.baseHipsY - 0.19;
      spineX = -0.05 + breath * 0.6;
      lHipX = -1.48;
      lKnX = 1.52;
      rHipX = -1.48;
      rKnX = 1.52;
      lShX = -0.48;
      lElX = -0.75;
      rShX = -0.48;
      rElX = -0.75;
      break;
    }

    case 'think': {
      hipsY = rig.baseHipsY + breath * 0.3;
      headZ = 0.12;
      headX = -0.10 + Math.sin(timeSec * 1.4) * 0.04;
      lShX = -0.35;
      lElX = -0.9;
      rShX = -1.42;
      rShZ = 0.25;
      rElX = -1.55;
      p.thinkBulb.position.y = 0.62 + Math.sin(timeSec * 3.2) * 0.04;
      p.thinkBulb.rotation.y = timeSec * 1.4;
      break;
    }

    case 'present': {
      const g = Math.sin(timeSec * 3.0 * spd);
      hipsY = rig.baseHipsY + breath * 0.3;
      spineY = g * 0.14;
      headY = g * 0.10;
      lShX = -1.15;
      lShZ = 0.55 + g * 0.18;
      lElX = -0.32;
      rShX = -0.45;
      rElX = -0.55;
      break;
    }

    case 'tablet': {
      hipsY = rig.baseHipsY + breath * 0.25;
      headX = 0.26;
      lShX = -0.92;
      lShZ = -0.18;
      lElX = -0.88 + Math.sin(timeSec * 4.8) * 0.11;
      rShX = -0.96;
      rShZ = 0.16;
      rElX = -0.82;
      break;
    }

    case 'wave': {
      const w = Math.sin(timeSec * 7.6 * spd);
      hipsY = rig.baseHipsY + breath * 0.3;
      headZ = -0.06;
      lShX = -0.12;
      lShZ = 0.16;
      rShX = -2.45;
      rShZ = -0.35 + w * 0.32;
      rElX = -0.38;
      break;
    }
  }

  j.hips.position.y = THREE.MathUtils.damp(j.hips.position.y, hipsY, lam, d);
  dampRot(j.spine.rotation, spineX, spineY, spineZ, lam, d);
  dampRot(j.head.rotation, headX, headY, headZ, lam, d);

  dampRot(j.leftShoulder.rotation, lShX, 0, lShZ, lam, d);
  dampRot(j.leftElbow.rotation, lElX, 0, 0, lam, d);
  dampRot(j.rightShoulder.rotation, rShX, 0, rShZ, lam, d);
  dampRot(j.rightElbow.rotation, rElX, 0, 0, lam, d);

  dampRot(j.leftHip.rotation, lHipX, 0, 0, lam, d);
  dampRot(j.leftKnee.rotation, lKnX, 0, 0, lam, d);
  dampRot(j.rightHip.rotation, rHipX, 0, 0, lam, d);
  dampRot(j.rightKnee.rotation, rKnX, 0, 0, lam, d);
}

/**
 * Moves a character rig smoothly toward (targetX, targetZ), rotating smoothly
 * to face the exact travel direction. Returns true when arrived within `threshold`.
 */
export function moveCharacterToward(
  rig: ModularCharacterRig,
  targetX: number,
  targetZ: number,
  dt: number,
  moveSpeed: number,
  threshold = 0.08,
): boolean {
  const dx = targetX - rig.root.position.x;
  const dz = targetZ - rig.root.position.z;
  const dist = Math.hypot(dx, dz);
  if (dist <= threshold) return true;

  const step = Math.min(dist, moveSpeed * dt);
  rig.root.position.x += (dx / dist) * step;
  rig.root.position.z += (dz / dist) * step;

  dampCharacterYaw(rig, Math.atan2(dx, dz), dt, 10);
  return false;
}
