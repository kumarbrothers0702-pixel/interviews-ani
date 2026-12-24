import * as THREE from 'three';
import { createDioramaBase, createLabelSprite } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

function makeStylizedCar(colorHex: string, disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = new THREE.BoxGeometry(0.76, 0.24, 0.42);
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.35 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.18;
  body.castShadow = true;
  g.add(body);

  const cabinGeo = new THREE.BoxGeometry(0.42, 0.20, 0.36);
  const cabinMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.2, metalness: 0.25 });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(-0.04, 0.38, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.08, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 });
  [
    [-0.24, 0.095, 0.21],
    [0.24, 0.095, 0.21],
    [-0.24, 0.095, -0.21],
    [0.24, 0.095, -0.21],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, wy, wz);
    g.add(w);
  });
  disposables.push(bodyGeo, bodyMat, cabinGeo, cabinMat, wheelGeo, wheelMat);
  return g;
}

function makeStylizedBoat(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const hullGeo = new THREE.BoxGeometry(0.95, 0.20, 0.44);
  const hullMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.65 });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.10;
  hull.castShadow = true;
  g.add(hull);

  const bowGeo = new THREE.ConeGeometry(0.24, 0.36, 4);
  bowGeo.rotateZ(-Math.PI / 2);
  bowGeo.rotateY(Math.PI / 4);
  const bow = new THREE.Mesh(bowGeo, hullMat);
  bow.scale.set(1, 0.58, 1);
  bow.position.set(0.62, 0.10, 0);
  g.add(bow);

  const cabinGeo = new THREE.BoxGeometry(0.42, 0.26, 0.30);
  const cabinMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.5 });
  const cabin = new THREE.Mesh(cabinGeo, cabinMat);
  cabin.position.set(-0.08, 0.30, 0);
  g.add(cabin);

  disposables.push(hullGeo, hullMat, bowGeo, cabinGeo, cabinMat);
  return g;
}

