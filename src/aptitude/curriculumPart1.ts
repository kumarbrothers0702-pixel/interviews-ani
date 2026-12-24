import { AptitudeQuestion } from './types';

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(Math.round(a * b)) / gcd(a, b);
}

function fmt(n: number, decimals = 2): string {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return Number(n.toFixed(decimals)).toString();
}

function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export const CURRICULUM_PART_1: AptitudeQuestion[] = [
  // Category 1 — Time and Work
  {
    id: 'q1-work-together',
    number: 1,
    topicId: 'time-and-work',
    title: 'Two Workers Together',
    difficulty: 'Foundation',
    sceneFamily: 'work_construction',
    sceneVariant: 'together',
    parameters: [
      { key: 'daysA', label: 'A alone days', unit: 'days', defaultValue: 12, min: 4, max: 30, step: 1 },
      { key: 'daysB', label: 'B alone days', unit: 'days', defaultValue: 18, min: 4, max: 30, step: 1 },
    ],
    solve: (p) => {
      const dA = p.daysA ?? 12;
      const dB = p.daysB ?? 18;
      const totalWork = lcm(dA, dB);
      const rateA = totalWork / dA;
      const rateB = totalWork / dB;
      const combined = rateA + rateB;
      const totalDays = totalWork / combined;
      return {
        statement: `A can complete a wall in ${dA} days and B can complete it in ${dB} days. How long will they take together?`,
        given: [
          { label: 'Time for A alone', value: `${dA} days` },
          { label: 'Time for B alone', value: `${dB} days` },
          { label: 'Total work (LCM)', value: `${totalWork} units` },
        ],
        formula: 'Time = Total Work ÷ (Rate of A + Rate of B)',
        steps: [
          {
            title: 'Set total work using LCM',
            formula: `LCM(${dA}, ${dB})`,
            expression: `Total Work = ${totalWork} units`,
            result: `${totalWork} units`,
            explanation: 'Choosing the LCM makes both workers’ daily brick outputs clean whole numbers.',
            narration: `We represent the wall as ${totalWork} equal units of work, the least common multiple of ${dA} and ${dB}.`,
            startProgress: 0,
            endProgress: 0.25,
          },
          {
            title: 'Find each worker’s daily rate',
            expression: `A = ${totalWork}/${dA} = ${fmt(rateA)} u/day,  B = ${totalWork}/${dB} = ${fmt(rateB)} u/day`,
            result: `${fmt(rateA)} + ${fmt(rateB)} = ${fmt(combined)} units/day`,
            explanation: 'Working side by side, their brick outputs simply add each day.',
            narration: `A completes ${fmt(rateA)} units of work per day, while B completes ${fmt(rateB)}. Together, they complete ${fmt(combined)} units every day.`,
            startProgress: 0.25,
            endProgress: 0.65,
          },
          {
            title: 'Divide total work by combined rate',
            formula: 'Total Days = W / (rA + rB)',
            expression: `${totalWork} ÷ ${fmt(combined)}`,
            result: `${fmt(totalDays)} days`,
            explanation: 'Dividing the full wall by the combined daily progress yields the exact finishing time.',
            narration: `Dividing ${totalWork} units by ${fmt(combined)} units per day gives ${fmt(totalDays)} days to finish the wall.`,
            startProgress: 0.65,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(totalDays)} days`,
        shortcut: `Shortcut: (A × B) ÷ (A + B) = (${dA} × ${dB}) ÷ (${dA} + ${dB}) = ${fmt(totalDays)} days.`,
        metrics: { dA, dB, totalWork, rateA, rateB, combined, totalDays, togetherDays: totalDays },
      };
    },
  },
  {
    id: 'q2-work-leaves',
    number: 2,
    topicId: 'time-and-work',
    title: 'Worker Leaves Midway',
    difficulty: 'Intermediate',
    sceneFamily: 'work_construction',
    sceneVariant: 'leaves',
    parameters: [
      { key: 'daysA', label: 'A alone days', unit: 'days', defaultValue: 10, min: 4, max: 24, step: 1 },
      { key: 'daysB', label: 'B alone days', unit: 'days', defaultValue: 15, min: 4, max: 24, step: 1 },
      { key: 'togetherDays', label: 'Days together', unit: 'days', defaultValue: 3, min: 1, max: 6, step: 1 },
    ],
    solve: (p) => {
      const dA = p.daysA ?? 10;
      const dB = p.daysB ?? 15;
      const tog = Math.min(p.togetherDays ?? 3, Math.floor((dA * dB) / (dA + dB)));
      const totalWork = lcm(dA, dB);
      const rateA = totalWork / dA;
      const rateB = totalWork / dB;
      const combined = rateA + rateB;
      const doneTogether = Math.min(totalWork, combined * tog);
      const remaining = Math.max(0, totalWork - doneTogether);
      const extraDaysB = remaining / rateB;
      const totalDays = tog + extraDaysB;
      return {
        statement: `A can complete a task in ${dA} days. B can complete it in ${dB} days. They work together for ${tog} days, after which A leaves. How many total days are required?`,
        given: [
          { label: 'Time for A alone', value: `${dA} days` },
          { label: 'Time for B alone', value: `${dB} days` },
          { label: 'Worked together', value: `${tog} days` },
        ],
        formula: 'Total Days = Joint Days + (Remaining Work ÷ Rate of B)',
        steps: [
          {
            title: 'Compute total work and rates',
            expression: `LCM(${dA}, ${dB}) = ${totalWork} units → A=${fmt(rateA)}/d, B=${fmt(rateB)}/d`,
            result: `Combined = ${fmt(combined)} units/day`,
            explanation: 'Convert both solo durations into exact daily unit contributions.',
            narration: `Taking ${totalWork} units as total work, A does ${fmt(rateA)} units per day and B does ${fmt(rateB)} units per day.`,
            startProgress: 0,
            endProgress: 0.25,
          },
          {
            title: `Complete ${tog} days together`,
            expression: `${tog} × (${fmt(rateA)} + ${fmt(rateB)}) = ${fmt(doneTogether)} units`,
            result: `Remaining = ${fmt(remaining)} units`,
            explanation: 'Both workers build jointly before A departs the site.',
            narration: `In ${tog} days together, they finish ${fmt(doneTogether)} units, leaving ${fmt(remaining)} units remaining.`,
            startProgress: 0.25,
            endProgress: 0.55,
          },
          {
            title: 'B finishes remaining work alone',
            expression: `${fmt(remaining)} ÷ ${fmt(rateB)} = ${fmt(extraDaysB)} days`,
            result: `${tog} + ${fmt(extraDaysB)} = ${fmt(totalDays)} days`,
            explanation: 'Add the initial joint days to the solo days B needs to complete the rest.',
            narration: `After A leaves, B works alone at ${fmt(rateB)} units per day and needs ${fmt(extraDaysB)} more days, making ${fmt(totalDays)} total days.`,
            startProgress: 0.55,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(totalDays)} days`,
        metrics: { dA, dB, totalWork, rateA, rateB, combined, togetherDays: tog, doneTogether, remaining, extraDaysB, totalDays },
      };
    },
  },

  // Category 2 — Pipes and Cisterns
  {
    id: 'q3-pipes-fill',
    number: 3,
    topicId: 'pipes-and-cisterns',
    title: 'Two Inlet Pipes',
    difficulty: 'Foundation',
    sceneFamily: 'liquid_flow',
    sceneVariant: 'two_inlets',
    parameters: [
      { key: 'hoursA', label: 'Pipe A fill time', unit: 'hrs', defaultValue: 6, min: 2, max: 16, step: 1 },
      { key: 'hoursB', label: 'Pipe B fill time', unit: 'hrs', defaultValue: 3, min: 2, max: 16, step: 1 },
    ],
    solve: (p) => {
      const hA = p.hoursA ?? 6;
      const hB = p.hoursB ?? 3;
      const cap = lcm(hA, hB);
      const rA = cap / hA;
      const rB = cap / hB;
      const totalRate = rA + rB;
      const time = cap / totalRate;
      return {
        statement: `Pipe A fills a tank in ${hA} hours and pipe B fills it in ${hB} hours. How long will they take together?`,
        given: [
          { label: 'Pipe A alone', value: `${hA} hours` },
          { label: 'Pipe B alone', value: `${hB} hours` },
          { label: 'Tank capacity (LCM)', value: `${cap} units` },
        ],
        formula: 'Fill Time = Capacity ÷ (Rate A + Rate B)',
        steps: [
          {
            title: 'Assign tank capacity',
            expression: `LCM(${hA}, ${hB}) = ${cap} units`,
            result: `${cap} units capacity`,
            explanation: 'Using the LCM lets us track each pipe’s hourly flow in whole units.',
            narration: `Let the tank hold ${cap} units of water.`,
            startProgress: 0,
            endProgress: 0.25,
          },
          {
            title: 'Add hourly inflow rates',
            expression: `A = ${fmt(rA)}/hr, B = ${fmt(rB)}/hr → Combined = ${fmt(totalRate)} units/hr`,
            result: `${fmt(totalRate)} units/hr`,
            explanation: 'Both pipes push water into the tank simultaneously so their rates sum.',
            narration: `Pipe A pours ${fmt(rA)} unit per hour and pipe B pours ${fmt(rB)} units per hour, totaling ${fmt(totalRate)} units every hour.`,
            startProgress: 0.25,
            endProgress: 0.72,
          },
          {
            title: 'Calculate fill time',
            expression: `${cap} ÷ ${fmt(totalRate)}`,
            result: `${fmt(time)} hours`,
            explanation: 'Divide full tank capacity by combined hourly flow.',
            narration: `Together, both pipes fill the tank completely in ${fmt(time)} hours.`,
            startProgress: 0.72,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} hours`,
        shortcut: `Shortcut: (${hA} × ${hB}) ÷ (${hA} + ${hB}) = ${fmt(time)} hours.`,
        metrics: { hA, hB, cap, rA, rB, rOut: 0, netRate: totalRate, time },
      };
    },
  },
  {
    id: 'q4-pipe-leak',
    number: 4,
    topicId: 'pipes-and-cisterns',
    title: 'Inlet and Outlet Open',
    difficulty: 'Intermediate',
    sceneFamily: 'liquid_flow',
    sceneVariant: 'inlet_outlet',
    parameters: [
      { key: 'inHours', label: 'Inlet fill time', unit: 'hrs', defaultValue: 4, min: 2, max: 12, step: 1 },
      { key: 'outHours', label: 'Outlet empty time', unit: 'hrs', defaultValue: 6, min: 3, max: 18, step: 1 },
    ],
    solve: (p) => {
      const hIn = p.inHours ?? 4;
      const hOut = Math.max(hIn + 1, p.outHours ?? 6);
      const cap = lcm(hIn, hOut);
      const rIn = cap / hIn;
      const rOut = cap / hOut;
      const net = rIn - rOut;
      const time = cap / net;
      return {
        statement: `An inlet fills a tank in ${hIn} hours while an outlet empties it in ${hOut} hours. How long will an initially empty tank take to fill when both are open?`,
        given: [
          { label: 'Inlet fills in', value: `${hIn} hours` },
          { label: 'Outlet empties in', value: `${hOut} hours` },
          { label: 'Capacity (LCM)', value: `${cap} units` },
        ],
        formula: 'Fill Time = Capacity ÷ (Inflow Rate − Outflow Rate)',
        steps: [
          {
            title: 'Set tank capacity',
            expression: `LCM(${hIn}, ${hOut}) = ${cap} units`,
            result: `In = +${fmt(rIn)}/hr, Out = −${fmt(rOut)}/hr`,
            explanation: 'Inflow adds volume while outflow removes volume at the same time.',
            narration: `With capacity ${cap} units, the inlet adds ${fmt(rIn)} units per hour while the outlet drains ${fmt(rOut)} units per hour.`,
            startProgress: 0,
            endProgress: 0.30,
          },
          {
            title: 'Compute net accumulation',
            expression: `${fmt(rIn)} − ${fmt(rOut)} = +${fmt(net)} unit/hr`,
            result: `Net gain = ${fmt(net)} unit/hr`,
            explanation: 'Because inflow exceeds outflow, the water level rises slowly by the difference.',
            narration: `Subtracting outflow from inflow leaves a net rise of ${fmt(net)} unit every hour.`,
            startProgress: 0.30,
            endProgress: 0.72,
          },
          {
            title: 'Total time to fill',
            expression: `${cap} ÷ ${fmt(net)}`,
            result: `${fmt(time)} hours`,
            explanation: 'Divide total capacity by the net hourly water gain.',
            narration: `At ${fmt(net)} unit per hour net, the tank fills completely in ${fmt(time)} hours.`,
            startProgress: 0.72,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} hours`,
        shortcut: `Shortcut: (${hIn} × ${hOut}) ÷ (${hOut} − ${hIn}) = ${fmt(time)} hours.`,
        metrics: { hIn, hOut, cap, rA: rIn, rB: 0, rOut, netRate: net, time },
      };
    },
  },

  // Category 3 — Time, Speed and Distance
  {
    id: 'q5-car-journey',
    number: 5,
    topicId: 'time-speed-distance',
    title: 'Single Car Journey',
    difficulty: 'Foundation',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'single_car',
    parameters: [
      { key: 'distance', label: 'Distance', unit: 'km', defaultValue: 150, min: 50, max: 400, step: 10 },
      { key: 'speed', label: 'Car speed', unit: 'km/h', defaultValue: 50, min: 20, max: 120, step: 5 },
    ],
    solve: (p) => {
      const dist = p.distance ?? 150;
      const spd = p.speed ?? 50;
      const time = dist / spd;
      return {
        statement: `A car travels ${dist} km at ${spd} km/h. How long does the journey take?`,
        given: [
          { label: 'Total distance', value: `${dist} km` },
          { label: 'Constant speed', value: `${spd} km/h` },
        ],
        formula: 'Time = Distance ÷ Speed',
        steps: [
          {
            title: 'Identify distance and speed',
            expression: `Distance = ${dist} km, Speed = ${spd} km/h`,
            result: `Every hour covers ${spd} km`,
            explanation: 'Speed tells us how many kilometers the car clears in one single hour.',
            narration: `The car covers ${spd} kilometers each hour toward a ${dist}-kilometer destination.`,
            startProgress: 0,
            endProgress: 0.25,
          },
          {
            title: 'Divide total distance by speed',
            expression: `Time = ${dist} ÷ ${spd}`,
            result: `${fmt(time)} hours`,
            explanation: 'Checking units: km ÷ (km/h) cleanly simplifies to hours.',
            narration: `Dividing ${dist} by ${spd} gives ${fmt(time)} hours for the full journey.`,
            startProgress: 0.25,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} hours`,
        metrics: { distance: dist, speedA: spd, speedB: 0, time },
      };
    },
  },
  {
    id: 'q6-two-cars-meet',
    number: 6,
    topicId: 'time-speed-distance',
    title: 'Head-On Meeting Point',
    difficulty: 'Intermediate',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'two_cars',
    parameters: [
      { key: 'distance', label: 'Initial gap', unit: 'km', defaultValue: 240, min: 60, max: 500, step: 20 },
      { key: 'speedA', label: 'Car A speed', unit: 'km/h', defaultValue: 50, min: 20, max: 120, step: 5 },
      { key: 'speedB', label: 'Car B speed', unit: 'km/h', defaultValue: 70, min: 20, max: 120, step: 5 },
    ],
    solve: (p) => {
      const dist = p.distance ?? 240;
      const sA = p.speedA ?? 50;
      const sB = p.speedB ?? 70;
      const rel = sA + sB;
      const time = dist / rel;
      const meetA = sA * time;
      return {
        statement: `Two cars start ${dist} km apart and travel towards each other at ${sA} km/h and ${sB} km/h. When will they meet?`,
        given: [
          { label: 'Initial separation', value: `${dist} km` },
          { label: 'Car A speed', value: `${sA} km/h` },
          { label: 'Car B speed', value: `${sB} km/h` },
        ],
        formula: 'Meeting Time = Distance ÷ (Speed A + Speed B)',
        steps: [
          {
            title: 'Find relative closing speed',
            expression: `Relative Speed = ${sA} + ${sB} = ${rel} km/h`,
            result: `${rel} km/h closing`,
            explanation: 'Because they drive toward each other, the gap shrinks by the sum of both speeds.',
            narration: `Moving toward each other, the two cars close the gap at ${rel} kilometers per hour.`,
            startProgress: 0,
            endProgress: 0.30,
          },
          {
            title: 'Compute meeting time',
            expression: `Time = ${dist} ÷ ${rel} = ${fmt(time)} hours`,
            result: `${fmt(time)} hours`,
            explanation: `Car A covers ${fmt(meetA)} km and Car B covers ${fmt(dist - meetA)} km when they meet.`,
            narration: `Dividing ${dist} kilometers by ${rel} gives ${fmt(time)} hours until they meet.`,
            startProgress: 0.30,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} hours`,
        metrics: { distance: dist, speedA: sA, speedB: sB, relSpeed: rel, time, meetPosRatio: meetA / dist },
      };
    },
  },

  // Category 4 — Problems on Trains
  {
    id: 'q7-train-pole',
    number: 7,
    topicId: 'problems-on-trains',
    title: 'Train Crossing a Pole',
    difficulty: 'Foundation',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'train_pole',
    parameters: [
      { key: 'trainLength', label: 'Train length', unit: 'm', defaultValue: 150, min: 60, max: 350, step: 10 },
      { key: 'speedKmh', label: 'Train speed', unit: 'km/h', defaultValue: 54, min: 18, max: 126, step: 9 },
    ],
    solve: (p) => {
      const len = p.trainLength ?? 150;
      const kmh = p.speedKmh ?? 54;
      const ms = (kmh * 5) / 18;
      const time = len / ms;
      return {
        statement: `A ${len}-meter train travels at ${kmh} km/h. How long does it take to cross a stationary pole?`,
        given: [
          { label: 'Train length', value: `${len} m` },
          { label: 'Train speed', value: `${kmh} km/h` },
        ],
        formula: 'Speed (m/s) = Speed (km/h) × 5/18;  Time = Length ÷ Speed',
        steps: [
          {
            title: 'Convert speed to m/s',
            expression: `${kmh} × 5/18 = ${fmt(ms)} m/s`,
            result: `${fmt(ms)} m/s`,
            explanation: 'Length is in meters, so convert km/h into m/s by multiplying by 5/18.',
            narration: `Multiplying ${kmh} by five over eighteen converts the train's speed to ${fmt(ms)} meters per second.`,
            startProgress: 0,
            endProgress: 0.30,
          },
          {
            title: 'Move the entire train past the pole',
            expression: `Time = ${len} ÷ ${fmt(ms)} = ${fmt(time)} s`,
            result: `${fmt(time)} seconds`,
            explanation: 'From front bumper entering to rear car clearing the pole, the distance equals the train length.',
            narration: `To pass the pole from front to rear, the train travels ${len} meters, taking ${fmt(time)} seconds.`,
            startProgress: 0.30,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} seconds`,
        metrics: { trainLength: len, platformLength: 0, speedKmh: kmh, speedMs: ms, totalDistance: len, time },
      };
    },
  },
  {
    id: 'q8-train-platform',
    number: 8,
    topicId: 'problems-on-trains',
    title: 'Train Crossing a Platform',
    difficulty: 'Intermediate',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'train_platform',
    parameters: [
      { key: 'trainLength', label: 'Train length', unit: 'm', defaultValue: 200, min: 80, max: 350, step: 20 },
      { key: 'platformLength', label: 'Platform length', unit: 'm', defaultValue: 300, min: 100, max: 500, step: 20 },
      { key: 'speedKmh', label: 'Train speed', unit: 'km/h', defaultValue: 72, min: 36, max: 144, step: 9 },
    ],
    solve: (p) => {
      const len = p.trainLength ?? 200;
      const plat = p.platformLength ?? 300;
      const kmh = p.speedKmh ?? 72;
      const ms = (kmh * 5) / 18;
      const total = len + plat;
      const time = total / ms;
      return {
        statement: `A ${len}-meter train crosses a ${plat}-meter platform at ${kmh} km/h. Find the crossing time.`,
        given: [
          { label: 'Train length', value: `${len} m` },
          { label: 'Platform length', value: `${plat} m` },
          { label: 'Train speed', value: `${kmh} km/h` },
        ],
        formula: 'Time = (Train Length + Platform Length) ÷ Speed (m/s)',
        steps: [
          {
            title: 'Convert speed to m/s',
            expression: `${kmh} × 5/18 = ${fmt(ms)} m/s`,
            result: `${fmt(ms)} m/s`,
            explanation: 'Match the speed units (m/s) with the length units (m).',
            narration: `Converting ${kmh} kilometers per hour gives ${fmt(ms)} meters per second.`,
            startProgress: 0,
            endProgress: 0.25,
          },
          {
            title: 'Add train and platform lengths',
            expression: `Total Distance = ${len} + ${plat} = ${total} m`,
            result: `${total} meters`,
            explanation: 'The front travels across the platform AND the remaining train length exits completely.',
            narration: `The train must cover its own ${len}-meter length plus the ${plat}-meter platform, for ${total} meters total.`,
            startProgress: 0.25,
            endProgress: 0.55,
          },
          {
            title: 'Calculate crossing time',
            expression: `Time = ${total} ÷ ${fmt(ms)} = ${fmt(time)} s`,
            result: `${fmt(time)} seconds`,
            explanation: 'Divide combined distance by speed in meters per second.',
            narration: `Covering ${total} meters at ${fmt(ms)} meters per second takes ${fmt(time)} seconds.`,
            startProgress: 0.55,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(time)} seconds`,
        metrics: { trainLength: len, platformLength: plat, speedKmh: kmh, speedMs: ms, totalDistance: total, time },
      };
    },
  },

  // Category 5 — Simple and Compound Interest
  {
    id: 'q9-simple-interest',
    number: 9,
    topicId: 'simple-compound-interest',
    title: 'Simple Interest Accumulation',
    difficulty: 'Foundation',
    sceneFamily: 'financial_growth',
    sceneVariant: 'simple_interest',
    parameters: [
      { key: 'principal', label: 'Principal', unit: '₹', defaultValue: 10000, min: 2000, max: 50000, step: 1000 },
      { key: 'rate', label: 'Annual rate', unit: '%', defaultValue: 8, min: 2, max: 20, step: 1 },
      { key: 'years', label: 'Time period', unit: 'yrs', defaultValue: 3, min: 1, max: 5, step: 1 },
    ],
    solve: (p) => {
      const P = p.principal ?? 10000;
      const R = p.rate ?? 8;
      const T = Math.round(p.years ?? 3);
      const yearly = (P * R) / 100;
      const SI = yearly * T;
      const amount = P + SI;
      return {
        statement: `Find the simple interest on ${inr(P)} at ${R}% per annum for ${T} years.`,
        given: [
          { label: 'Principal (P)', value: inr(P) },
          { label: 'Rate (R)', value: `${R}% p.a.` },
          { label: 'Time (T)', value: `${T} years` },
        ],
        formula: 'SI = (P × R × T) ÷ 100',
        steps: [
          {
            title: 'Calculate one year of interest',
            expression: `${inr(P)} × ${R}% = ${inr(yearly)}`,
            result: `${inr(yearly)} per year`,
            explanation: 'Simple interest is always computed strictly on the original principal.',
            narration: `Each year adds exactly ${R} percent of the original principal, which is ${inr(yearly)}.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: `Multiply by ${T} years`,
            expression: `${inr(yearly)} × ${T} = ${inr(SI)}`,
            result: `SI = ${inr(SI)}`,
            explanation: 'Equal interest stacks are added year after year.',
            narration: `Over ${T} years, equal stacks sum to ${inr(SI)} in simple interest.`,
            startProgress: 0.35,
            endProgress: 0.78,
          },
          {
            title: 'Add interest to principal',
            expression: `${inr(P)} + ${inr(SI)} = ${inr(amount)}`,
            result: `Amount = ${inr(amount)}`,
            explanation: 'Total maturity value equals principal plus accumulated interest.',
            narration: `The total amount becomes ${inr(amount)}.`,
            startProgress: 0.78,
            endProgress: 1,
          },
        ],
        finalAnswer: `${inr(SI)} interest; ${inr(amount)} total amount`,
        metrics: { principal: P, rate: R, years: T, yearlySI: yearly, totalInterest: SI, finalAmount: amount },
      };
    },
  },
  {
    id: 'q10-compound-interest',
    number: 10,
    topicId: 'simple-compound-interest',
    title: 'Compound vs Simple Interest',
    difficulty: 'Intermediate',
    sceneFamily: 'financial_growth',
    sceneVariant: 'compound_interest',
    parameters: [
      { key: 'principal', label: 'Principal', unit: '₹', defaultValue: 10000, min: 2000, max: 50000, step: 1000 },
      { key: 'rate', label: 'Annual rate', unit: '%', defaultValue: 10, min: 2, max: 20, step: 1 },
      { key: 'years', label: 'Time period', unit: 'yrs', defaultValue: 3, min: 2, max: 5, step: 1 },
    ],
    solve: (p) => {
      const P = p.principal ?? 10000;
      const R = p.rate ?? 10;
      const T = Math.round(p.years ?? 3);
      const amount = P * Math.pow(1 + R / 100, T);
      const CI = amount - P;
      const SI = (P * R * T) / 100;
      const diff = CI - SI;
      return {
        statement: `Find the compound interest on ${inr(P)} at ${R}% per annum for ${T} years, compounded annually.`,
        given: [
          { label: 'Principal (P)', value: inr(P) },
          { label: 'Rate (R)', value: `${R}% p.a.` },
          { label: 'Time (T)', value: `${T} years` },
        ],
        formula: 'A = P(1 + R/100)^T;  CI = A − P',
        steps: [
          {
            title: 'Year 1 growth',
            expression: `${inr(P)} × (1 + ${R}/100) = ${inr(P * (1 + R / 100))}`,
            result: `+${inr((P * R) / 100)}`,
            explanation: 'In the first year, compound interest equals simple interest.',
            narration: `After year one, both simple and compound interest earn the same ${inr((P * R) / 100)}.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: `Compound across ${T} years`,
            expression: `${inr(P)} × (1 + ${R}/100)^${T} = ${inr(amount)}`,
            result: `CI = ${inr(CI)}`,
            explanation: 'Each subsequent year earns interest on both the principal AND previous interest.',
            narration: `Each year compounds on the previous balance, growing to ${inr(amount)}, which is ${inr(CI)} in interest.`,
            startProgress: 0.35,
            endProgress: 0.78,
          },
          {
            title: 'Compare with Simple Interest',
            expression: `CI (${inr(CI)}) − SI (${inr(SI)}) = ${inr(diff)}`,
            result: `+${inr(diff)} bonus growth`,
            explanation: 'The extra gap comes strictly from interest earned on earlier interest.',
            narration: `That is ${inr(diff)} more than simple interest over the same ${T} years.`,
            startProgress: 0.78,
            endProgress: 1,
          },
        ],
        finalAnswer: `${inr(CI)} interest; ${inr(amount)} total amount`,
        metrics: { principal: P, rate: R, years: T, totalSI: SI, totalInterest: CI, finalAmount: amount },
      };
    },
  },

  // Category 6 — Profit, Loss and Discount
  {
    id: 'q11-profit-percent',
    number: 11,
    topicId: 'profit-loss-discount',
    title: 'Cost Price vs Selling Price',
    difficulty: 'Foundation',
    sceneFamily: 'financial_growth',
    sceneVariant: 'profit_trade',
    parameters: [
      { key: 'cp', label: 'Cost price', unit: '₹', defaultValue: 800, min: 200, max: 3000, step: 50 },
      { key: 'sp', label: 'Selling price', unit: '₹', defaultValue: 1000, min: 250, max: 4000, step: 50 },
    ],
    solve: (p) => {
      const cp = p.cp ?? 800;
      const sp = p.sp ?? 1000;
      const diff = sp - cp;
      const pct = (diff / cp) * 100;
      const isProfit = diff >= 0;
      return {
        statement: `A shopkeeper buys an item for ${inr(cp)} and sells it for ${inr(sp)}. Find the ${isProfit ? 'profit' : 'loss'} percentage.`,
        given: [
          { label: 'Cost Price (CP)', value: inr(cp) },
          { label: 'Selling Price (SP)', value: inr(sp) },
        ],
        formula: 'Profit % = ((SP − CP) ÷ CP) × 100',
        steps: [
          {
            title: isProfit ? 'Compute profit amount' : 'Compute loss amount',
            expression: `${inr(sp)} − ${inr(cp)} = ${inr(Math.abs(diff))}`,
            result: `${isProfit ? 'Profit' : 'Loss'} = ${inr(Math.abs(diff))}`,
            explanation: 'Separate the money spent to buy the item from the extra amount earned.',
            narration: `The shopkeeper pays ${inr(cp)} and sells for ${inr(sp)}, leaving a ${isProfit ? 'profit' : 'loss'} of ${inr(Math.abs(diff))}.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: 'Divide by Cost Price (base)',
            expression: `(${Math.abs(diff)} ÷ ${cp}) × 100 = ${fmt(Math.abs(pct))}%`,
            result: `${fmt(Math.abs(pct))}% ${isProfit ? 'profit' : 'loss'}`,
            explanation: 'Percentage profit is always measured against the original Cost Price.',
            narration: `Dividing ${inr(Math.abs(diff))} by the cost price ${inr(cp)} gives ${fmt(Math.abs(pct))} percent.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(Math.abs(pct))}%${isProfit ? '' : ' loss'}`,
        metrics: { cp, sp, profit: diff, pct },
      };
    },
  },
  {
    id: 'q12-successive-discount',
    number: 12,
    topicId: 'profit-loss-discount',
    title: 'Successive Discounts',
    difficulty: 'Intermediate',
    sceneFamily: 'financial_growth',
    sceneVariant: 'discount_tag',
    parameters: [
      { key: 'mp', label: 'Marked price', unit: '₹', defaultValue: 2000, min: 500, max: 6000, step: 100 },
      { key: 'd1', label: 'First discount', unit: '%', defaultValue: 20, min: 5, max: 50, step: 5 },
      { key: 'd2', label: 'Second discount', unit: '%', defaultValue: 10, min: 5, max: 40, step: 5 },
    ],
    solve: (p) => {
      const mp = p.mp ?? 2000;
      const d1 = p.d1 ?? 20;
      const d2 = p.d2 ?? 10;
      const cut1 = (mp * d1) / 100;
      const after1 = mp - cut1;
      const cut2 = (after1 * d2) / 100;
      const finalPrice = after1 - cut2;
      const effPct = ((mp - finalPrice) / mp) * 100;
      return {
        statement: `An item marked at ${inr(mp)} receives a ${d1}% discount followed by a further ${d2}% discount. Find the final price.`,
        given: [
          { label: 'Marked Price', value: inr(mp) },
          { label: 'Discount 1', value: `${d1}%` },
          { label: 'Discount 2', value: `${d2}%` },
        ],
        formula: 'Final = MP × (1 − d1/100) × (1 − d2/100)',
        steps: [
          {
            title: `Apply first ${d1}% discount`,
            expression: `${inr(mp)} − ${d1}% (${inr(cut1)}) = ${inr(after1)}`,
            result: inr(after1),
            explanation: 'The first reduction lowers the tag before the second discount applies.',
            narration: `The first ${d1} percent discount removes ${inr(cut1)}, lowering the price to ${inr(after1)}.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: `Apply second ${d2}% discount on new price`,
            expression: `${inr(after1)} − ${d2}% (${inr(cut2)}) = ${inr(finalPrice)}`,
            result: inr(finalPrice),
            explanation: `The second discount acts on ${inr(after1)}, not ${inr(mp)}, so total discount is ${fmt(effPct)}% instead of ${d1 + d2}%.`,
            narration: `The second ${d2} percent discount acts on ${inr(after1)}, removing ${inr(cut2)} and leaving ${inr(finalPrice)}.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: inr(finalPrice),
        shortcut: `Effective discount = ${d1} + ${d2} − (${d1}×${d2})/100 = ${fmt(effPct)}%.`,
        metrics: { mp, d1, d2, cut1, after1, cut2, finalPrice, effPct },
      };
    },
  },

  // Category 7 — Ratio and Proportion
  {
    id: 'q13-ratio-divide',
    number: 13,
    topicId: 'ratio-and-proportion',
    title: 'Dividing in a Given Ratio',
    difficulty: 'Foundation',
    sceneFamily: 'quantity_ratio',
    sceneVariant: 'ratio_share',
    parameters: [
      { key: 'total', label: 'Total amount', unit: '₹', defaultValue: 840, min: 140, max: 2100, step: 70 },
      { key: 'partA', label: 'A ratio parts', unit: 'parts', defaultValue: 3, min: 1, max: 6, step: 1 },
      { key: 'partB', label: 'B ratio parts', unit: 'parts', defaultValue: 4, min: 1, max: 6, step: 1 },
    ],
    solve: (p) => {
      const total = p.total ?? 840;
      const a = Math.round(p.partA ?? 3);
      const b = Math.round(p.partB ?? 4);
      const sum = a + b;
      const onePart = total / sum;
      const shareA = onePart * a;
      const shareB = onePart * b;
      return {
        statement: `Divide ${inr(total)} between A and B in the ratio ${a}:${b}.`,
        given: [
          { label: 'Total amount', value: inr(total) },
          { label: 'Ratio A : B', value: `${a} : ${b}` },
          { label: 'Equal parts', value: `${sum} parts` },
        ],
        formula: '1 part = Total ÷ (a + b)',
        steps: [
          {
            title: 'Split total into equal groups',
            expression: `${total} ÷ (${a} + ${b}) = ${fmt(onePart)}`,
            result: `1 group = ${inr(onePart)}`,
            explanation: `Adding the ratio terms creates ${sum} identical bundles.`,
            narration: `Dividing ${inr(total)} into ${sum} equal bundles makes each bundle worth ${inr(onePart)}.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: `Assign ${a} to A and ${b} to B`,
            expression: `A = ${a} × ${fmt(onePart)} = ${inr(shareA)},  B = ${b} × ${fmt(onePart)} = ${inr(shareB)}`,
            result: `${inr(shareA)} and ${inr(shareB)}`,
            explanation: 'Check: the two shares add straight back to the original total.',
            narration: `A receives ${a} bundles for ${inr(shareA)}, and B receives ${b} bundles for ${inr(shareB)}.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: `${inr(shareA)} and ${inr(shareB)}`,
        metrics: { total, partA: a, partB: b, onePart, shareA, shareB },
      };
    },
  },
  {
    id: 'q14-machines-production',
    number: 14,
    topicId: 'ratio-and-proportion',
    title: 'Factory Machines & Hours',
    difficulty: 'Intermediate',
    sceneFamily: 'quantity_ratio',
    sceneVariant: 'factory',
    parameters: [
      { key: 'm1', label: 'Initial machines', unit: 'mach', defaultValue: 5, min: 2, max: 8, step: 1 },
      { key: 'h1', label: 'Initial hours', unit: 'hrs', defaultValue: 4, min: 1, max: 8, step: 1 },
      { key: 'm2', label: 'Target machines', unit: 'mach', defaultValue: 8, min: 2, max: 10, step: 1 },
      { key: 'h2', label: 'Target hours', unit: 'hrs', defaultValue: 6, min: 1, max: 10, step: 1 },
    ],
    solve: (p) => {
      const m1 = Math.round(p.m1 ?? 5);
      const h1 = Math.round(p.h1 ?? 4);
      const items1 = m1 * h1 * 10; // preserves exact 5 * 4 * 10 = 200 items default!
      const perMachHr = items1 / (m1 * h1);
      const m2 = Math.round(p.m2 ?? 8);
      const h2 = Math.round(p.h2 ?? 6);
      const items2 = perMachHr * m2 * h2;
      return {
        statement: `${m1} machines produce ${items1} items in ${h1} hours. How many items will ${m2} identical machines produce in ${h2} hours?`,
        given: [
          { label: 'Scenario 1', value: `${m1} machines, ${h1} hrs → ${items1} items` },
          { label: 'Scenario 2', value: `${m2} machines, ${h2} hrs` },
        ],
        formula: 'Output = Rate per machine-hour × Machines × Hours',
        steps: [
          {
            title: 'Find unit rate per machine-hour',
            expression: `${items1} ÷ (${m1} × ${h1}) = ${perMachHr} items/machine-hr`,
            result: `${perMachHr} items/mach-hr`,
            explanation: 'Normalizing to one machine for one hour lets us scale cleanly.',
            narration: `Each machine produces ${perMachHr} items every single hour.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: 'Scale to target machines and hours',
            expression: `${perMachHr} × ${m2} × ${h2} = ${items2} items`,
            result: `${items2} items`,
            explanation: 'More machines working longer multiply production directly.',
            narration: `Running ${m2} identical machines for ${h2} hours produces ${items2} items.`,
            startProgress: 0.35,
            endProgress: 1,
          },
        ],
        finalAnswer: `${items2} items`,
        metrics: { m1, h1, items1, m2, h2, items2, perMachHr },
      };
    },
  },

  // Category 8 — Mixtures and Alligation
  {
    id: 'q15-milk-percent',
    number: 15,
    topicId: 'mixtures-and-alligation',
    title: 'Milk & Water Percentage',
    difficulty: 'Foundation',
    sceneFamily: 'liquid_flow',
    sceneVariant: 'mixture_percent',
    parameters: [
      { key: 'milk', label: 'Milk volume', unit: 'L', defaultValue: 30, min: 5, max: 60, step: 5 },
      { key: 'water', label: 'Water volume', unit: 'L', defaultValue: 10, min: 5, max: 40, step: 5 },
    ],
    solve: (p) => {
      const milk = p.milk ?? 30;
      const water = p.water ?? 10;
      const total = milk + water;
      const pct = (milk / total) * 100;
      return {
        statement: `A container has ${milk} liters of milk and ${water} liters of water. Find the percentage of milk.`,
        given: [
          { label: 'Milk', value: `${milk} L` },
          { label: 'Water', value: `${water} L` },
          { label: 'Total mixture', value: `${total} L` },
        ],
        formula: 'Milk % = (Milk ÷ Total Mixture) × 100',
        steps: [
          {
            title: 'Combine both liquid volumes',
            expression: `${milk} + ${water} = ${total} L`,
            result: `Total = ${total} L`,
            explanation: 'Percentage composition uses the entire combined vessel volume as the denominator.',
            narration: `Pouring ${milk} liters of milk and ${water} liters of water yields ${total} liters of mixture.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: 'Compute milk share',
            expression: `(${milk} ÷ ${total}) × 100 = ${fmt(pct)}%`,
            result: `${fmt(pct)}% milk`,
            explanation: `The remaining ${fmt(100 - pct)}% of the vessel is water.`,
            narration: `Milk accounts for ${fmt(pct)} percent of the total mixture.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(pct)}%`,
        metrics: { milk, water, total, pct },
      };
    },
  },
  {
    id: 'q16-dilution-water',
    number: 16,
    topicId: 'mixtures-and-alligation',
    title: 'Diluting a Solution',
    difficulty: 'Intermediate',
    sceneFamily: 'liquid_flow',
    sceneVariant: 'dilution',
    parameters: [
      { key: 'volume', label: 'Initial volume', unit: 'L', defaultValue: 20, min: 10, max: 50, step: 5 },
      { key: 'initPct', label: 'Initial conc.', unit: '%', defaultValue: 60, min: 30, max: 90, step: 5 },
      { key: 'targetPct', label: 'Target conc.', unit: '%', defaultValue: 40, min: 15, max: 55, step: 5 },
    ],
    solve: (p) => {
      const vol = p.volume ?? 20;
      const initPct = p.initPct ?? 60;
      const targetPct = Math.min(initPct - 5, p.targetPct ?? 40);
      const solute = (vol * initPct) / 100;
      const newTotal = solute / (targetPct / 100);
      const waterAdd = newTotal - vol;
      return {
        statement: `How much water must be added to ${vol} liters of a ${initPct}% solution to reduce its concentration to ${targetPct}%?`,
        given: [
          { label: 'Initial volume', value: `${vol} L` },
          { label: 'Initial concentration', value: `${initPct}%` },
          { label: 'Target concentration', value: `${targetPct}%` },
        ],
        formula: 'Constant Solute = V1 × C1 = V2 × C2',
        steps: [
          {
            title: 'Measure fixed dissolved substance',
            expression: `${vol} × ${initPct}% = ${fmt(solute)} L`,
            result: `${fmt(solute)} L stays constant`,
            explanation: 'Adding pure water never changes the amount of dissolved substance.',
            narration: `Inside the ${vol} liters, there are ${fmt(solute)} liters of active substance that remain completely constant.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: 'Find required new total volume',
            expression: `V2 = ${fmt(solute)} ÷ ${targetPct / 100} = ${fmt(newTotal)} L`,
            result: `New total = ${fmt(newTotal)} L`,
            explanation: `${fmt(solute)} L must represent ${targetPct}% of the final tank volume.`,
            narration: `For ${fmt(solute)} liters to be ${targetPct} percent of the solution, total volume must reach ${fmt(newTotal)} liters.`,
            startProgress: 0.35,
            endProgress: 0.72,
          },
          {
            title: 'Subtract initial volume',
            expression: `${fmt(newTotal)} − ${vol} = ${fmt(waterAdd)} L`,
            result: `Add ${fmt(waterAdd)} liters`,
            explanation: 'Only the extra water volume needs to be poured in.',
            narration: `Therefore, we must add ${fmt(waterAdd)} liters of pure water.`,
            startProgress: 0.72,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(waterAdd)} liters`,
        metrics: { initVol: vol, solute, newTotal, waterAdd, initPct, targetPct },
      };
    },
  },
];
