import * as THREE from 'three';
import { createDioramaBase, createLabelSprite } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createLiquidFlowEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const variant = question.sceneVariant;
  const isMixture = variant === 'mixture_percent' || variant === 'dilution';
  const hasOutlet = variant === 'inlet_outlet';
  const hasSecondInlet = variant === 'two_inlets' || isMixture;

  // Clean lab platform
  group.add(createDioramaBase(6.0, 3.8, '#D7E2EC', '#334155', disposables));

  // Main transparent acrylic tank
  const tankW = 2.4;
  const tankH = 2.15;
  const tankD = 1.65;
  const glassGeo = new THREE.BoxGeometry(tankW, tankH, tankD);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#CBEAFE',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.05,
    depthWrite: false,
  });
  const tankMesh = new THREE.Mesh(glassGeo, glassMat);
  tankMesh.position.set(0, tankH / 2 + 0.02, 0);
  tankMesh.renderOrder = 5;
  group.add(tankMesh);

  // Subtle corner stainless frame
  const edgeGeo = new THREE.EdgesGeometry(glassGeo);
  const edgeMat = new THREE.LineBasicMaterial({ color: '#475569' });
  const edges = new THREE.LineSegments(edgeGeo, edgeMat);
  edges.position.copy(tankMesh.position);
  group.add(edges);
  disposables.push(glassGeo, glassMat, edgeGeo, edgeMat);

  // Primary liquid volume (water or milk/solute)
  const liquidGeo = new THREE.BoxGeometry(tankW - 0.08, 1, tankD - 0.08);
  liquidGeo.translate(0, 0.5, 0);
  const baseLiquidMat = new THREE.MeshPhysicalMaterial({
    color: isMixture ? (variant === 'dilution' ? '#7C3AED' : '#F8F5EC') : '#0EA5E9',
    transparent: true,
    opacity: isMixture ? 0.90 : 0.78,
    roughness: 0.14,
  });
  const baseLiquid = new THREE.Mesh(liquidGeo, baseLiquidMat);
  baseLiquid.position.set(0, 0.04, 0);
  group.add(baseLiquid);

  // Secondary layer (water added on top in mixture/dilution)
  const topLiquidMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    transparent: true,
    opacity: 0.72,
    roughness: 0.12,
  });
  const topLiquid = new THREE.Mesh(liquidGeo, topLiquidMat);
  topLiquid.position.set(0, 0.04, 0);
  topLiquid.visible = isMixture;
  group.add(topLiquid);
  disposables.push(liquidGeo, baseLiquidMat, topLiquidMat);

  // Pipe geometry helper
  const pipeMatA = new THREE.MeshStandardMaterial({ color: '#0284C7', metalness: 0.58, roughness: 0.30 });
  const pipeMatB = new THREE.MeshStandardMaterial({ color: isMixture ? '#E2E8F0' : '#059669', metalness: 0.52, roughness: 0.34 });
  const pipeMatOut = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.58, roughness: 0.30 });
  const pipeGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.35, 16);
  pipeGeo.rotateZ(Math.PI / 2);

  const pipeA = new THREE.Mesh(pipeGeo, pipeMatA);
  pipeA.position.set(-1.72, 1.98, 0);
  group.add(pipeA);

  let pipeB: THREE.Mesh | null = null;
  if (hasSecondInlet) {
    pipeB = new THREE.Mesh(pipeGeo, pipeMatB);
    pipeB.position.set(1.72, 1.98, 0);
    group.add(pipeB);
  }

  let pipeOut: THREE.Mesh | null = null;
  if (hasOutlet) {
    pipeOut = new THREE.Mesh(pipeGeo, pipeMatOut);
    pipeOut.position.set(1.72, 0.24, 0);
    group.add(pipeOut);
  }
  disposables.push(pipeMatA, pipeMatB, pipeMatOut, pipeGeo);

  // Animated water droplets
  const dropGeo = new THREE.SphereGeometry(0.065, 10, 8);
  const dropMatBlue = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.15 });
  const dropMatGreen = new THREE.MeshStandardMaterial({ color: isMixture ? '#F8F5EC' : '#10B981', roughness: 0.18 });
  const dropMatRed = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.2 });
  disposables.push(dropGeo, dropMatBlue, dropMatGreen, dropMatRed);

  const dropsA: THREE.Mesh[] = [];
  const dropsB: THREE.Mesh[] = [];
  const dropsOut: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const dA = new THREE.Mesh(dropGeo, dropMatBlue);
    group.add(dA);
    dropsA.push(dA);
    if (hasSecondInlet) {
      const dB = new THREE.Mesh(dropGeo, dropMatGreen);
      group.add(dB);
      dropsB.push(dB);
    }
    if (hasOutlet) {
      const dO = new THREE.Mesh(dropGeo, dropMatRed);
      group.add(dO);
      dropsOut.push(dO);
    }
  }

  // Labels
  const lblMain = createLabelSprite('0%', { subtext: 'TANK LEVEL', accentHex: '#0284C7', scaleX: 1.55, scaleY: 0.44 });
  lblMain.sprite.position.set(0, 2.74, 0);
  group.add(lblMain.sprite);

  const lblLeft = createLabelSprite('Pipe A', { subtext: 'INFLOW', accentHex: '#0284C7', scaleX: 1.35, scaleY: 0.42 });
  lblLeft.sprite.position.set(-2.05, 2.48, 0);
  group.add(lblLeft.sprite);

  const lblRight = createLabelSprite('', { subtext: hasOutlet ? 'OUTFLOW' : 'INFLOW', accentHex: hasOutlet ? '#DC2626' : '#059669', scaleX: 1.35, scaleY: 0.42 });
  lblRight.sprite.position.set(2.05, hasOutlet ? 0.78 : 2.48, 0);
  lblRight.sprite.visible = hasOutlet || hasSecondInlet;
  group.add(lblRight.sprite);

  return {
    group,
    update(progress, timeSec, solved) {
      const m = solved.metrics;
      const maxH = tankH - 0.14;

      if (variant === 'mixture_percent') {
        const milk = m.milk ?? 30;
        const water = m.water ?? 10;
        const total = milk + water;
        const fill = Math.max(0.02, progress);
        const hMilk = (milk / total) * maxH * fill;
        const hWater = (water / total) * maxH * fill;
        baseLiquid.scale.y = Math.max(0.005, hMilk);
        topLiquid.scale.y = Math.max(0.005, hWater);
        topLiquid.position.y = 0.04 + hMilk;
        topLiquid.visible = progress > 0.02;

        lblMain.update(`${((milk / total) * 100).toFixed(1)}% Milk`, `${(total * fill).toFixed(1)} / ${total} L`, '#0891B2');
        lblLeft.update(`${water} L Water`, 'WATER', '#0284C7');
        lblRight.update(`${milk} L Milk`, 'MILK', '#64748B');
      } else if (variant === 'dilution') {
        const initVol = m.initVol ?? 20;
        const solute = m.solute ?? 12;
        const newTotal = m.newTotal ?? 30;
        const waterAdd = m.waterAdd ?? 10;
        const curWaterAdd = waterAdd * progress;
        const curTotal = initVol + curWaterAdd;
        const curPct = (solute / curTotal) * 100;

        const hSolute = (solute / newTotal) * maxH;
        const hWater = ((curTotal - solute) / newTotal) * maxH;
        baseLiquid.scale.y = hSolute;
        topLiquid.scale.y = Math.max(0.005, hWater);
        topLiquid.position.y = 0.04 + hSolute;
        topLiquid.visible = true;

        lblMain.update(`${curPct.toFixed(1)}% Conc.`, `${curTotal.toFixed(1)} L Total`, '#7C3AED');
        lblLeft.update(`+${curWaterAdd.toFixed(1)} L`, 'WATER ADDED', '#0284C7');
        lblRight.update(`${solute.toFixed(1)} L`, 'CONSTANT SOLUTE', '#7C3AED');
      } else {
        const cap = m.cap ?? 6;
        const tFinal = m.time ?? 2;
        const rA = m.rA ?? 1;
        const rB = m.rB ?? 0;
        const rOut = m.rOut ?? 0;
        const net = m.netRate ?? 1;

        const curH = Math.max(0.015, progress * maxH);
        baseLiquid.scale.y = curH;
        topLiquid.visible = false;

        lblMain.update(`${(progress * 100).toFixed(0)}% Full`, `t = ${(progress * tFinal).toFixed(2)} hr · +${net}/hr net`, '#0284C7');
        lblLeft.update(`+${rA} u/hr`, 'PIPE A', '#0284C7');
        if (hasOutlet) {
          lblRight.update(`−${rOut} u/hr`, 'OUTLET', '#DC2626');
        } else {
          lblRight.update(`+${rB} u/hr`, 'PIPE B', '#059669');
        }
      }

      // Droplet particle streams
      const active = progress < 0.995;
      dropsA.forEach((d, i) => {
        d.visible = active;
        const f = ((timeSec * 1.9 + i / dropsA.length) % 1);
        d.position.set(-0.92 + f * 0.16, 1.95 - f * 1.5, 0);
      });
      dropsB.forEach((d, i) => {
        d.visible = active && variant !== 'dilution';
        const f = ((timeSec * 2.2 + i / dropsB.length) % 1);
        d.position.set(0.92 - f * 0.16, 1.95 - f * 1.5, 0);
      });
      dropsOut.forEach((d, i) => {
        d.visible = active;
        const f = ((timeSec * 1.7 + i / dropsOut.length) % 1);
        d.position.set(2.42 + f * 0.18, 0.22 - f * 0.35, 0);
      });
    },
    dispose() {
      lblMain.dispose();
      lblLeft.dispose();
      lblRight.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
