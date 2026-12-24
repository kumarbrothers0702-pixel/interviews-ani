import * as THREE from 'three';
import { createDieFaceTexture, createDioramaBase, createLabelSprite, createMiniCharacter } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createProbabilitySelectionEngine(
  question: AptitudeQuestion,
  initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const variant = question.sceneVariant;

  group.add(createDioramaBase(6.2, 3.8, '#E6E2EE', '#334155', disposables));

  if (variant === 'ball_jar') {
    const jarGeo = new THREE.CylinderGeometry(1.05, 1.05, 1.8, 32);
    const jarMat = new THREE.MeshPhysicalMaterial({
      color: '#E0F2FE',
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      depthWrite: false,
    });
    const jar = new THREE.Mesh(jarGeo, jarMat);
    jar.position.set(-0.6, 0.92, 0);
    jar.renderOrder = 5;
    group.add(jar);
    disposables.push(jarGeo, jarMat);

    const ballGeo = new THREE.SphereGeometry(0.24, 20, 16);
    const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.25, metalness: 0.1 });
    const blueMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.22, metalness: 0.12 });
    const ballsGroup = new THREE.Group();
    group.add(ballsGroup);
    disposables.push(ballGeo, redMat, blueMat);

    const balls: Array<{ mesh: THREE.Mesh; isBlue: boolean; basePos: THREE.Vector3; trayPos: THREE.Vector3 }> = [];
    let builtKey = '';
    const rebuild = (solved: SolvedQuestionData) => {
      const red = Math.round(solved.metrics.red ?? 5);
      const blue = Math.round(solved.metrics.blue ?? 3);
      const key = `${red}|${blue}`;
      if (key === builtKey) return;
      builtKey = key;
      while (ballsGroup.children.length > 0) ballsGroup.remove(ballsGroup.children[0]);
      balls.length = 0;

      const total = red + blue;
      for (let i = 0; i < total; i++) {
        const isBlue = i >= red;
        const m = new THREE.Mesh(ballGeo, isBlue ? blueMat : redMat);
        m.castShadow = true;
        const layer = Math.floor(i / 5);
        const angle = ((i % 5) / Math.min(5, total)) * Math.PI * 2 + layer * 0.6;
        const rad = 0.48;
        const basePos = new THREE.Vector3(-0.6 + Math.cos(angle) * rad, 0.28 + layer * 0.42, Math.sin(angle) * rad);
        const bIdx = i - red;
        const trayPos = new THREE.Vector3(1.55, 0.28 + (bIdx % 4) * 0.48, (Math.floor(bIdx / 4) - 0.5) * 0.48);
        m.position.copy(basePos);
        ballsGroup.add(m);
        balls.push({ mesh: m, isBlue, basePos, trayPos });
      }
    };
    rebuild(initialSolved);

    const lblTop = createLabelSprite('Probability', { subtext: 'FAVORABLE / TOTAL', accentHex: '#7C3AED', scaleX: 2.0, scaleY: 0.46 });
    lblTop.sprite.position.set(0, 2.25, 0);
    group.add(lblTop.sprite);

    return {
      group,
      update(progress, timeSec, solved) {
        rebuild(solved);
        const pullT = THREE.MathUtils.clamp((progress - 0.45) / 0.45, 0, 1);
        const ease = 1 - Math.pow(1 - pullT, 3);
        balls.forEach((b, i) => {
          if (b.isBlue) {
            b.mesh.position.lerpVectors(b.basePos, b.trayPos, ease);
            b.mesh.position.y += Math.sin(ease * Math.PI) * 0.55;
          } else {
            b.mesh.position.copy(b.basePos);
            b.mesh.position.y += Math.sin(timeSec * 2 + i) * 0.025;
          }
        });
        lblTop.update(`P(Blue) = ${solved.metrics.blue}/${solved.metrics.total}`, `${(solved.metrics.pct ?? 37.5).toFixed(1)}% CHANCE`, '#7C3AED');
      },
      dispose() {
        lblTop.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  if (variant === 'dice_matrix') {
    // Two textured 3D dice + 6×6 outcome matrix board
    const dieGeo = new THREE.BoxGeometry(0.66, 0.66, 0.66);
    const dieFaceMats = [1, 2, 3, 4, 5, 6].map((v) => {
      const tex = createDieFaceTexture(v);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
      disposables.push(tex, mat);
      return mat;
    });
    const die1 = new THREE.Mesh(dieGeo, dieFaceMats);
    die1.position.set(-2.05, 0.45, 0.45);
    die1.castShadow = true;
    const die2 = new THREE.Mesh(dieGeo, dieFaceMats);
    die2.position.set(-1.15, 0.45, 0.45);
    die2.castShadow = true;
    group.add(die1, die2);
    disposables.push(dieGeo);

    // 6x6 matrix grid tiles tilted toward camera
    const matrixGroup = new THREE.Group();
    matrixGroup.position.set(1.05, 1.05, -0.35);
    matrixGroup.rotation.x = -0.32;
    group.add(matrixGroup);

    const tileGeo = new THREE.BoxGeometry(0.32, 0.32, 0.06);
    const baseTileMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.6 });
    const favTileMat = new THREE.MeshStandardMaterial({ color: '#7C3AED', emissive: '#5B21B6', emissiveIntensity: 0.45, roughness: 0.3 });
    disposables.push(tileGeo, baseTileMat, favTileMat);

    const tiles: Array<{ mesh: THREE.Mesh; sum: number }> = [];
    for (let r = 1; r <= 6; r++) {
      for (let c = 1; c <= 6; c++) {
        const t = new THREE.Mesh(tileGeo, baseTileMat);
        t.position.set((c - 3.5) * 0.36, (3.5 - r) * 0.36, 0);
        matrixGroup.add(t);
        tiles.push({ mesh: t, sum: r + c });
      }
    }

    const lblTop = createLabelSprite('6 × 6 Matrix', { subtext: 'TWO FAIR DICE', accentHex: '#7C3AED', scaleX: 2.0, scaleY: 0.46 });
    lblTop.sprite.position.set(0.1, 2.48, -0.35);
    group.add(lblTop.sprite);

    return {
      group,
      update(progress, _t, solved) {
        const target = Math.round(solved.metrics.targetSum ?? 7);
        const fav = Math.round(solved.metrics.favorable ?? 6);
        const tumble = Math.max(0, 1 - progress * 2.2);
        die1.rotation.set(tumble * Math.PI * 2.5, tumble * Math.PI * 2, 0);
        die2.rotation.set(tumble * Math.PI * 2, tumble * Math.PI * 3, 0);

        const highlightOn = progress >= 0.45;
        tiles.forEach((tile) => {
          tile.mesh.material = highlightOn && tile.sum === target ? favTileMat : baseTileMat;
          tile.mesh.position.z = highlightOn && tile.sum === target ? 0.08 : 0;
        });

        lblTop.update(
          highlightOn ? `${fav} / 36 pairs sum to ${target}` : '36 equally likely pairs',
          `TARGET SUM = ${target}`,
          '#7C3AED',
        );
      },
      dispose() {
        lblTop.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // Q21 (chairs_perm) & Q22 (pair_combo)
  const palette = ['#2563EB', '#D97706', '#059669', '#DC2626', '#7C3AED', '#0D9488'];
  const peopleCount = Math.round(
    variant === 'chairs_perm' ? (initialSolved.metrics.people ?? 4) : (initialSolved.metrics.groupSize ?? 5),
  );
  const chars: THREE.Group[] = [];
  for (let i = 0; i < Math.min(6, peopleCount); i++) {
    const ch = createMiniCharacter(palette[i % palette.length], '#F1CCB0', disposables, { scale: 0.98 });
    group.add(ch);
    chars.push(ch);
  }

  // Wooden chairs for Q21
  if (variant === 'chairs_perm') {
    const chairGeo = new THREE.BoxGeometry(0.56, 0.32, 0.56);
    const backGeo = new THREE.BoxGeometry(0.56, 0.58, 0.08);
    const woodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.65 });
    for (let i = 0; i < chars.length; i++) {
      const cx = -((chars.length - 1) * 1.15) / 2 + i * 1.15;
      const seat = new THREE.Mesh(chairGeo, woodMat);
      seat.position.set(cx, 0.16, -0.35);
      seat.castShadow = true;
      const back = new THREE.Mesh(backGeo, woodMat);
      back.position.set(cx, 0.52, -0.60);
      group.add(seat, back);
    }
    disposables.push(chairGeo, backGeo, woodMat);
  }

  const lblMain = createLabelSprite('Arrangements', { subtext: variant === 'chairs_perm' ? 'ORDER MATTERS' : 'UNIQUE PAIRS', accentHex: '#9333EA', scaleX: 2.1, scaleY: 0.46 });
  lblMain.sprite.position.set(0, 2.05, 0);
  group.add(lblMain.sprite);

  return {
    group,
    update(progress, _t, solved) {
      const count = chars.length;
      if (variant === 'chairs_perm') {
        const permStep = Math.floor(progress * 6) % count;
        chars.forEach((ch, idx) => {
          const slot = (idx + permStep) % count;
          const x = -((count - 1) * 1.15) / 2 + slot * 1.15;
          ch.position.x = THREE.MathUtils.lerp(ch.position.x, x, 0.18);
          ch.position.z = -0.32;
          ch.position.y = 0.05;
        });
        lblMain.update(`${solved.metrics.totalWays} Total Ways`, `${count}! PERMUTATIONS`, '#9333EA');
      } else {
        // Highlight rotating unique pairs (A,B) === (B,A)
        const totalPairs = Math.round(solved.metrics.combos ?? 10);
        const pairIdx = Math.min(totalPairs - 1, Math.floor(progress * totalPairs));
        let p = 0;
        let selA = 0;
        let selB = 1;
        for (let a = 0; a < count; a++) {
          for (let b = a + 1; b < count; b++) {
            if (p === pairIdx) {
              selA = a;
              selB = b;
            }
            p += 1;
          }
        }
        chars.forEach((ch, idx) => {
          const x = -((count - 1) * 1.05) / 2 + idx * 1.05;
          const chosen = idx === selA || idx === selB;
          ch.position.set(x, 0, chosen ? 0.68 : -0.38);
          ch.scale.setScalar(chosen ? 1.12 : 0.92);
        });
        lblMain.update(`Pair #${pairIdx + 1} of ${totalPairs}`, '{A,B} = {B,A} COMBINATIONS', '#9333EA');
      }
    },
    dispose() {
      lblMain.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
