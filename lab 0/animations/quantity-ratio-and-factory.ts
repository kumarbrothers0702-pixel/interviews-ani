import * as THREE from 'three';
import { createDioramaBase, createLabelSprite } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createQuantityRatioEngine(
  question: AptitudeQuestion,
  initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isFactory = question.sceneVariant === 'factory';

  if (isFactory) {
    // Miniature animated factory floor
    group.add(createDioramaBase(6.6, 3.8, '#CBD5E1', '#334155', disposables));

    const beltGeo = new THREE.BoxGeometry(5.6, 0.14, 0.65);
    const beltMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.78 });
    const belt = new THREE.Mesh(beltGeo, beltMat);
    belt.position.set(0, 0.24, 0.65);
    belt.receiveShadow = true;
    group.add(belt);
    disposables.push(beltGeo, beltMat);

    const machGeo = new THREE.BoxGeometry(0.46, 0.85, 0.62);
    const machMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.35 });
    const capGeo = new THREE.BoxGeometry(0.48, 0.14, 0.64);
    const capMat = new THREE.MeshStandardMaterial({ color: '#CA8A04', roughness: 0.38 });
    const machines: THREE.Group[] = [];
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Group();
      const body = new THREE.Mesh(machGeo, machMat);
      body.position.y = 0.43;
      body.castShadow = true;
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.y = 0.90;
      m.add(body, cap);
      m.position.set(-2.6 + i * 0.58, 0, -0.45);
      group.add(m);
      machines.push(m);
    }
    disposables.push(machGeo, machMat, capGeo, capMat);

    const crateGeo = new THREE.BoxGeometry(0.28, 0.24, 0.28);
    const crateMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.58 });
    const crates: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const c = new THREE.Mesh(crateGeo, crateMat);
      c.position.set(-2.5 + i * 0.45, 0.42, 0.65);
      c.castShadow = true;
      group.add(c);
      crates.push(c);
    }
    disposables.push(crateGeo, crateMat);

    const lblMain = createLabelSprite('Factory', { subtext: 'PRODUCTION', accentHex: '#CA8A04', scaleX: 2.1, scaleY: 0.46 });
    lblMain.sprite.position.set(0, 1.92, 0);
    group.add(lblMain.sprite);

    const lblSub = createLabelSprite('0 items', { subtext: 'RATE', accentHex: '#059669', scaleX: 1.75, scaleY: 0.42 });
    lblSub.sprite.position.set(0, 0.85, 1.38);
    group.add(lblSub.sprite);

    return {
      group,
      update(progress, timeSec, solved) {
        const m = solved.metrics;
        const m1 = Math.round(m.m1 ?? 5);
        const h1 = m.h1 ?? 4;
        const m2 = Math.round(m.m2 ?? 8);
        const h2 = m.h2 ?? 6;
        const items1 = m.items1 ?? 200;
        const items2 = m.items2 ?? 480;
        const phase2 = progress >= 0.45;
        const activeCount = phase2 ? m2 : m1;

        machines.forEach((mach, i) => {
          const on = i < activeCount;
          mach.visible = on;
          if (on) {
            mach.position.y = Math.abs(Math.sin(timeSec * 6.5 + i * 0.7)) * 0.08;
          }
        });

        crates.forEach((c, i) => {
          const frac = ((timeSec * (phase2 ? 0.55 : 0.35) + i / crates.length) % 1);
          c.position.x = THREE.MathUtils.lerp(-2.7, 2.7, frac);
          c.visible = true;
        });

        const curItems = phase2
          ? Math.round(items2 * THREE.MathUtils.clamp((progress - 0.45) / 0.55, 0, 1))
          : Math.round(items1 * THREE.MathUtils.clamp(progress / 0.45, 0, 1));

        lblMain.update(
          phase2 ? `${m2} Machines × ${h2} hrs` : `${m1} Machines × ${h1} hrs`,
          phase2 ? 'TARGET SCENARIO' : 'BASELINE SCENARIO',
          phase2 ? '#059669' : '#CA8A04',
        );
        lblSub.update(`${curItems} items`, `${m.perMachHr ?? 10} items/mach-hr`, '#059669');
      },
      dispose() {
        lblMain.dispose();
        lblSub.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // Q13: Dividing money bundles in a ratio
  group.add(createDioramaBase(6.2, 3.6, '#E8E4DA', '#334155', disposables));

  const trayGeo = new THREE.BoxGeometry(2.1, 0.08, 1.3);
  const trayMatA = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.55 });
  const trayMatB = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.55 });
  const trayA = new THREE.Mesh(trayGeo, trayMatA);
  trayA.position.set(-1.55, 0.04, 0.55);
  trayA.receiveShadow = true;
  const trayB = new THREE.Mesh(trayGeo, trayMatB);
  trayB.position.set(1.55, 0.04, 0.55);
  trayB.receiveShadow = true;
  group.add(trayA, trayB);
  disposables.push(trayGeo, trayMatA, trayMatB);

  const bundleGeo = new THREE.BoxGeometry(0.46, 0.24, 0.34);
  const bundleMat = new THREE.MeshStandardMaterial({ color: '#EAB308', metalness: 0.62, roughness: 0.26 });
  const bundleGroup = new THREE.Group();
  group.add(bundleGroup);
  disposables.push(bundleGeo, bundleMat);

  const bundles: Array<{ mesh: THREE.Mesh; startPos: THREE.Vector3; endPos: THREE.Vector3 }> = [];
  let lastKey = '';
  const rebuildBundles = (solved: SolvedQuestionData) => {
    const pA = Math.round(solved.metrics.partA ?? 3);
    const pB = Math.round(solved.metrics.partB ?? 4);
    const total = pA + pB;
    const key = `${pA}|${pB}`;
    if (key === lastKey) return;
    lastKey = key;

    while (bundleGroup.children.length > 0) bundleGroup.remove(bundleGroup.children[0]);
    bundles.length = 0;

    for (let i = 0; i < total; i++) {
      const m = new THREE.Mesh(bundleGeo, bundleMat);
      m.castShadow = true;
      const sx = -((total - 1) * 0.56) / 2 + i * 0.56;
      const startPos = new THREE.Vector3(sx, 0.14, -0.82);

      let endPos: THREE.Vector3;
      if (i < pA) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        endPos = new THREE.Vector3(-2.12 + col * 0.56, 0.20 + row * 0.26, 0.55);
      } else {
        const j = i - pA;
        const col = j % 3;
        const row = Math.floor(j / 3);
        endPos = new THREE.Vector3(0.98 + col * 0.56, 0.20 + row * 0.26, 0.55);
      }

      m.position.copy(startPos);
      bundleGroup.add(m);
      bundles.push({ mesh: m, startPos, endPos });
    }
  };
  rebuildBundles(initialSolved);

  const lblTop = createLabelSprite('Share', { subtext: 'EQUAL BUNDLES', accentHex: '#CA8A04', scaleX: 1.9, scaleY: 0.44 });
  lblTop.sprite.position.set(0, 1.95, -0.6);
  const lblA = createLabelSprite('A', { subtext: 'SHARE A', accentHex: '#2563EB', scaleX: 1.35, scaleY: 0.42 });
  lblA.sprite.position.set(-1.55, 1.25, 0.55);
  const lblB = createLabelSprite('B', { subtext: 'SHARE B', accentHex: '#D97706', scaleX: 1.35, scaleY: 0.42 });
  lblB.sprite.position.set(1.55, 1.25, 0.55);
  group.add(lblTop.sprite, lblA.sprite, lblB.sprite);

  return {
    group,
    update(progress, _t, solved) {
      rebuildBundles(solved);
      const m = solved.metrics;
      const moveT = THREE.MathUtils.clamp((progress - 0.18) / 0.72, 0, 1);
      const ease = 1 - Math.pow(1 - moveT, 3);

      bundles.forEach((b, i) => {
        const stagger = THREE.MathUtils.clamp((ease * 1.3 - (i / bundles.length) * 0.3), 0, 1);
        b.mesh.position.lerpVectors(b.startPos, b.endPos, stagger);
        b.mesh.position.y += Math.sin(stagger * Math.PI) * 0.45;
      });

      lblTop.update(`1 Bundle = ₹${Math.round(m.onePart ?? 120)}`, `${(m.partA ?? 3) + (m.partB ?? 4)} EQUAL GROUPS`, '#CA8A04');
      lblA.update(`₹${Math.round(m.shareA ?? 360)}`, `A (${m.partA} PARTS)`, '#2563EB');
      lblB.update(`₹${Math.round(m.shareB ?? 480)}`, `B (${m.partB} PARTS)`, '#D97706');
    },
    dispose() {
      lblTop.dispose();
      lblA.dispose();
      lblB.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
