import * as THREE from 'three';
import { createDioramaBase, createLabelSprite, createMiniCharacter } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createTimelineAgeEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isDouble = question.sceneVariant === 'double_age';

  group.add(createDioramaBase(6.4, 3.6, '#EDE5EA', '#334155', disposables));

  // Two parallel age timeline bars
  const trackGeo = new THREE.BoxGeometry(5.2, 0.05, 0.14);
  const trackMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.65 });
  const trackA = new THREE.Mesh(trackGeo, trackMat);
  trackA.position.set(0, 0.025, -0.58);
  const trackB = new THREE.Mesh(trackGeo, trackMat);
  trackB.position.set(0, 0.025, 0.58);
  group.add(trackA, trackB);

  const barGeo = new THREE.BoxGeometry(1, 0.24, 0.42);
  barGeo.translate(0.5, 0, 0);
  const barMatA = new THREE.MeshStandardMaterial({ color: '#BE185D', roughness: 0.42 });
  const barMatB = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.42 });
  const barA = new THREE.Mesh(barGeo, barMatA);
  barA.position.set(-2.5, 0.16, -0.58);
  barA.castShadow = true;
  const barB = new THREE.Mesh(barGeo, barMatB);
  barB.position.set(-2.5, 0.16, 0.58);
  barB.castShadow = true;
  group.add(barA, barB);

  const charA = createMiniCharacter('#BE185D', '#F0CBA6', disposables, { scale: 1.0 });
  const charB = createMiniCharacter('#2563EB', '#F3D2B2', disposables, { scale: 0.85 });
  group.add(charA, charB);

  disposables.push(trackGeo, trackMat, barGeo, barMatA, barMatB);

  const lblTop = createLabelSprite('Ages', { subtext: 'TIMELINE', accentHex: '#BE185D', scaleX: 2.1, scaleY: 0.46 });
  lblTop.sprite.position.set(0, 2.05, 0);
  const lblA = createLabelSprite('A', { accentHex: '#BE185D', scaleX: 1.25, scaleY: 0.36 });
  const lblB = createLabelSprite('B', { accentHex: '#2563EB', scaleX: 1.25, scaleY: 0.36 });
  group.add(lblTop.sprite, lblA.sprite, lblB.sprite);

  return {
    group,
    update(progress, _t, solved) {
      const m = solved.metrics;
      if (isDouble) {
        const startF = m.ageA ?? 40;
        const startS = m.ageB ?? 10;
        const yrs = m.yearsLater ?? 20;
        const maxAge = Math.max(60, startF + yrs);
        const curY = yrs * progress;
        const curF = startF + curY;
        const curS = startS + curY;

        const wF = (curF / maxAge) * 5.0;
        const wS = (curS / maxAge) * 5.0;
        barA.scale.x = Math.max(0.05, wF);
        barB.scale.x = Math.max(0.05, wS);

        charA.position.set(-2.5 + wF, 0.28, -0.58);
        charB.position.set(-2.5 + wS, 0.28, 0.58);
        lblA.sprite.position.set(-2.5 + wF, 1.48, -0.58);
        lblB.sprite.position.set(-2.5 + wS, 1.32, 0.58);

        lblA.update(`Father: ${curF.toFixed(0)} yrs`, 'TIMELINE A', '#BE185D');
        lblB.update(`Son: ${curS.toFixed(0)} yrs`, 'TIMELINE B', '#2563EB');
        lblTop.update(`+${curY.toFixed(1)} years`, `RATIO: ${(curF / curS).toFixed(2)}×`, '#BE185D');
      } else {
        const rA = m.ratioA ?? 3;
        const rB = m.ratioB ?? 5;
        const ageA = m.ageA ?? 18;
        const ageB = m.ageB ?? 30;
        const maxAge = Math.max(ageA, ageB) * 1.1;
        const wA = ((ageA * progress) / maxAge) * 5.0;
        const wB = ((ageB * progress) / maxAge) * 5.0;
        barA.scale.x = Math.max(0.05, wA);
        barB.scale.x = Math.max(0.05, wB);

        charA.position.set(-2.5 + wA, 0.28, -0.58);
        charB.position.set(-2.5 + wB, 0.28, 0.58);
        lblA.sprite.position.set(-2.5 + wA, 1.48, -0.58);
        lblB.sprite.position.set(-2.5 + wB, 1.32, 0.58);

        lblA.update(`A: ${(ageA * progress).toFixed(0)} yrs`, `${rA} UNITS`, '#BE185D');
        lblB.update(`B: ${(ageB * progress).toFixed(0)} yrs`, `${rB} UNITS`, '#2563EB');
        lblTop.update(`1 Unit = ${(m.unitVal ?? 6).toFixed(1)} yrs`, `SUM = ${m.totalAge} YRS`, '#BE185D');
      }
    },
    dispose() {
      lblTop.dispose();
      lblA.dispose();
      lblB.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
