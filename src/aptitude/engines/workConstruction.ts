import * as THREE from 'three';
import {
  createBrickPalletProp,
  createBucketAndConeProp,
  createModularCharacter,
  createScaffoldingProp,
  createWheelbarrowProp,
  dampCharacterYaw,
  updateCharacterRig,
} from '../../characters';
import { createDioramaBase, createLabelSprite } from '../labels';
import { AptitudeQuestion, SolvedQuestionData } from '../types';
import { SimulationEngineInstance } from './types';

export function createWorkConstructionEngine(
  question: AptitudeQuestion,
  initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isLeaves = question.sceneVariant === 'leaves';

  // Richer dark-contrast construction pad diorama
  group.add(createDioramaBase(7.2, 4.4, '#2A3342', '#141B26', disposables));

  const slabGeo = new THREE.BoxGeometry(3.8, 0.08, 0.56);
  const slabMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.86 });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.set(0, 0.04, -0.35);
  slab.receiveShadow = true;
  group.add(slab);
  disposables.push(slabGeo, slabMat);

  // Modular construction props from the asset library
  const scaffold = createScaffoldingProp(disposables);
  scaffold.position.set(-2.55, 0, -1.25);
  scaffold.scale.setScalar(0.82);
  group.add(scaffold);

  const pallet = createBrickPalletProp(disposables);
  pallet.position.set(2.55, 0, -1.25);
  pallet.scale.setScalar(0.85);
  group.add(pallet);

  const bucketCone = createBucketAndConeProp(disposables);
  bucketCone.position.set(0, 0, 1.35);
  group.add(bucketCone);

  const barrow = createWheelbarrowProp(disposables);
  barrow.group.position.set(-1.35, 0, 1.25);
  barrow.group.rotation.y = 0.65;
  barrow.group.scale.setScalar(0.82);
  group.add(barrow.group);

  // Articulated pure-code 3D construction workers (oriented cleanly toward wall)
  const workerA = createModularCharacter('worker-orange', { scale: 1.02 });
  workerA.root.position.set(-2.15, 0, 0.35);
  workerA.root.rotation.y = Math.atan2(1.0, -0.7);
  group.add(workerA.root);

  const workerB = createModularCharacter('worker-blue', { scale: 1.02 });
  workerB.root.position.set(2.15, 0, 0.35);
  workerB.root.rotation.y = Math.atan2(-1.0, -0.7);
  group.add(workerB.root);

  // Deep vibrant brick palette (amber-orange for A, cobalt-blue for B)
  const matA = new THREE.MeshStandardMaterial({ color: '#E8630A', roughness: 0.56 });
  const matB = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.56 });
  const brickGeo = new THREE.BoxGeometry(0.42, 0.24, 0.38);
  disposables.push(matA, matB, brickGeo);

  const bricksGroup = new THREE.Group();
  group.add(bricksGroup);

  const brickMeshes: Array<{ mesh: THREE.Mesh; owner: 'A' | 'B'; targetY: number; appearAt: number }> = [];

  const labelDay = createLabelSprite('Day 0', { subtext: 'ELAPSED', accentHex: '#F59E0B', scaleX: 1.45, scaleY: 0.44 });
  labelDay.sprite.position.set(0, 2.72, -0.3);
  group.add(labelDay.sprite);

  const labelA = createLabelSprite('A', { subtext: 'RATE', accentHex: '#F59E0B', scaleX: 1.25, scaleY: 0.40 });
  labelA.sprite.position.set(-2.15, 1.68, 0.35);
  group.add(labelA.sprite);

  const labelB = createLabelSprite('B', { subtext: 'RATE', accentHex: '#3B82F6', scaleX: 1.25, scaleY: 0.40 });
  labelB.sprite.position.set(2.15, 1.68, 0.35);
  group.add(labelB.sprite);

  const labelProgress = createLabelSprite('0 / 0', { subtext: 'UNITS BUILT', accentHex: '#10B981', scaleX: 1.55, scaleY: 0.44 });
  labelProgress.sprite.position.set(0, 0.48, 1.85);
  group.add(labelProgress.sprite);

  let builtKey = '';
  const rebuildBricks = (solved: SolvedQuestionData) => {
    const m = solved.metrics;
    const total = Math.max(6, Math.round(m.totalWork ?? 36));
    const rA = m.rateA ?? 3;
    const rB = m.rateB ?? 2;
    const totalDays = m.totalDays ?? 7.2;
    const togetherDays = m.togetherDays ?? totalDays;
    const key = `${total}|${rA}|${rB}|${totalDays.toFixed(2)}|${togetherDays.toFixed(2)}`;
    if (key === builtKey) return;
    builtKey = key;

    while (bricksGroup.children.length > 0) {
      bricksGroup.remove(bricksGroup.children[0]);
    }
    brickMeshes.length = 0;

    const order: Array<{ owner: 'A' | 'B'; day: number }> = [];
    const maxSteps = total;
    let unitsA = 0;
    let unitsB = 0;
    const stepDays = 1 / Math.max(1, rA + rB);
    for (let d = 0; d < totalDays + 0.5 && order.length < maxSteps; d += stepDays) {
      const aActive = !isLeaves || d <= togetherDays + 1e-4;
      const targetA = aActive ? Math.min(togetherDays, d) * rA : togetherDays * rA;
      const targetB = d * rB;
      if (aActive && targetA >= unitsA + 0.99 && order.length < maxSteps) {
        unitsA += 1;
        order.push({ owner: 'A', day: d });
      }
      if (targetB >= unitsB + 0.99 && order.length < maxSteps) {
        unitsB += 1;
        order.push({ owner: 'B', day: d });
      }
    }
    while (order.length < maxSteps) {
      order.push({ owner: 'B', day: totalDays });
    }

    const cols = Math.min(9, Math.max(6, Math.ceil(Math.sqrt(total * 1.8))));
    const brickSpacingX = 3.45 / cols;
    const brickW = Math.min(0.42, brickSpacingX * 0.9);

    order.forEach((item, idx) => {
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const x = -((cols - 1) * brickSpacingX) / 2 + col * brickSpacingX;
      const targetY = 0.21 + row * 0.26;
      const mesh = new THREE.Mesh(brickGeo, item.owner === 'A' ? matA : matB);
      mesh.scale.set(brickW / 0.42, 1, 1);
      mesh.position.set(x, targetY, -0.35);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      bricksGroup.add(mesh);
      brickMeshes.push({
        mesh,
        owner: item.owner,
        targetY,
        appearAt: Math.min(0.98, item.day / Math.max(0.01, totalDays)),
      });
    });
  };

  rebuildBricks(initialSolved);
  let lastTimeSec = 0;
  let lastProgress = -1;
  let movingHold = 0;

  return {
    group,
    update(progress, timeSec, solved) {
      const dt = Math.min(0.05, Math.max(0.008, timeSec - lastTimeSec));
      lastTimeSec = timeSec;

      const deltaP = lastProgress < 0 ? 0 : progress - lastProgress;
      if (Math.abs(deltaP) > 1e-5) movingHold = 0.2;
      else movingHold = Math.max(0, movingHold - dt);
      const isPlaying = movingHold > 0;
      lastProgress = progress;

      rebuildBricks(solved);
      const m = solved.metrics;
      const total = Math.round(m.totalWork ?? 36);
      const totalDays = m.totalDays ?? 7.2;
      const togDays = m.togetherDays ?? totalDays;
      const rA = m.rateA ?? 3;
      const rB = m.rateB ?? 2;

      const curDay = progress * totalDays;
      const aLeft = isLeaves && curDay > togDays;

      let placedCount = 0;
      for (let i = 0; i < brickMeshes.length; i++) {
        const b = brickMeshes[i];
        const visible = progress >= b.appearAt - 0.002;
        b.mesh.visible = visible;
        if (visible) {
          placedCount += 1;
          const dropT = THREE.MathUtils.clamp((progress - (b.appearAt - 0.002)) / 0.06, 0, 1);
          const ease = 1 - Math.pow(1 - dropT, 3);
          b.mesh.position.y = b.targetY + (1 - ease) * 0.55;
        }
      }

      // Compute exact positions & true facing directions
      if (!isPlaying || progress <= 0.001 || progress >= 0.999) {
        // Paused / start / end: grounded calm stance facing the brick wall — never walking in place!
        if (aLeft) {
          const leaveT = THREE.MathUtils.clamp((curDay - togDays) / 1.25, 0, 1);
          workerA.root.position.set(THREE.MathUtils.lerp(-2.15, -3.55, leaveT), 0, 0.35);
          workerA.root.visible = leaveT < 0.96;
          dampCharacterYaw(workerA, -Math.PI / 2, dt, 10);
          updateCharacterRig(workerA, 'idle', timeSec, dt, { staticPose: true });
        } else {
          workerA.root.visible = true;
          dampCharacterYaw(workerA, Math.atan2(-0.8 - workerA.root.position.x, -0.35 - workerA.root.position.z), dt, 10);
          updateCharacterRig(workerA, progress >= 0.999 ? 'wave' : 'carry_brick', timeSec, dt, { staticPose: true });
        }
        dampCharacterYaw(workerB, Math.atan2(0.8 - workerB.root.position.x, -0.35 - workerB.root.position.z), dt, 10);
        updateCharacterRig(workerB, progress >= 0.999 ? 'wave' : 'idle', timeSec, dt, { staticPose: true });
      } else {
        // Active playback: face true travel direction while walking, face wall when laying!
        if (aLeft) {
          const leaveT = THREE.MathUtils.clamp((curDay - togDays) / 1.25, 0, 1);
          workerA.root.position.set(THREE.MathUtils.lerp(-2.15, -3.7, leaveT), 0, 0.35);
          workerA.root.visible = leaveT < 0.96;
          dampCharacterYaw(workerA, -Math.PI / 2, dt, 12);
          updateCharacterRig(workerA, 'walk', timeSec, dt);
        } else {
          workerA.root.visible = true;
          const cycA = (progress * 5.0) % 1;
          if (cycA < 0.45) {
            const targetX = THREE.MathUtils.lerp(-2.35, -1.25, cycA / 0.45);
            const dx = targetX - workerA.root.position.x;
            workerA.root.position.x = targetX;
            if (Math.abs(dx) > 0.001) dampCharacterYaw(workerA, Math.atan2(dx, -0.15), dt, 12);
            updateCharacterRig(workerA, 'carry_brick', timeSec, dt);
          } else {
            dampCharacterYaw(workerA, Math.atan2(-1.0 - workerA.root.position.x, -0.35 - 0.35), dt, 12);
            updateCharacterRig(workerA, 'lay_bricks', timeSec, dt);
          }
        }

        const cycB = (progress * 4.5) % 1;
        if (cycB < 0.4) {
          const targetX = THREE.MathUtils.lerp(2.35, 1.25, cycB / 0.4);
          const dx = targetX - workerB.root.position.x;
          workerB.root.position.x = targetX;
          if (Math.abs(dx) > 0.001) dampCharacterYaw(workerB, Math.atan2(dx, -0.15), dt, 12);
          updateCharacterRig(workerB, 'carry_brick', timeSec, dt);
        } else {
          dampCharacterYaw(workerB, Math.atan2(1.0 - workerB.root.position.x, -0.35 - 0.35), dt, 12);
          updateCharacterRig(workerB, 'lay_bricks', timeSec, dt);
        }
      }

      labelDay.update(`Day ${curDay.toFixed(1)}`, isLeaves && aLeft ? 'A LEFT · B SOLO' : 'ELAPSED', isLeaves && aLeft ? '#3B82F6' : '#F59E0B');
      labelA.update(`${Number(rA.toFixed(1))} u/day`, aLeft ? 'WORKER A (LEFT)' : 'WORKER A', aLeft ? '#64748B' : '#F59E0B');
      labelB.update(`${Number(rB.toFixed(1))} u/day`, 'WORKER B', '#3B82F6');
      labelProgress.update(`${Math.min(total, placedCount)} / ${total}`, `REMAINING: ${Math.max(0, total - placedCount)}`, '#10B981');
    },
    dispose() {
      workerA.dispose();
      workerB.dispose();
      labelDay.dispose();
      labelA.dispose();
      labelB.dispose();
      labelProgress.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
