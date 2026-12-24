import { AptitudeQuestion } from './types';

function fmt(n: number, decimals = 2): string {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
  return Number(n.toFixed(decimals)).toString();
}

function inr(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export const CURRICULUM_PART_2: AptitudeQuestion[] = [
  // Category 9 — Boats and Streams
  {
    id: 'q17-boat-speeds',
    number: 17,
    topicId: 'boats-and-streams',
    title: 'Upstream & Downstream Speeds',
    difficulty: 'Foundation',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'boat_speeds',
    parameters: [
      { key: 'boatSpeed', label: 'Boat speed', unit: 'km/h', defaultValue: 12, min: 6, max: 30, step: 1 },
      { key: 'streamSpeed', label: 'Stream speed', unit: 'km/h', defaultValue: 3, min: 1, max: 10, step: 1 },
    ],
    solve: (p) => {
      const b = p.boatSpeed ?? 12;
      const s = Math.min(b - 1, p.streamSpeed ?? 3);
      const up = b - s;
      const down = b + s;
      return {
        statement: `A boat travels at ${b} km/h in still water. The stream flows at ${s} km/h. Find its upstream and downstream speeds.`,
        given: [
          { label: 'Boat in still water (B)', value: `${b} km/h` },
          { label: 'Stream current (S)', value: `${s} km/h` },
        ],
        formula: 'Upstream = B − S;  Downstream = B + S',
        steps: [
          {
            title: 'Upstream (against the current)',
            expression: `${b} − ${s} = ${up} km/h`,
            result: `${up} km/h upstream`,
            explanation: 'The river current opposes the boat, reducing its effective forward speed.',
            narration: `Traveling upstream against the current reduces speed to ${b} minus ${s}, which is ${up} kilometers per hour.`,
            startProgress: 0,
            endProgress: 0.5,
          },
          {
            title: 'Downstream (with the current)',
            expression: `${b} + ${s} = ${down} km/h`,
            result: `${down} km/h downstream`,
            explanation: 'The river current pushes the boat along, adding directly to its speed.',
            narration: `Traveling downstream with the current boosts speed to ${b} plus ${s}, which is ${down} kilometers per hour.`,
            startProgress: 0.5,
            endProgress: 1,
          },
        ],
        finalAnswer: `${up} km/h upstream and ${down} km/h downstream`,
        metrics: { boatSpeed: b, streamSpeed: s, upSpeed: up, downSpeed: down, distance: 30 },
      };
    },
  },
  {
    id: 'q18-boat-roundtrip',
    number: 18,
    topicId: 'boats-and-streams',
    title: 'Boat Round-Trip Time',
    difficulty: 'Intermediate',
    sceneFamily: 'motion_vehicle',
    sceneVariant: 'boat_roundtrip',
    parameters: [
      { key: 'distance', label: 'One-way distance', unit: 'km', defaultValue: 30, min: 10, max: 60, step: 5 },
      { key: 'downSpeed', label: 'Downstream speed', unit: 'km/h', defaultValue: 15, min: 8, max: 30, step: 1 },
      { key: 'upSpeed', label: 'Upstream speed', unit: 'km/h', defaultValue: 10, min: 4, max: 20, step: 1 },
    ],
    solve: (p) => {
      const d = p.distance ?? 30;
      const down = p.downSpeed ?? 15;
      const up = p.upSpeed ?? 10;
      const tDown = d / down;
      const tUp = d / up;
      const total = tDown + tUp;
      return {
        statement: `A boat travels ${d} km downstream at ${down} km/h and returns upstream at ${up} km/h. Find the total journey time.`,
        given: [
          { label: 'One-way distance', value: `${d} km` },
          { label: 'Downstream speed', value: `${down} km/h` },
          { label: 'Upstream speed', value: `${up} km/h` },
        ],
        formula: 'Total Time = (d ÷ Down) + (d ÷ Up)',
        steps: [
          {
            title: 'Outward downstream leg',
            expression: `${d} ÷ ${down} = ${fmt(tDown)} hours`,
            result: `${fmt(tDown)} hours`,
            explanation: 'Moving with the stream takes less time.',
            narration: `The outward ${d}-kilometer trip downstream takes ${fmt(tDown)} hours.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: 'Return upstream leg',
            expression: `${d} ÷ ${up} = ${fmt(tUp)} hours`,
            result: `${fmt(tUp)} hours`,
            explanation: 'Returning against the stream is slower and adds extra time.',
            narration: `Returning upstream at ${up} kilometers per hour takes ${fmt(tUp)} hours.`,
            startProgress: 0.45,
            endProgress: 0.85,
          },
          {
            title: 'Sum both leg durations',
            expression: `${fmt(tDown)} + ${fmt(tUp)} = ${fmt(total)} hours`,
            result: `${fmt(total)} hours`,
            explanation: 'Total round-trip time is the sum of the two separate legs.',
            narration: `Together, the full round trip takes ${fmt(total)} hours.`,
            startProgress: 0.85,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(total)} hours`,
        metrics: { distance: d, downSpeed: down, upSpeed: up, tDown, tUp, totalTime: total },
      };
    },
  },

  // Category 10 — Probability
  {
    id: 'q19-bag-balls',
    number: 19,
    topicId: 'probability',
    title: 'Drawing a Blue Ball',
    difficulty: 'Foundation',
    sceneFamily: 'probability_selection',
    sceneVariant: 'ball_jar',
    parameters: [
      { key: 'red', label: 'Red balls', unit: 'balls', defaultValue: 5, min: 1, max: 9, step: 1 },
      { key: 'blue', label: 'Blue balls', unit: 'balls', defaultValue: 3, min: 1, max: 9, step: 1 },
    ],
    solve: (p) => {
      const red = Math.round(p.red ?? 5);
      const blue = Math.round(p.blue ?? 3);
      const total = red + blue;
      const pct = (blue / total) * 100;
      const gcdVal = (a: number, b: number): number => (b === 0 ? a : gcdVal(b, a % b));
      const g = gcdVal(blue, total);
      const frac = `${blue / g}/${total / g}`;
      return {
        statement: `A bag contains ${red} red balls and ${blue} blue balls. Find the probability of drawing a blue ball.`,
        given: [
          { label: 'Red balls', value: `${red}` },
          { label: 'Blue balls (favorable)', value: `${blue}` },
          { label: 'Total outcomes', value: `${total}` },
        ],
        formula: 'P(Blue) = Favorable Outcomes ÷ Total Outcomes',
        steps: [
          {
            title: 'Count all possible outcomes',
            expression: `${red} + ${blue} = ${total} balls`,
            result: `Total = ${total}`,
            explanation: 'Every ball in the jar is equally likely to be drawn.',
            narration: `There are ${red} red and ${blue} blue balls, giving ${total} equally likely outcomes.`,
            startProgress: 0,
            endProgress: 0.4,
          },
          {
            title: 'Form probability ratio',
            expression: `${blue} ÷ ${total} = ${frac} (${fmt(pct)}%)`,
            result: `${frac} or ${fmt(pct)}%`,
            explanation: 'Divide the count of favorable blue balls by the total count.',
            narration: `Since ${blue} balls are favorable, the probability is ${blue} over ${total}, or ${fmt(pct)} percent.`,
            startProgress: 0.4,
            endProgress: 1,
          },
        ],
        finalAnswer: `${frac} or ${fmt(pct)}%`,
        metrics: { red, blue, total, pct },
      };
    },
  },
  {
    id: 'q20-two-dice',
    number: 20,
    topicId: 'probability',
    title: 'Two Dice Sum Equal to 7',
    difficulty: 'Intermediate',
    sceneFamily: 'probability_selection',
    sceneVariant: 'dice_matrix',
    parameters: [
      { key: 'targetSum', label: 'Target sum', unit: '', defaultValue: 7, min: 2, max: 12, step: 1 },
    ],
    solve: (p) => {
      const target = Math.round(p.targetSum ?? 7);
      const pairs: string[] = [];
      for (let d1 = 1; d1 <= 6; d1++) {
        for (let d2 = 1; d2 <= 6; d2++) {
          if (d1 + d2 === target) pairs.push(`(${d1},${d2})`);
        }
      }
      const fav = pairs.length;
      const g = ((a: number, b: number) => {
        let x = a;
        let y = b;
        while (y) [x, y] = [y, x % y];
        return x || 1;
      })(fav, 36);
      const frac = `${fav / g}/${36 / g}`;
      return {
        statement: `Two fair dice are rolled. Find the probability that their sum is ${target}.`,
        given: [
          { label: 'Die 1 outcomes', value: '6' },
          { label: 'Die 2 outcomes', value: '6' },
          { label: 'Total outcomes (6 × 6)', value: '36' },
        ],
        formula: 'P(Sum) = Favorable Pairs ÷ 36',
        steps: [
          {
            title: 'Build the 6 × 6 sample space',
            expression: '6 × 6 = 36 ordered outcomes',
            result: '36 equally likely pairs',
            explanation: 'Every cell of the 6-by-6 grid represents one distinct roll pair.',
            narration: 'Rolling two fair dice creates thirty-six equally likely outcomes in a six-by-six grid.',
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: `Highlight pairs summing to ${target}`,
            expression: pairs.join('  '),
            result: `${fav} favorable pairs`,
            explanation: `There are exactly ${fav} pairs in the matrix that add up to ${target}.`,
            narration: `Highlighting the favorable diagonal reveals ${fav} pairs that sum to ${target}.`,
            startProgress: 0.45,
            endProgress: 0.80,
          },
          {
            title: 'Simplify probability fraction',
            expression: `${fav}/36 = ${frac}`,
            result: frac,
            explanation: `Reduced fraction equals ${fmt((fav / 36) * 100)}%.`,
            narration: `So the probability is ${fav} over 36, which simplifies to ${frac}.`,
            startProgress: 0.80,
            endProgress: 1,
          },
        ],
        finalAnswer: frac,
        metrics: { targetSum: target, favorable: fav, total: 36 },
      };
    },
  },

  // Category 11 — Permutations and Combinations
  {
    id: 'q21-seating-perm',
    number: 21,
    topicId: 'permutations-combinations',
    title: 'Seating Four People in a Row',
    difficulty: 'Foundation',
    sceneFamily: 'probability_selection',
    sceneVariant: 'chairs_perm',
    parameters: [
      { key: 'people', label: 'Number of people', unit: '', defaultValue: 4, min: 3, max: 5, step: 1 },
    ],
    solve: (p) => {
      const n = Math.round(p.people ?? 4);
      let fact = 1;
      const factors: number[] = [];
      for (let i = n; i >= 1; i--) {
        fact *= i;
        factors.push(i);
      }
      return {
        statement: `In how many different ways can ${n} distinct people sit in ${n} chairs?`,
        given: [
          { label: 'Distinct people', value: `${n}` },
          { label: 'Chairs in a row', value: `${n}` },
        ],
        formula: `${n}! = ${factors.join(' × ')}`,
        steps: [
          {
            title: 'Fill chairs one by one',
            expression: factors.map((f, i) => `Chair ${i + 1}: ${f} choices`).join(' · '),
            result: 'Decreasing options',
            explanation: 'Once a person sits, one fewer candidate remains for the next chair.',
            narration: `The first chair has ${n} choices, the next has ${n - 1}, decreasing down to one.`,
            startProgress: 0,
            endProgress: 0.55,
          },
          {
            title: 'Multiply independent choices',
            expression: `${factors.join(' × ')} = ${fact}`,
            result: `${fact} arrangements`,
            explanation: 'Because order matters for seating, we multiply every choice count.',
            narration: `Multiplying ${factors.join(' times ')} gives ${fact} distinct seating arrangements.`,
            startProgress: 0.55,
            endProgress: 1,
          },
        ],
        finalAnswer: String(fact),
        metrics: { people: n, totalWays: fact },
      };
    },
  },
  {
    id: 'q22-pair-combination',
    number: 22,
    topicId: 'permutations-combinations',
    title: 'Selecting a Pair from Five',
    difficulty: 'Intermediate',
    sceneFamily: 'probability_selection',
    sceneVariant: 'pair_combo',
    parameters: [
      { key: 'groupSize', label: 'Group size (n)', unit: '', defaultValue: 5, min: 4, max: 6, step: 1 },
    ],
    solve: (p) => {
      const n = Math.round(p.groupSize ?? 5);
      const ordered = n * (n - 1);
      const combos = ordered / 2;
      return {
        statement: `How many ways can 2 students be selected from a group of ${n}?`,
        given: [
          { label: 'Total students (n)', value: `${n}` },
          { label: 'Selected (r)', value: '2' },
        ],
        formula: 'C(n, 2) = n × (n − 1) ÷ 2',
        steps: [
          {
            title: 'Count ordered picks first',
            expression: `${n} × ${n - 1} = ${ordered}`,
            result: `${ordered} ordered pairs`,
            explanation: 'If order mattered, picking A then B would count separately from B then A.',
            narration: `There are ${n} times ${n - 1}, or ${ordered} ordered pairs.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: 'Remove duplicate reversals',
            expression: `${ordered} ÷ 2 = ${combos}`,
            result: `${combos} unique pairs`,
            explanation: 'Because selecting {A, B} is the exact same group as {B, A}, divide by 2! = 2.',
            narration: `Since picking A and B is the same as B and A, we divide by two to get ${combos} combinations.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: String(combos),
        metrics: { groupSize: n, combos, ordered },
      };
    },
  },

  // Category 12 — Clocks
  {
    id: 'q23-clock-angle',
    number: 23,
    topicId: 'clocks',
    title: 'Angle Between Hands at 3:30',
    difficulty: 'Foundation',
    sceneFamily: 'clock_angular',
    sceneVariant: 'static_angle',
    parameters: [
      { key: 'hour', label: 'Hour', unit: 'h', defaultValue: 3, min: 1, max: 11, step: 1 },
      { key: 'minute', label: 'Minute', unit: 'm', defaultValue: 30, min: 0, max: 55, step: 5 },
    ],
    solve: (p) => {
      const h = Math.round(p.hour ?? 3);
      const m = Math.round(p.minute ?? 30);
      const hourAngle = (h % 12) * 30 + m * 0.5;
      const minAngle = m * 6;
      const raw = Math.abs(hourAngle - minAngle);
      const angle = Math.min(raw, 360 - raw);
      return {
        statement: `Find the smaller angle between the clock hands at ${h}:${String(m).padStart(2, '0')}.`,
        given: [
          { label: 'Time', value: `${h}:${String(m).padStart(2, '0')}` },
          { label: 'Minute hand rate', value: '6° per min' },
          { label: 'Hour hand rate', value: '30°/hr + 0.5°/min' },
        ],
        formula: 'Angle = |30H − 5.5M|',
        steps: [
          {
            title: 'Locate the hour hand',
            expression: `30° × ${h} + 0.5° × ${m} = ${fmt(hourAngle)}°`,
            result: `${fmt(hourAngle)}° from 12`,
            explanation: 'The hour hand drifts halfway between hour marks at 30 minutes.',
            narration: `At ${h}:${String(m).padStart(2, '0')}, the hour hand sits at ${fmt(hourAngle)} degrees from twelve.`,
            startProgress: 0,
            endProgress: 0.4,
          },
          {
            title: 'Locate the minute hand',
            expression: `6° × ${m} = ${fmt(minAngle)}°`,
            result: `${fmt(minAngle)}° from 12`,
            explanation: 'Each minute corresponds to 360° ÷ 60 = 6°.',
            narration: `The minute hand points at ${fmt(minAngle)} degrees.`,
            startProgress: 0.4,
            endProgress: 0.72,
          },
          {
            title: 'Subtract to find smaller angle',
            expression: `|${fmt(minAngle)}° − ${fmt(hourAngle)}°| = ${fmt(angle)}°`,
            result: `${fmt(angle)} degrees`,
            explanation: 'Take the smaller arc (≤ 180°) between the two hands.',
            narration: `The smaller angle separating the hands is exactly ${fmt(angle)} degrees.`,
            startProgress: 0.72,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(angle)} degrees`,
        metrics: { hour: h, minute: m, hourAngle, minAngle, angle },
      };
    },
  },
  {
    id: 'q24-clock-coincide',
    number: 24,
    topicId: 'clocks',
    title: 'When Clock Hands Coincide',
    difficulty: 'Advanced',
    sceneFamily: 'clock_angular',
    sceneVariant: 'coincide',
    parameters: [
      { key: 'startHour', label: 'Starting hour', unit: 'h', defaultValue: 2, min: 1, max: 10, step: 1 },
    ],
    solve: (p) => {
      const h = Math.round(p.startHour ?? 2);
      const minsFloat = (60 * h) / 11;
      const wholeMin = Math.floor(minsFloat);
      const secs = (minsFloat - wholeMin) * 60;
      const timeStr = `${h}:${String(wholeMin).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
      return {
        statement: `At what time between ${h} and ${h + 1} o'clock will the clock hands coincide?`,
        given: [
          { label: `Initial gap at ${h}:00`, value: `${h * 30}°` },
          { label: 'Relative angular speed', value: '5.5° per minute (6° − 0.5°)' },
        ],
        formula: 'Minutes = (30H) ÷ 5.5 = (60H) ÷ 11',
        steps: [
          {
            title: 'Find initial angular separation',
            expression: `At ${h}:00 → ${h} × 30° = ${h * 30}° ahead`,
            result: `${h * 30}° gap`,
            explanation: 'At the top of the hour, the minute hand starts at 12 while the hour hand is already ahead.',
            narration: `At ${h} o'clock, the hour hand begins ${h * 30} degrees ahead of the minute hand.`,
            startProgress: 0,
            endProgress: 0.3,
          },
          {
            title: 'Apply relative closing speed',
            expression: `${h * 30}° ÷ (6° − 0.5°)/min = ${h * 60}/11 min`,
            result: `${fmt(minsFloat, 4)} minutes`,
            explanation: 'The minute hand gains 5.5° on the hour hand every minute.',
            narration: `Gaining 5.5 degrees each minute, the minute hand catches up after ${wholeMin} minutes and ${secs.toFixed(2)} seconds.`,
            startProgress: 0.3,
            endProgress: 0.85,
          },
          {
            title: 'Express as exact clock time',
            expression: `${h}:00 + ${wholeMin}m ${secs.toFixed(2)}s`,
            result: `≈ ${timeStr}`,
            explanation: 'Both hands overlap precisely at this moment.',
            narration: `Both hands coincide at approximately ${timeStr}.`,
            startProgress: 0.85,
            endProgress: 1,
          },
        ],
        finalAnswer: `Approximately ${timeStr}`,
        metrics: { startHour: h, exactMinutes: minsFloat, targetAngle: (h * 30 + minsFloat * 0.5) % 360 },
      };
    },
  },

  // Category 13 — Averages
  {
    id: 'q25-avg-add-student',
    number: 25,
    topicId: 'averages',
    title: 'Adding a Sixth Student Score',
    difficulty: 'Foundation',
    sceneFamily: 'value_redistribution',
    sceneVariant: 'add_student',
    parameters: [
      { key: 'initialAvg', label: '5-student average', unit: 'pts', defaultValue: 60, min: 30, max: 90, step: 5 },
      { key: 'newScore', label: '6th student score', unit: 'pts', defaultValue: 90, min: 20, max: 100, step: 5 },
    ],
    solve: (p) => {
      const avg = p.initialAvg ?? 60;
      const s6 = p.newScore ?? 90;
      const oldSum = 5 * avg;
      const newSum = oldSum + s6;
      const newAvg = newSum / 6;
      return {
        statement: `Five students have an average score of ${avg}. A sixth student scores ${s6}. Find the new average.`,
        given: [
          { label: 'Initial students', value: '5' },
          { label: 'Initial average', value: `${avg}` },
          { label: '6th score', value: `${s6}` },
        ],
        formula: 'New Average = (Old Sum + New Score) ÷ 6',
        steps: [
          {
            title: 'Find combined score of first 5',
            expression: `5 × ${avg} = ${oldSum}`,
            result: `${oldSum} points`,
            explanation: 'Total points equal count multiplied by average.',
            narration: `Five students at an average of ${avg} hold ${oldSum} total points.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: 'Pool in the 6th student',
            expression: `${oldSum} + ${s6} = ${newSum}`,
            result: `Total = ${newSum}`,
            explanation: 'Combine all six scores before redistributing evenly.',
            narration: `Adding the sixth student's ${s6} raises the pooled total to ${newSum}.`,
            startProgress: 0.35,
            endProgress: 0.70,
          },
          {
            title: 'Redistribute equally among 6',
            expression: `${newSum} ÷ 6 = ${fmt(newAvg)}`,
            result: `${fmt(newAvg)}`,
            explanation: 'Leveling all six towers gives the exact new average.',
            narration: `Sharing ${newSum} points equally across six students produces a new average of ${fmt(newAvg)}.`,
            startProgress: 0.70,
            endProgress: 1,
          },
        ],
        finalAnswer: fmt(newAvg),
        shortcut: `Surplus method: ${avg} + (${s6} − ${avg}) ÷ 6 = ${fmt(newAvg)}.`,
        metrics: { count: 5, initialAvg: avg, newScore: s6, oldSum, newSum, newAvg },
      };
    },
  },
  {
    id: 'q26-avg-remove',
    number: 26,
    topicId: 'averages',
    title: 'Removing a Value from Average',
    difficulty: 'Intermediate',
    sceneFamily: 'value_redistribution',
    sceneVariant: 'remove_value',
    parameters: [
      { key: 'initialAvg', label: '8-number average', unit: '', defaultValue: 15, min: 8, max: 30, step: 1 },
      { key: 'removed', label: 'Removed value', unit: '', defaultValue: 22, min: 4, max: 40, step: 1 },
    ],
    solve: (p) => {
      const avg = p.initialAvg ?? 15;
      const rem = p.removed ?? 22;
      const oldSum = 8 * avg;
      const newSum = oldSum - rem;
      const newAvg = newSum / 7;
      return {
        statement: `The average of eight numbers is ${avg}. If the number ${rem} is removed, find the new average.`,
        given: [
          { label: 'Count', value: '8 numbers' },
          { label: 'Average', value: `${avg}` },
          { label: 'Removed value', value: `${rem}` },
        ],
        formula: 'New Average = (Old Sum − Removed) ÷ 7',
        steps: [
          {
            title: 'Compute initial total',
            expression: `8 × ${avg} = ${oldSum}`,
            result: `${oldSum} units`,
            explanation: 'Eight blocks averaging ' + avg + ' contain ' + oldSum + ' units total.',
            narration: `Eight values with average ${avg} contain ${oldSum} total units.`,
            startProgress: 0,
            endProgress: 0.35,
          },
          {
            title: `Remove ${rem} units`,
            expression: `${oldSum} − ${rem} = ${newSum}`,
            result: `${newSum} remaining`,
            explanation: 'One value leaves the pool along with its units.',
            narration: `Removing ${rem} leaves ${newSum} units distributed across seven remaining positions.`,
            startProgress: 0.35,
            endProgress: 0.72,
          },
          {
            title: 'Average the remaining 7',
            expression: `${newSum} ÷ 7 = ${fmt(newAvg)}`,
            result: fmt(newAvg),
            explanation: 'Level the remaining 7 positions equally.',
            narration: `Dividing ${newSum} by seven yields a new average of ${fmt(newAvg)}.`,
            startProgress: 0.72,
            endProgress: 1,
          },
        ],
        finalAnswer: fmt(newAvg),
        metrics: { count: 8, initialAvg: avg, removed: rem, oldSum, newSum, newAvg },
      };
    },
  },

  // Category 14 — Ages
  {
    id: 'q27-father-son',
    number: 27,
    topicId: 'ages',
    title: 'Father Twice Son’s Age',
    difficulty: 'Foundation',
    sceneFamily: 'timeline_age',
    sceneVariant: 'double_age',
    parameters: [
      { key: 'fatherAge', label: 'Father age', unit: 'yrs', defaultValue: 40, min: 28, max: 60, step: 2 },
      { key: 'sonAge', label: 'Son age', unit: 'yrs', defaultValue: 10, min: 4, max: 20, step: 1 },
    ],
    solve: (p) => {
      const f = p.fatherAge ?? 40;
      const s = Math.min(f - 18, p.sonAge ?? 10);
      const x = f - 2 * s;
      const futureF = f + x;
      const futureS = s + x;
      return {
        statement: `A father is ${f} years old and his son is ${s}. After how many years will the father be twice the son's age?`,
        given: [
          { label: 'Father present age', value: `${f} years` },
          { label: 'Son present age', value: `${s} years` },
        ],
        formula: `${f} + x = 2(${s} + x)`,
        steps: [
          {
            title: 'Set up the future age equation',
            expression: `${f} + x = 2 × (${s} + x)`,
            result: `${f} + x = ${2 * s} + 2x`,
            explanation: 'Both ages increase by the same number of years x.',
            narration: `After x years, the father is ${f} plus x and the son is ${s} plus x.`,
            startProgress: 0,
            endProgress: 0.4,
          },
          {
            title: 'Solve for x',
            expression: `x = ${f} − ${2 * s} = ${x} years`,
            result: `${x} years`,
            explanation: `At that moment, the father is ${futureF} and the son is ${futureS} (${futureF} = 2 × ${futureS}).`,
            narration: `Solving for x shows the father will be twice as old in ${x} years, at ages ${futureF} and ${futureS}.`,
            startProgress: 0.4,
            endProgress: 1,
          },
        ],
        finalAnswer: `${x} years`,
        metrics: { ageA: f, ageB: s, yearsLater: Math.max(0, x), finalA: futureF, finalB: futureS },
      };
    },
  },
  {
    id: 'q28-ages-ratio',
    number: 28,
    topicId: 'ages',
    title: 'Ages from Ratio and Sum',
    difficulty: 'Foundation',
    sceneFamily: 'timeline_age',
    sceneVariant: 'ratio_age',
    parameters: [
      { key: 'totalAge', label: 'Sum of ages', unit: 'yrs', defaultValue: 48, min: 16, max: 96, step: 8 },
      { key: 'ratioA', label: 'A ratio parts', unit: 'u', defaultValue: 3, min: 1, max: 6, step: 1 },
      { key: 'ratioB', label: 'B ratio parts', unit: 'u', defaultValue: 5, min: 1, max: 6, step: 1 },
    ],
    solve: (p) => {
      const total = p.totalAge ?? 48;
      const rA = Math.round(p.ratioA ?? 3);
      const rB = Math.round(p.ratioB ?? 5);
      const unit = total / (rA + rB);
      const ageA = rA * unit;
      const ageB = rB * unit;
      return {
        statement: `The present ages of A and B are in the ratio ${rA}:${rB}. Their total age is ${total} years. Find their ages.`,
        given: [
          { label: 'Ratio A : B', value: `${rA} : ${rB}` },
          { label: 'Total age', value: `${total} years` },
        ],
        formula: '1 unit = Total Age ÷ (rA + rB)',
        steps: [
          {
            title: 'Find value of one age unit',
            expression: `${total} ÷ (${rA} + ${rB}) = ${fmt(unit)} years`,
            result: `1 unit = ${fmt(unit)} yrs`,
            explanation: `Together their timelines contain ${rA + rB} equal units.`,
            narration: `Dividing ${total} total years by ${rA + rB} units makes each unit ${fmt(unit)} years.`,
            startProgress: 0,
            endProgress: 0.45,
          },
          {
            title: 'Multiply by each ratio part',
            expression: `A = ${rA} × ${fmt(unit)} = ${fmt(ageA)},  B = ${rB} × ${fmt(unit)} = ${fmt(ageB)}`,
            result: `${fmt(ageA)} and ${fmt(ageB)} years`,
            explanation: 'Their ages add directly back to the given total.',
            narration: `A is ${fmt(ageA)} years old and B is ${fmt(ageB)} years old.`,
            startProgress: 0.45,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(ageA)} and ${fmt(ageB)} years`,
        metrics: { ratioA: rA, ratioB: rB, unitVal: unit, ageA, ageB, totalAge: total },
      };
    },
  },

  // Category 15 — Percentages
  {
    id: 'q29-salary-increase',
    number: 29,
    topicId: 'percentages',
    title: 'Salary Percentage Increase',
    difficulty: 'Foundation',
    sceneFamily: 'financial_growth',
    sceneVariant: 'salary_boost',
    parameters: [
      { key: 'salary', label: 'Base salary', unit: '₹', defaultValue: 20000, min: 5000, max: 60000, step: 2000 },
      { key: 'increasePct', label: 'Increase', unit: '%', defaultValue: 15, min: 5, max: 50, step: 5 },
    ],
    solve: (p) => {
      const base = p.salary ?? 20000;
      const pct = p.increasePct ?? 15;
      const inc = (base * pct) / 100;
      const next = base + inc;
      return {
        statement: `A salary of ${inr(base)} increases by ${pct}%. Find the new salary.`,
        given: [
          { label: 'Original salary', value: inr(base) },
          { label: 'Percentage increase', value: `${pct}%` },
        ],
        formula: 'New Salary = Base + (Base × % ÷ 100)',
        steps: [
          {
            title: `Compute ${pct}% raise amount`,
            expression: `${inr(base)} × ${pct}/100 = ${inr(inc)}`,
            result: `+${inr(inc)}`,
            explanation: 'Split the salary into 100 equal percentage units to visualize the exact raise.',
            narration: `${pct} percent of ${inr(base)} adds an extra ${inr(inc)}.`,
            startProgress: 0,
            endProgress: 0.5,
          },
          {
            title: 'Add raise to original salary',
            expression: `${inr(base)} + ${inr(inc)} = ${inr(next)}`,
            result: inr(next),
            explanation: `The new salary equals ${100 + pct}% of the original amount.`,
            narration: `Adding the raise brings the new salary to ${inr(next)}.`,
            startProgress: 0.5,
            endProgress: 1,
          },
        ],
        finalAnswer: inr(next),
        metrics: { base, pct, inc, finalVal: next },
      };
    },
  },
  {
    id: 'q30-successive-pct',
    number: 30,
    topicId: 'percentages',
    title: 'Equal Increase Then Decrease',
    difficulty: 'Intermediate',
    sceneFamily: 'financial_growth',
    sceneVariant: 'pct_paradox',
    parameters: [
      { key: 'changePct', label: 'Change % (up & down)', unit: '%', defaultValue: 20, min: 5, max: 50, step: 5 },
    ],
    solve: (p) => {
      const x = p.changePct ?? 20;
      const base = 100;
      const upVal = base + x;
      const dropAmt = (upVal * x) / 100;
      const finalVal = upVal - dropAmt;
      const netLoss = base - finalVal;
      return {
        statement: `A product's price increases by ${x}% and then decreases by ${x}%. Find the overall percentage change.`,
        given: [
          { label: 'Starting baseline', value: '100 units' },
          { label: 'Increase then decrease', value: `+${x}% then −${x}%` },
        ],
        formula: 'Net Change = −(x²) ÷ 100 %',
        steps: [
          {
            title: `Add ${x}% to 100 units`,
            expression: `100 + ${x} = ${upVal} units`,
            result: `${upVal} units`,
            explanation: `The first +${x}% acts on the baseline of 100 units.`,
            narration: `Starting with 100 units, a ${x} percent increase adds ${x} units to reach ${upVal}.`,
            startProgress: 0,
            endProgress: 0.4,
          },
          {
            title: `Subtract ${x}% from ${upVal} units`,
            expression: `${x}% of ${upVal} = ${fmt(dropAmt)} → ${upVal} − ${fmt(dropAmt)} = ${fmt(finalVal)}`,
            result: `−${fmt(dropAmt)} units removed`,
            explanation: `Because the base is now larger (${upVal}), removing ${x}% cuts more than was originally added!`,
            narration: `Now a ${x} percent decrease removes ${fmt(dropAmt)} units from the new total, dropping to ${fmt(finalVal)}.`,
            startProgress: 0.4,
            endProgress: 0.80,
          },
          {
            title: 'Measure overall change',
            expression: `${fmt(finalVal)} − 100 = −${fmt(netLoss)}%`,
            result: `${fmt(netLoss)}% decrease`,
            explanation: 'Equal percentage up and down never cancel each other out.',
            narration: `Overall, the price ends ${fmt(netLoss)} percent lower than where it started.`,
            startProgress: 0.80,
            endProgress: 1,
          },
        ],
        finalAnswer: `${fmt(netLoss)}% decrease`,
        shortcut: `Shortcut: −(${x}² ÷ 100) = −${fmt(netLoss)}%.`,
        metrics: { base, changePct: x, upVal, dropAmt, finalVal, netLoss },
      };
    },
  },
];
