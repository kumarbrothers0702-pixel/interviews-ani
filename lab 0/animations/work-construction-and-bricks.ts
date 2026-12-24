import * as THREE from 'three';
import { createDioramaBase, createLabelSprite, createMiniCharacter } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createWorkConstructionEngine(
  question: AptitudeQuestion,
  initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isLeaves = question.sceneVariant === 'leaves';

  // Concrete & sand construction pad diorama
  group.add(createDioramaBase(6.2, 4.0, '#D7CDB8', '#4A4E57', disposables));

  const slabGeo = new THREE.BoxGeometry(3.8, 0.08, 0.56);
  const slabMat = new THREE.MeshStandardMaterial({ color: '#949BA4', roughness: 0.88 });
  const slab = new THREE.Mesh(slabGeo, slabMat);
  slab.position.set(0, 0.04, -0.35);
  slab.receiveShadow = true;
  group.add(slab);
  disposables.push(slabGeo, slabMat);

  // Subtle steel scaffolding poles framing the wall
  const poleGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.35, 10);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.72, roughness: 0.35 });
  [-2.05, 2.05].forEach((px) => {
    const p = new THREE.Mesh(poleGeo, poleMat);
    p.position.set(px, 1.18, -0.55);
    p.castShadow = true;
    group.add(p);
  });
  const barGeo = new THREE.CylinderGeometry(0.024, 0.024, 4.2, 10);
  barGeo.rotateZ(Math.PI / 2);
  const bar = new THREE.Mesh(barGeo, poleMat);
  bar.position.set(0, 2.32, -0.55);
  group.add(bar);
  disposables.push(poleGeo, poleMat, barGeo);

  // Two miniature construction workers with distinct brick colors
  const workerA = createMiniCharacter('#D97706', '#F4D1AE', disposables, { hatHex: '#F59E0B', scale: 1.08 });
  workerA.position.set(-2.32, 0, 0.38);
  workerA.rotation.y = 0.65;
  group.add(workerA);

  const workerB = createMiniCharacter('#2563EB', '#EAB996', disposables, { hatHex: '#3B82F6', scale: 1.08 });
  workerB.position.set(2.32, 0, 0.38);
  workerB.rotation.y = -0.65;
  group.add(workerB);

  // Brick palette (amber for A, cobalt for B)
  const matA = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.62 });
  const matB = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.62 });
  const brickGeo = new THREE.BoxGeometry(0.42, 0.24, 0.38);
  disposables.push(matA, matB, brickGeo);

  const bricksGroup = new THREE.Group();
  group.add(bricksGroup);

  const brickMeshes: Array<{ mesh: THREE.Mesh; owner: 'A' | 'B'; targetY: number; appearAt: number }> = [];

  const labelDay = createLabelSprite('Day 0', { subtext: 'ELAPSED', accentHex: '#F59E0B', scaleX: 1.45, scaleY: 0.44 });
  labelDay.sprite.position.set(0, 2.78, -0.3);
  group.add(labelDay.sprite);

  const labelA = createLabelSprite('A', { subtext: 'RATE', accentHex: '#F59E0B', scaleX: 1.25, scaleY: 0.40 });
  labelA.sprite.position.set(-2.32, 1.42, 0.38);
  group.add(labelA.sprite);

  const labelB = createLabelSprite('B', { subtext: 'RATE', accentHex: '#3B82F6', scaleX: 1.25, scaleY: 0.40 });
  labelB.sprite.position.set(2.32, 1.42, 0.38);
  group.add(labelB.sprite);

  const labelProgress = createLabelSprite('0 / 0', { subtext: 'UNITS BUILT', accentHex: '#10B981', scaleX: 1.55, scaleY: 0.44 });
  labelProgress.sprite.position.set(0, 0.42, 1.32);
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

    // Schedule deterministic brick placement order from math rates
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

  return {
    group,
    update(progress, timeSec, solved) {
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

      // Worker subtle animation + A leaves scene in Q2
      workerA.position.x = THREE.MathUtils.lerp(-2.32, -3.55, aLeft ? THREE.MathUtils.clamp((curDay - togDays) / 1.2, 0, 1) : 0);
      workerA.visible = !(isLeaves && curDay > togDays + 1.15);
      workerA.position.y = !aLeft && progress > 0 && progress < 1 ? Math.abs(Math.sin(timeSec * 6)) * 0.04 : 0;
      workerB.position.y = progress > 0 && progress < 1 ? Math.abs(Math.cos(timeSec * 5.2)) * 0.04 : 0;

      labelDay.update(`Day ${curDay.toFixed(1)}`, isLeaves && aLeft ? 'A LEFT · B SOLO' : 'ELAPSED', isLeaves && aLeft ? '#3B82F6' : '#F59E0B');
      labelA.update(`${Number(rA.toFixed(1))} u/day`, aLeft ? 'WORKER A (LEFT)' : 'WORKER A', aLeft ? '#64748B' : '#F59E0B');
      labelB.update(`${Number(rB.toFixed(1))} u/day`, 'WORKER B', '#3B82F6');
      labelProgress.update(`${Math.min(total, placedCount)} / ${total}`, `REMAINING: ${Math.max(0, total - placedCount)}`, '#10B981');
    },
    dispose() {
      labelDay.dispose();
      labelA.dispose();
      labelB.dispose();
      labelProgress.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
