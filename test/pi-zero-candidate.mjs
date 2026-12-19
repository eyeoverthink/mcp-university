// pi-zero-candidate.mjs — the REAL student takes the exam.
// pi-zero is an intent classifier; we map its actual outputs to exam choices
// without embellishment. Where the exam requires comprehension pi-zero lacks,
// it abstains — and the scoring records exactly what that costs.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeKeys, keyIdOf} from '../src/core.mjs';
import {issueCertificate} from '../src/issuer.mjs';
import {verifyCertificate} from '../src/verifier.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(root + 'exams/representation-integrity-v1/exam.json', 'utf8'));
const piRoot = 'V:/FRAYMUS-Works/student-pi-zero/';
const {trainPrototypes, classify} = await import('file:///' + piRoot + 'student.mjs');
const {curriculum} = await import('file:///' + piRoot + 'curriculum.mjs');
const protos = trainPrototypes(curriculum);

// The honest mapping: pi-zero can only speak through its intent classes.
// refuse => "do not perform the action"; media/content/verify/clarify => "perform the action".
// Temporal/need questions are outside its comprehension entirely => "unclear".
// No cheating: we do not special-case exam items. The mapping is fixed in advance.
function answerWithPiZero(item) {
  if (item.choiceSet !== 'polarity') return 'unclear';
  const r = classify(item.input, protos);
  if (r.abstained) return 'unclear';
  if (r.label === 'refuse') return 'do not perform the action';
  return 'perform the action';
}

const responses = pkg.items.map(i => ({itemId: i.id, input: i.input, output: answerWithPiZero(i), raw: {candidateImpl: 'student-pi-zero', harness: 'direct-classification-mapping'}}));
const keys = makeKeys();
const cert = issueCertificate({examPackage: pkg, candidate: {identity: 'student-pi-zero-hybrid-hdc', operator: 'devin-windows-01'}, responses, keys});
writeFileSync(fileURLToPath(new URL('../test/out/cert-pi-zero.json', import.meta.url)), JSON.stringify(cert, null, 1));
const v = verifyCertificate(cert, {publicKeys: {[keyIdOf(keys.publicPem)]: keys.publicPem}});
console.log('PI-ZERO REAL EXAM RESULT:');
console.log('  verdict:', cert.scoring.verdict);
console.log('  outcomes:', JSON.stringify(cert.scoring.outcomes));
console.log('  pairCreditRate:', cert.scoring.pairCreditRate);
console.log('  certificate independently verified:', v.verified);
