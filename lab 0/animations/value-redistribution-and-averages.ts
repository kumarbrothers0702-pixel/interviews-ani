import * as THREE from 'three';
import { createDioramaBase, createLabelSprite } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createValueRedistributionEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isRemove = question.sceneVariant === 'remove_value';
  const totalSlots = isRemove ? 8 : 6;

  group.add(createDioramaBase(6.4, 3.6, '#E4E7F2', '#334155', disposables));

  const barGeo = new THREE.BoxGeometry(0.56, 1, 0.56);
  barGeo.translate(0, 0.5, 0);
  const baseMat = new THREE.MeshStandardMaterial({ color: '#4F46E5', roughness: 0.42 });
  const highlightMat = new THREE.MeshStandardMaterial({ color: isRemove ? '#DC2626' : '#10B981', roughness: 0.38 });
  const meanLineGeo = new THREE.BoxGeometry(5.6, 0.035, 0.06);
  const meanLineMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
  const meanLine = new THREE.Mesh(meanLineGeo, meanLineMat);
  meanLine.position.set(0, 1.0, 0.38);
  group.add(meanLine);
  disposables.push(barGeo, baseMat, highlightMat, meanLineGeo, meanLineMat);

  const towers: THREE.Mesh[] = [];
  const spacing = 5.1 / totalSlots;
  for (let i = 0; i < totalSlots; i++) {
    const m = new THREE.Mesh(barGeo, i === totalSlots - 1 ? highlightMat : baseMat);
    const x = -((totalSlots - 1) * spacing) / 2 + i * spacing;
    m.position.set(x, 0.02, 0);
    m.castShadow = true;
    group.add(m);
    towers.push(m);
  }

  const lblMain = createLabelSprite('Average', { subtext: 'REDISTRIBUTION', accentHex: '#4F46E5', scaleX: 2.1, scaleY: 0.46 });
  lblMain.sprite.position.set(0, 2.52, 0);
  group.add(lblMain.sprite);

  return {
    group,
    update(progress, _t, solved) {
      const m = solved.metrics;
      const initAvg = m.initialAvg ?? (isRemove ? 15 : 60);
      const newAvg = m.newAvg ?? (isRemove ? 14 : 65);
      const extraVal = isRemove ? (m.removed ?? 22) : (m.newScore ?? 90);
      const maxVal = Math.max(initAvg, newAvg, extraVal) * 1.15;
      const levelT = THREE.MathUtils.clamp((progress - 0.55) / 0.45, 0, 1);
      const ease = 1 - Math.pow(1 - levelT, 3);

      towers.forEach((tower, i) => {
        if (isRemove && i === totalSlots - 1) {
          const ejectT = THREE.MathUtils.clamp((progress - 0.32) / 0.32, 0, 1);
          tower.scale.y = Math.max(0.05, (extraVal / maxVal) * 1.9);
          tower.position.z = ejectT * 1.35;
          tower.position.y = 0.02 + ejectT * 0.25;
          tower.visible = ejectT < 0.96;
        } else {
          const startV = i === totalSlots - 1 ? extraVal : initAvg;
          const curV = THREE.MathUtils.lerp(startV, newAvg, ease);
          tower.scale.y = Math.max(0.05, (curV / maxVal) * 1.9);
          tower.position.z = 0;
          tower.position.y = 0.02;
          tower.visible = true;
        }
      });

      const lineVal = THREE.MathUtils.lerp(initAvg, newAvg, ease);
      meanLine.position.y = 0.02 + (lineVal / maxVal) * 1.9;

      lblMain.update(
        `Mean = ${lineVal.toFixed(1)}`,
        isRemove ? `OLD SUM ${m.oldSum} − ${extraVal} = ${m.newSum} (÷7)` : `OLD SUM ${m.oldSum} + ${extraVal} = ${m.newSum} (÷6)`,
        '#4F46E5',
      );
    },
    dispose() {
      lblMain.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