export function createMotionVehicleEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const variant = question.sceneVariant;
  const isTrain = variant === 'train_pole' || variant === 'train_platform';
  const isBoat = variant === 'boat_speeds' || variant === 'boat_roundtrip';

  if (isBoat) {
    // River diorama
    group.add(createDioramaBase(6.6, 3.8, '#4D7C5B', '#1E293B', disposables));

    const waterGeo = new THREE.BoxGeometry(6.58, 0.08, 1.95);
    const waterMat = new THREE.MeshPhysicalMaterial({ color: '#0284C7', roughness: 0.18, transparent: true, opacity: 0.88 });
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = 0.02;
    water.receiveShadow = true;
    group.add(water);
    disposables.push(waterGeo, waterMat);

    // Animated river current chevrons
    const chevGeo = new THREE.BoxGeometry(0.42, 0.02, 0.06);
    const chevMat = new THREE.MeshBasicMaterial({ color: '#BAE6FD' });
    const chevrons: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const c = new THREE.Mesh(chevGeo, chevMat);
      c.position.set(-2.8 + (i % 5) * 1.4, 0.07, i < 5 ? -0.45 : 0.45);
      group.add(c);
      chevrons.push(c);
    }
    disposables.push(chevGeo, chevMat);

    const boat = makeStylizedBoat(disposables);
    boat.position.set(-2.3, 0.05, 0);
    group.add(boat);

    const lblMain = createLabelSprite('Boat', { subtext: 'CURRENT FLOW →', accentHex: '#0284C7', scaleX: 1.95, scaleY: 0.46 });
    lblMain.sprite.position.set(0, 1.72, 0);
    group.add(lblMain.sprite);

    const lblSub = createLabelSprite('0 km/h', { subtext: 'LEG', accentHex: '#F59E0B', scaleX: 1.65, scaleY: 0.42 });
    lblSub.sprite.position.set(0, 0.85, 1.38);
    group.add(lblSub.sprite);

    return {
      group,
      update(progress, timeSec, solved) {
        const m = solved.metrics;
        chevrons.forEach((c, i) => {
          const offset = ((timeSec * 1.1 + i * 0.28) % 1) * 5.8 - 2.9;
          c.position.x = offset;
        });

        boat.position.y = 0.06 + Math.sin(timeSec * 3.8) * 0.022;

        if (variant === 'boat_speeds') {
          const down = m.downSpeed ?? 15;
          const up = m.upSpeed ?? 9;
          if (progress < 0.5) {
            const p = progress / 0.5;
            boat.rotation.y = Math.PI;
            boat.position.x = THREE.MathUtils.lerp(2.3, -2.3, p);
            lblMain.update(`Upstream: ${up} km/h`, 'AGAINST CURRENT ←', '#DC2626');
            lblSub.update(`${m.boatSpeed} − ${m.streamSpeed} = ${up} km/h`, 'EFFECTIVE SPEED', '#DC2626');
          } else {
            const p = (progress - 0.5) / 0.5;
            boat.rotation.y = 0;
            boat.position.x = THREE.MathUtils.lerp(-2.3, 2.3, p);
            lblMain.update(`Downstream: ${down} km/h`, 'WITH CURRENT →', '#059669');
            lblSub.update(`${m.boatSpeed} + ${m.streamSpeed} = ${down} km/h`, 'EFFECTIVE SPEED', '#059669');
          }
        } else {
          const tDown = m.tDown ?? 2;
          const tUp = m.tUp ?? 3;
          const total = tDown + tUp;
          const split = tDown / total;
          if (progress <= split) {
            const p = progress / split;
            boat.rotation.y = 0;
            boat.position.x = THREE.MathUtils.lerp(-2.3, 2.3, p);
            lblMain.update(`Outward: ${(progress * total).toFixed(2)} hr`, `DOWNSTREAM (${m.downSpeed} km/h)`, '#059669');
            lblSub.update(`Leg 1 takes ${tDown.toFixed(2)} hr`, `${m.distance} km`, '#059669');
          } else {
            const p = (progress - split) / (1 - split);
            boat.rotation.y = Math.PI;
            boat.position.x = THREE.MathUtils.lerp(2.3, -2.3, p);
            lblMain.update(`Total: ${(progress * total).toFixed(2)} / ${total.toFixed(2)} hr`, `UPSTREAM (${m.upSpeed} km/h)`, '#DC2626');
            lblSub.update(`Leg 2 takes ${tUp.toFixed(2)} hr`, `${m.distance} km`, '#DC2626');
          }
        }
      },
      dispose() {
        lblMain.dispose();
        lblSub.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  if (isTrain) {
    // Railway diorama
    group.add(createDioramaBase(6.8, 3.6, '#CBD5E1', '#334155', disposables));

    const ballastGeo = new THREE.BoxGeometry(6.6, 0.08, 0.96);
    const ballastMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.92 });
    const ballast = new THREE.Mesh(ballastGeo, ballastMat);
    ballast.position.y = 0.04;
    group.add(ballast);

    const railGeo = new THREE.BoxGeometry(6.6, 0.04, 0.05);
    const railMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.85, roughness: 0.25 });
    [-0.22, 0.22].forEach((rz) => {
      const r = new THREE.Mesh(railGeo, railMat);
      r.position.set(0, 0.10, rz);
      group.add(r);
    });
    disposables.push(ballastGeo, ballastMat, railGeo, railMat);

    const sleeperGeo = new THREE.BoxGeometry(0.10, 0.03, 0.72);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: '#5C3A21', roughness: 0.88 });
    for (let x = -3.1; x <= 3.1; x += 0.36) {
      const s = new THREE.Mesh(sleeperGeo, sleeperMat);
      s.position.set(x, 0.085, 0);
      group.add(s);
    }
    disposables.push(sleeperGeo, sleeperMat);

    // Pole OR Platform
    const hasPlatform = variant === 'train_platform';
    if (!hasPlatform) {
      const poleGeo = new THREE.CylinderGeometry(0.055, 0.065, 1.55, 12);
      const poleMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4 });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(0, 0.78, -0.58);
      pole.castShadow = true;
      group.add(pole);
      disposables.push(poleGeo, poleMat);
    } else {
      const platGeo = new THREE.BoxGeometry(2.2, 0.32, 0.92);
      const platMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.72 });
      const plat = new THREE.Mesh(platGeo, platMat);
      plat.position.set(0, 0.16, -0.92);
      plat.castShadow = true;
      plat.receiveShadow = true;
      group.add(plat);

      const stripeGeo = new THREE.BoxGeometry(2.2, 0.04, 0.12);
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.5 });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(0, 0.325, -0.52);
      group.add(stripe);
      disposables.push(platGeo, platMat, stripeGeo, stripeMat);
    }

    // Articulated 3-car train with clear front & rear markers
    const trainGroup = new THREE.Group();
    const carGeo = new THREE.BoxGeometry(0.54, 0.36, 0.36);
    const engineMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35, metalness: 0.25 });
    const coachMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.38, metalness: 0.2 });
    const rearMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.4 });
    const loco = new THREE.Mesh(carGeo, engineMat);
    loco.position.set(0.60, 0.30, 0);
    loco.castShadow = true;
    const coach = new THREE.Mesh(carGeo, coachMat);
    coach.position.set(0, 0.30, 0);
    coach.castShadow = true;
    const tail = new THREE.Mesh(carGeo, coachMat);
    tail.position.set(-0.60, 0.30, 0);
    tail.castShadow = true;
    const rearBarGeo = new THREE.BoxGeometry(0.05, 0.36, 0.38);
    const rearBar = new THREE.Mesh(rearBarGeo, rearMat);
    rearBar.position.set(-0.88, 0.30, 0);
    trainGroup.add(loco, coach, tail, rearBar);
    group.add(trainGroup);
    disposables.push(carGeo, rearBarGeo, engineMat, coachMat, rearMat);

    const lblTop = createLabelSprite('Train', { subtext: 'CROSSING', accentHex: '#DC2626', scaleX: 1.9, scaleY: 0.46 });
    lblTop.sprite.position.set(0, 1.85, 0);
    group.add(lblTop.sprite);

    const lblBottom = createLabelSprite('0 m', { subtext: 'DISTANCE', accentHex: '#2563EB', scaleX: 1.65, scaleY: 0.42 });
    lblBottom.sprite.position.set(0, 0.42, 1.35);
    group.add(lblBottom.sprite);

    return {
      group,
      update(progress, _timeSec, solved) {
        const m = solved.metrics;
        const speedMs = m.speedMs ?? 15;
        const totalDist = m.totalDistance ?? 150;
        const time = m.time ?? 10;

        // Train front travels from entering mark to rear clearing mark
        const startX = hasPlatform ? -1.96 : -0.88;
        const endX = hasPlatform ? 1.96 : 0.88;
        trainGroup.position.x = THREE.MathUtils.lerp(startX, endX, progress);

        lblTop.update(`t = ${(progress * time).toFixed(1)} s / ${time.toFixed(1)} s`, `${speedMs.toFixed(1)} m/s (${m.speedKmh} km/h)`, '#DC2626');
        lblBottom.update(`${(progress * totalDist).toFixed(0)} / ${totalDist} m`, hasPlatform ? 'TRAIN + PLATFORM' : 'TRAIN LENGTH', '#2563EB');
      },
      dispose() {
        lblTop.dispose();
        lblBottom.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // Road diorama (Q5 Single Car / Q6 Two Cars)
  group.add(createDioramaBase(6.8, 3.6, '#6B8E67', '#334155', disposables));

  const roadGeo = new THREE.BoxGeometry(6.6, 0.06, 1.35);
  const roadMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.position.y = 0.03;
  road.receiveShadow = true;
  group.add(road);

  const dashGeo = new THREE.BoxGeometry(0.36, 0.015, 0.055);
  const dashMat = new THREE.MeshBasicMaterial({ color: '#FDE047' });
  for (let x = -2.8; x <= 2.8; x += 0.8) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(x, 0.065, 0);
    group.add(d);
  }
  disposables.push(roadGeo, roadMat, dashGeo, dashMat);

  const carA = makeStylizedCar('#2563EB', disposables);
  carA.position.set(-2.6, 0.06, variant === 'two_cars' ? 0.25 : 0);
  group.add(carA);

  let carB: THREE.Group | null = null;
  if (variant === 'two_cars') {
    carB = makeStylizedCar('#DC2626', disposables);
    carB.rotation.y = Math.PI;
    carB.position.set(2.6, 0.06, -0.25);
    group.add(carB);
  }

  const lblMain = createLabelSprite('Journey', { subtext: 'CLOCK', accentHex: '#2563EB', scaleX: 1.9, scaleY: 0.46 });
  lblMain.sprite.position.set(0, 1.75, 0);
  group.add(lblMain.sprite);

  const lblGap = createLabelSprite('0 km', { subtext: variant === 'two_cars' ? 'REMAINING GAP' : 'COVERED', accentHex: '#F59E0B', scaleX: 1.7, scaleY: 0.42 });
  lblGap.sprite.position.set(0, 0.55, 1.35);
  group.add(lblGap.sprite);

  return {
    group,
    update(progress, _timeSec, solved) {
      const m = solved.metrics;
      const dist = m.distance ?? 150;
      const time = m.time ?? 3;

      if (variant === 'two_cars' && carB) {
        const meetRatio = m.meetPosRatio ?? 0.42;
        const meetX = THREE.MathUtils.lerp(-2.6, 2.6, meetRatio);
        carA.position.x = THREE.MathUtils.lerp(-2.6, meetX - 0.42, progress);
        carB.position.x = THREE.MathUtils.lerp(2.6, meetX + 0.42, progress);
        const rem = Math.max(0, dist * (1 - progress));
        lblMain.update(`t = ${(progress * time).toFixed(2)} / ${time.toFixed(2)} hr`, `CLOSING: ${m.relSpeed} km/h`, '#2563EB');
        lblGap.update(`${rem.toFixed(0)} km left`, `A: ${m.speedA} · B: ${m.speedB} km/h`, '#F59E0B');
      } else {
        carA.position.x = THREE.MathUtils.lerp(-2.6, 2.6, progress);
        lblMain.update(`t = ${(progress * time).toFixed(2)} / ${time.toFixed(2)} hr`, `SPEED: ${m.speedA} km/h`, '#2563EB');
        lblGap.update(`${(dist * progress).toFixed(0)} / ${dist} km`, 'DISTANCE TRAVELED', '#10B981');
      }
    },
    dispose() {
      lblMain.dispose();
      lblGap.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
