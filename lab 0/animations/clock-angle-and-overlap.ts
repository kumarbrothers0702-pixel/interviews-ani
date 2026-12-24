import * as THREE from 'three';
import { createAptitudeClockDialTexture, createDioramaBase, createLabelSprite } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createClockAngularEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const isCoincide = question.sceneVariant === 'coincide';

  group.add(createDioramaBase(5.6, 3.6, '#E8E3D9', '#3E2719', disposables));

  // Brass & mahogany mechanical clock case standing upright toward the viewer
  const clockGroup = new THREE.Group();
  clockGroup.position.set(0, 1.38, -0.1);
  group.add(clockGroup);

  const standGeo = new THREE.BoxGeometry(1.85, 0.24, 0.56);
  const woodMat = new THREE.MeshStandardMaterial({ color: '#4B2E1E', roughness: 0.58 });
  const stand = new THREE.Mesh(standGeo, woodMat);
  stand.position.set(0, -1.24, 0);
  stand.castShadow = true;
  clockGroup.add(stand);

  const brassMat = new THREE.MeshPhysicalMaterial({ color: '#D4A443', metalness: 0.90, roughness: 0.24 });
  const bezelGeo = new THREE.TorusGeometry(1.18, 0.095, 16, 64);
  const bezel = new THREE.Mesh(bezelGeo, brassMat);
  bezel.castShadow = true;
  clockGroup.add(bezel);

  const bodyGeo = new THREE.CylinderGeometry(1.16, 1.16, 0.16, 48);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, woodMat);
  body.position.z = -0.09;
  clockGroup.add(body);

  const dialTex = createAptitudeClockDialTexture();
  const dialGeo = new THREE.CircleGeometry(1.12, 48);
  const dialMat = new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.65 });
  const dial = new THREE.Mesh(dialGeo, dialMat);
  dial.position.z = 0.01;
  clockGroup.add(dial);

  // Hour hand pivot
  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.05;
  const hBarGeo = new THREE.BoxGeometry(0.085, 0.62, 0.025);
  hBarGeo.translate(0, 0.24, 0);
  const hMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.35, metalness: 0.4 });
  hourPivot.add(new THREE.Mesh(hBarGeo, hMat));
  clockGroup.add(hourPivot);

  // Minute hand pivot
  const minPivot = new THREE.Group();
  minPivot.position.z = 0.075;
  const mBarGeo = new THREE.BoxGeometry(0.055, 0.92, 0.022);
  mBarGeo.translate(0, 0.38, 0);
  const mMat = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.32, metalness: 0.45 });
  minPivot.add(new THREE.Mesh(mBarGeo, mMat));
  clockGroup.add(minPivot);

  // Center pin
  const pinGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.08, 20);
  pinGeo.rotateX(Math.PI / 2);
  const pin = new THREE.Mesh(pinGeo, brassMat);
  pin.position.z = 0.09;
  clockGroup.add(pin);

  // Dynamic glowing angle arc wedge
  let wedgeMesh: THREE.Mesh | null = null;
  const wedgeMat = new THREE.MeshBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
  });
  let lastWedgeKey = '';
  const updateWedge = (a1Deg: number, a2Deg: number) => {
    const start = Math.min(a1Deg, a2Deg);
    const diff = Math.abs(a2Deg - a1Deg);
    const span = Math.min(diff, 360 - diff);
    const realStart = diff <= 180 ? start : Math.max(a1Deg, a2Deg);
    const key = `${Math.round(realStart)}|${Math.round(span)}`;
    if (key === lastWedgeKey && wedgeMesh) return;
    lastWedgeKey = key;

    if (wedgeMesh) {
      clockGroup.remove(wedgeMesh);
      wedgeMesh.geometry.dispose();
    }
    if (span < 0.8) {
      wedgeMesh = null;
      return;
    }
    // Convert clock degrees (0 = 12 o'clock clockwise) to Three.js CircleGeometry radians (0 = +X CCW)
    const thetaStart = Math.PI / 2 - THREE.MathUtils.degToRad(realStart + span);
    const thetaLength = THREE.MathUtils.degToRad(span);
    const wGeo = new THREE.CircleGeometry(0.84, 32, thetaStart, thetaLength);
    wedgeMesh = new THREE.Mesh(wGeo, wedgeMat);
    wedgeMesh.position.z = 0.025;
    clockGroup.add(wedgeMesh);
  };

  disposables.push(standGeo, woodMat, brassMat, bezelGeo, bodyGeo, dialTex, dialGeo, dialMat, hBarGeo, hMat, mBarGeo, mMat, pinGeo, wedgeMat);

  const lblMain = createLabelSprite('Angle', { subtext: 'MEASUREMENT', accentHex: '#B45309', scaleX: 1.95, scaleY: 0.46 });
  lblMain.sprite.position.set(0, 2.85, 0);
  group.add(lblMain.sprite);

  return {
    group,
    update(progress, _t, solved) {
      const m = solved.metrics;
      if (isCoincide) {
        const h = m.startHour ?? 2;
        const exactMin = m.exactMinutes ?? 10.9091;
        const curMin = exactMin * progress;
        const hDeg = (h % 12) * 30 + curMin * 0.5;
        const mDeg = curMin * 6;
        hourPivot.rotation.z = -THREE.MathUtils.degToRad(hDeg);
        minPivot.rotation.z = -THREE.MathUtils.degToRad(mDeg);
        updateWedge(hDeg, mDeg);

        const mm = Math.floor(curMin);
        const ss = ((curMin - mm) * 60).toFixed(1).padStart(4, '0');
        lblMain.update(
          `${h}:${String(mm).padStart(2, '0')}:${ss}`,
          `GAP: ${Math.max(0, hDeg - mDeg).toFixed(1)}°`,
          '#B45309',
        );
      } else {
        const h = m.hour ?? 3;
        const targetMin = m.minute ?? 30;
        const curMin = targetMin * THREE.MathUtils.clamp(progress / 0.72, 0, 1);
        const hDeg = (h % 12) * 30 + curMin * 0.5;
        const mDeg = curMin * 6;
        hourPivot.rotation.z = -THREE.MathUtils.degToRad(hDeg);
        minPivot.rotation.z = -THREE.MathUtils.degToRad(mDeg);
        updateWedge(hDeg, mDeg);

        const diff = Math.abs(hDeg - mDeg);
        const smaller = Math.min(diff, 360 - diff);
        lblMain.update(
          `${smaller.toFixed(1)}°`,
          `${h}:${String(Math.round(curMin)).padStart(2, '0')} · H=${hDeg.toFixed(0)}° M=${mDeg.toFixed(0)}°`,
          '#B45309',
        );
      }
    },
    dispose() {
      if (wedgeMesh) wedgeMesh.geometry.dispose();
      lblMain.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
