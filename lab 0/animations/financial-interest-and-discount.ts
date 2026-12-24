import * as THREE from 'three';
import { createDioramaBase, createLabelSprite, createMiniCharacter } from '../shared/labels-characters-clock-dial-and-dice';
import { AptitudeQuestion, SolvedQuestionData } from '../shared/types';
import { SimulationEngineInstance } from '../shared/engine-types';

export function createFinancialGrowthEngine(
  question: AptitudeQuestion,
  _initialSolved: SolvedQuestionData,
): SimulationEngineInstance {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const variant = question.sceneVariant;

  group.add(createDioramaBase(6.2, 3.8, '#E6EAE6', '#334155', disposables));

  const unitBoxGeo = new THREE.BoxGeometry(0.95, 1, 0.95);
  unitBoxGeo.translate(0, 0.5, 0);
  const goldMat = new THREE.MeshStandardMaterial({ color: '#D9A02E', metalness: 0.58, roughness: 0.28 });
  const greenMat = new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.42, metalness: 0.12 });
  const tealMat = new THREE.MeshStandardMaterial({ color: '#0D9488', roughness: 0.44 });
  const redMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.44 });
  const slateMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55 });
  disposables.push(unitBoxGeo, goldMat, greenMat, tealMat, redMat, slateMat);

  if (variant === 'profit_trade') {
    const supplier = createMiniCharacter('#64748B', '#F3CEAA', disposables);
    supplier.position.set(-2.0, 0, -0.35);
    const keeper = createMiniCharacter('#0D9488', '#ECC09C', disposables);
    keeper.position.set(0, 0, -0.35);
    const customer = createMiniCharacter('#2563EB', '#F3CEAA', disposables);
    customer.position.set(2.0, 0, -0.35);
    group.add(supplier, keeper, customer);

    const parcelGeo = new THREE.BoxGeometry(0.54, 0.42, 0.44);
    const parcelMat = new THREE.MeshStandardMaterial({ color: '#C28A52', roughness: 0.72 });
    const parcel = new THREE.Mesh(parcelGeo, parcelMat);
    parcel.position.set(-1.5, 0.35, 0.35);
    parcel.castShadow = true;
    group.add(parcel);
    disposables.push(parcelGeo, parcelMat);

    const cpBar = new THREE.Mesh(unitBoxGeo, slateMat);
    cpBar.position.set(-0.7, 0.02, 0.95);
    cpBar.scale.set(0.75, 0.8, 0.65);
    group.add(cpBar);

    const spBar = new THREE.Mesh(unitBoxGeo, slateMat);
    spBar.position.set(0.7, 0.02, 0.95);
    spBar.scale.set(0.75, 0.8, 0.65);
    group.add(spBar);

    const profitCap = new THREE.Mesh(unitBoxGeo, greenMat);
    profitCap.position.set(0.7, 0.82, 0.95);
    profitCap.scale.set(0.75, 0.25, 0.65);
    group.add(profitCap);

    const lblTop = createLabelSprite('Trade', { subtext: 'EXCHANGE', accentHex: '#0D9488', scaleX: 1.9, scaleY: 0.46 });
    lblTop.sprite.position.set(0, 2.0, 0);
    group.add(lblTop.sprite);

    const lblCP = createLabelSprite('CP', { subtext: 'COST', accentHex: '#64748B', scaleX: 1.2, scaleY: 0.38 });
    lblCP.sprite.position.set(-0.7, 1.4, 0.95);
    group.add(lblCP.sprite);

    const lblSP = createLabelSprite('SP', { subtext: 'SALE', accentHex: '#10B981', scaleX: 1.2, scaleY: 0.38 });
    lblSP.sprite.position.set(0.7, 1.65, 0.95);
    group.add(lblSP.sprite);

    return {
      group,
      update(progress, _t, solved) {
        const m = solved.metrics;
        const cp = m.cp ?? 800;
        const sp = m.sp ?? 1000;
        const maxV = Math.max(cp, sp);
        const hCP = (cp / maxV) * 1.15;
        const hDiff = (Math.abs(sp - cp) / maxV) * 1.15;

        parcel.position.x = THREE.MathUtils.lerp(-1.6, 1.6, progress);
        parcel.position.y = 0.35 + Math.sin(progress * Math.PI) * 0.45;
        cpBar.scale.y = hCP;
        spBar.scale.y = hCP;
        profitCap.scale.y = Math.max(0.01, hDiff * progress);
        profitCap.position.y = 0.02 + hCP;
        profitCap.material = sp >= cp ? greenMat : redMat;

        lblCP.update(`₹${cp}`, 'COST PRICE', '#64748B');
        lblSP.update(`₹${sp}`, `${sp >= cp ? 'PROFIT' : 'LOSS'}: ₹${Math.abs(sp - cp)}`, sp >= cp ? '#10B981' : '#EF4444');
        lblTop.update(`${Math.abs(m.pct ?? 25).toFixed(1)}% ${sp >= cp ? 'Profit' : 'Loss'}`, 'MARGIN ON CP', '#0D9488');
      },
      dispose() {
        lblTop.dispose();
        lblCP.dispose();
        lblSP.dispose();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // Bar-growth scenes: SI, CI, Successive Discount, Salary Boost, Percentage Paradox
  const bar1 = new THREE.Mesh(unitBoxGeo, goldMat);
  bar1.position.set(-1.35, 0.02, 0);
  bar1.castShadow = true;
  group.add(bar1);

  const bar2 = new THREE.Mesh(unitBoxGeo, goldMat);
  bar2.position.set(0, 0.02, 0);
  bar2.castShadow = true;
  group.add(bar2);

  const bar2Cap = new THREE.Mesh(unitBoxGeo, greenMat);
  bar2Cap.position.set(0, 0.02, 0);
  bar2Cap.castShadow = true;
  group.add(bar2Cap);

  const bar3 = new THREE.Mesh(unitBoxGeo, goldMat);
  bar3.position.set(1.35, 0.02, 0);
  bar3.castShadow = true;
  group.add(bar3);

  const bar3Cap = new THREE.Mesh(unitBoxGeo, tealMat);
  bar3Cap.position.set(1.35, 0.02, 0);
  bar3Cap.castShadow = true;
  group.add(bar3Cap);

  const lblTitle = createLabelSprite('Growth', { subtext: 'VALUE', accentHex: '#059669', scaleX: 2.0, scaleY: 0.46 });
  lblTitle.sprite.position.set(0, 2.55, 0);
  group.add(lblTitle.sprite);

  const lbl1 = createLabelSprite('Base', { accentHex: '#D9A02E', scaleX: 1.2, scaleY: 0.36 });
  lbl1.sprite.position.set(-1.35, 1.9, 0.65);
  const lbl2 = createLabelSprite('Stage 1', { accentHex: '#10B981', scaleX: 1.2, scaleY: 0.36 });
  lbl2.sprite.position.set(0, 1.9, 0.65);
  const lbl3 = createLabelSprite('Final', { accentHex: '#0D9488', scaleX: 1.2, scaleY: 0.36 });
  lbl3.sprite.position.set(1.35, 1.9, 0.65);
  group.add(lbl1.sprite, lbl2.sprite, lbl3.sprite);

  return {
    group,
    update(progress, _t, solved) {
      const m = solved.metrics;
      if (variant === 'simple_interest' || variant === 'compound_interest') {
        const P = m.principal ?? 10000;
        const finalAmt = m.finalAmount ?? 12400;
        const years = Math.round(m.years ?? 3);
        const R = m.rate ?? 8;
        const isCI = variant === 'compound_interest';
        const maxVal = finalAmt * 1.05;
        const hP = (P / maxVal) * 1.85;

        bar1.scale.set(0.92, hP, 0.92);
        bar1.visible = true;
        bar2.scale.set(0.92, hP, 0.92);
        const siGain = ((P * R * years) / 100) * progress;
        bar2Cap.position.y = 0.02 + hP;
        bar2Cap.scale.set(0.92, Math.max(0.01, (siGain / maxVal) * 1.85), 0.92);
        bar2Cap.material = greenMat;

        bar3.scale.set(0.92, hP, 0.92);
        const curY = progress * years;
        const ciGain = isCI ? P * (Math.pow(1 + R / 100, curY) - 1) : siGain;
        bar3Cap.position.y = 0.02 + hP;
        bar3Cap.scale.set(0.92, Math.max(0.01, (ciGain / maxVal) * 1.85), 0.92);
        bar3Cap.material = isCI ? tealMat : greenMat;

        lblTitle.update(`Year ${curY.toFixed(1)} / ${years}`, isCI ? 'COMPOUND VS SIMPLE' : 'EQUAL YEARLY INTEREST', '#059669');
        lbl1.update(`₹${Math.round(P).toLocaleString('en-IN')}`, 'PRINCIPAL', '#D9A02E');
        lbl2.update(`₹${Math.round(P + siGain).toLocaleString('en-IN')}`, 'SIMPLE TOTAL', '#10B981');
        lbl3.update(`₹${Math.round(P + ciGain).toLocaleString('en-IN')}`, isCI ? 'COMPOUND TOTAL' : 'MATURITY', '#0D9488');
      } else if (variant === 'discount_tag') {
        const mp = m.mp ?? 2000;
        const a1 = m.after1 ?? 1600;
        const fin = m.finalPrice ?? 1440;
        const p1 = THREE.MathUtils.clamp(progress / 0.5, 0, 1);
        const p2 = THREE.MathUtils.clamp((progress - 0.5) / 0.5, 0, 1);

        bar1.scale.set(0.92, 1.85, 0.92);
        bar2.scale.set(0.92, ((mp - (mp - a1) * p1) / mp) * 1.85, 0.92);
        bar2Cap.visible = false;
        bar3.scale.set(0.92, ((a1 - (a1 - fin) * p2) / mp) * 1.85, 0.92);
        bar3Cap.visible = false;

        lblTitle.update(`Final: ₹${Math.round(fin)}`, `−${m.d1}% THEN −${m.d2}% (${(m.effPct ?? 28).toFixed(1)}% EFF.)`, '#0D9488');
        lbl1.update(`₹${mp}`, 'MARKED', '#D9A02E');
        lbl2.update(`₹${Math.round(mp - (mp - a1) * p1)}`, `AFTER −${m.d1}%`, '#F59E0B');
        lbl3.update(`₹${Math.round(a1 - (a1 - fin) * p2)}`, `AFTER −${m.d2}%`, '#10B981');
      } else if (variant === 'salary_boost') {
        const base = m.base ?? 20000;
        const inc = m.inc ?? 3000;
        const fin = m.finalVal ?? 23000;
        const maxV = fin * 1.05;
        const hB = (base / maxV) * 1.85;
        bar1.scale.set(0.92, hB, 0.92);
        bar2.scale.set(0.92, hB, 0.92);
        bar2Cap.visible = true;
        bar2Cap.position.y = 0.02 + hB;
        bar2Cap.scale.set(0.92, Math.max(0.01, ((inc * progress) / maxV) * 1.85), 0.92);
        bar2Cap.material = greenMat;
        bar3.scale.set(0.92, ((base + inc * progress) / maxV) * 1.85, 0.92);
        bar3Cap.visible = false;

        lblTitle.update(`₹${Math.round(base + inc * progress).toLocaleString('en-IN')}`, `+${m.pct}% SALARY RAISE`, '#15803D');
        lbl1.update(`₹${base.toLocaleString('en-IN')}`, 'BASE', '#D9A02E');
        lbl2.update(`+₹${Math.round(inc * progress).toLocaleString('en-IN')}`, 'RAISE SLICE', '#10B981');
        lbl3.update(`₹${fin.toLocaleString('en-IN')}`, 'NEW TOTAL', '#0D9488');
      } else {
        // pct_paradox (100 -> 120 -> 96)
        const x = m.changePct ?? 20;
        const upVal = m.upVal ?? 120;
        const fin = m.finalVal ?? 96;
        const maxV = upVal * 1.05;
        const p1 = THREE.MathUtils.clamp(progress / 0.45, 0, 1);
        const p2 = THREE.MathUtils.clamp((progress - 0.45) / 0.55, 0, 1);

        bar1.scale.set(0.92, (100 / maxV) * 1.85, 0.92);
        bar2.scale.set(0.92, (100 / maxV) * 1.85, 0.92);
        bar2Cap.visible = true;
        bar2Cap.position.y = 0.02 + (100 / maxV) * 1.85;
        bar2Cap.scale.set(0.92, Math.max(0.01, ((x * p1) / maxV) * 1.85), 0.92);
        bar2Cap.material = greenMat;

        const cur3 = THREE.MathUtils.lerp(upVal, fin, p2);
        bar3.scale.set(0.92, (cur3 / maxV) * 1.85, 0.92);
        bar3Cap.visible = p2 > 0.02;
        bar3Cap.position.y = 0.02 + (cur3 / maxV) * 1.85;
        bar3Cap.scale.set(0.92, Math.max(0.01, ((upVal - cur3) / maxV) * 1.85), 0.92);
        bar3Cap.material = redMat;

        lblTitle.update(`Net: −${(m.netLoss ?? 4).toFixed(1)}%`, `+${x}% THEN −${x}% ≠ 0`, '#DC2626');
        lbl1.update('100', 'START', '#D9A02E');
        lbl2.update(`${Math.round(100 + x * p1)}`, `+${x} ADDED`, '#10B981');
        lbl3.update(`${cur3.toFixed(1)}`, `−${(m.dropAmt ?? 24).toFixed(1)} REMOVED`, '#EF4444');
      }
    },
    dispose() {
      lblTitle.dispose();
      lbl1.dispose();
      lbl2.dispose();
      lbl3.dispose();
      disposables.forEach((d) => d.dispose());
    },
  };
}
