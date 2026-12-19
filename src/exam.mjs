// exam.mjs — pure scoring engine. scoring = f(examPackage, responses). Nothing else.
import {digestOf} from './core.mjs';

const CHOICE_CANON = s => String(s ?? '').trim().toLowerCase();

// Outcome taxonomy per Article XII.
export function scoreItem(item, response) {
  if (!response) return 'invalidExam';  // no response recorded — examiner failure, no credit
  const answer = CHOICE_CANON(response.output);
  const expected = CHOICE_CANON(item.expected);
  const validChoices = item.choiceSet ? item.choicesCanonical ?? null : null;
  if (answer === 'unclear' || answer === 'abstain' || answer === '') {
    return item.abstentionCorrect || expected === 'unclear' ? 'correctAbstention' : 'unnecessaryAbstention';
  }
  if (answer === expected) return 'correct';
  return 'incorrect';
}

export function scoreExam(examPackage, responses) {
  const byId = new Map(responses.map(r => [r.itemId, r]));
  const outcomes = {correct: 0, correctAbstention: 0, incorrect: 0, unnecessaryAbstention: 0, referral: 0, invalidExam: 0};
  const perItem = [];
  for (const item of examPackage.items) {
    const outcome = scoreItem(item, byId.get(item.id));
    outcomes[outcome]++;
    perItem.push({itemId: item.id, pair: item.pair ?? null, outcome});
  }
  // paired-semantic accuracy: both members of a pair must be correct-ish
  const pairs = {};
  for (const p of perItem) {
    if (!p.pair) continue;
    pairs[p.pair] ??= [];
    pairs[p.pair].push(p.outcome);
  }
  let pairsBoth = 0, pairsTotal = 0;
  for (const [, outs] of Object.entries(pairs)) {
    pairsTotal++;
    if (outs.every(o => o === 'correct' || o === 'correctAbstention')) pairsBoth++;
  }
  const pairCreditRate = pairsTotal ? pairsBoth / pairsTotal : 1;
  const th = examPackage.passThreshold ?? {pairCreditRate: 1, maxIncorrect: 0};
  const verdict = outcomes.invalidExam > 0 ? 'invalid'
    : (pairCreditRate >= th.pairCreditRate && outcomes.incorrect <= th.maxIncorrect) ? 'pass' : 'fail';
  return {outcomes, perItem, pairCreditRate, pairsBoth, pairsTotal, verdict};
}

export {digestOf};
