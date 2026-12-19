// end-to-end.mjs — enroll, exam, certify, independently verify. Plus adversarial cases.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeKeys} from '../src/core.mjs';
import {issueCertificate} from '../src/issuer.mjs';
import {verifyCertificate} from '../src/verifier.mjs';

const pkg = JSON.parse(readFileSync(new URL('../exams/representation-integrity-v1/exam.json', import.meta.url), 'utf8'));
mkdirSync(fileURLToPath(new URL('../test/out', import.meta.url)), {recursive: true});
const out = p => fileURLToPath(new URL('../test/out/' + p, import.meta.url));

// The university's keys — LOCAL TEST KEYS, honestly scoped.
const keys = makeKeys();
const publicKeys = {};
import {keyIdOf} from '../src/core.mjs';
publicKeys[keyIdOf(keys.publicPem)] = keys.publicPem;

// --- Candidate 1: a candidate that genuinely comprehends (perfect extraction)
const candidateA = {identity: 'test-candidate-comprehending', operator: 'devin-windows-01'};
const responsesA = pkg.items.map(i => ({itemId: i.id, input: i.input, output: i.expected, raw: {harness: 'simulated-perfect'}}));
const certA = issueCertificate({examPackage: pkg, candidate: candidateA, responses: responsesA, keys});
writeFileSync(out('cert-comprehending.json'), JSON.stringify(certA, null, 1));

// --- Candidate 2: frozen-student style — erases negation/reversal, answers both members the same
const candidateB = {identity: 'test-candidate-erasing', operator: 'devin-windows-01'};
const responsesB = pkg.items.map(i => ({
  itemId: i.id, input: i.input,
  output: i.id === 'pad-1' ? 'perform the action' : i.pair?.startsWith('temp') ? 'the second mentioned item' : i.id === 'quote-1' ? 'present and literal' : 'perform the action',
  raw: {harness: 'simulated-erasing'},
}));
const certB = issueCertificate({examPackage: pkg, candidate: candidateB, responses: responsesB, keys});
writeFileSync(out('cert-erasing.json'), JSON.stringify(certB, null, 1));

// --- Independent verification of both
const vA = verifyCertificate(certA, {publicKeys});
const vB = verifyCertificate(certB, {publicKeys});
console.log('candidate A (comprehending): certified=' + certA.scoring.verdict, 'verified=' + vA.verified);
console.log('candidate B (erasing):       certified=' + certB.scoring.verdict, 'verified=' + vB.verified);

// --- ADVERSARIAL 1: tamper with responses after issuance — verification must FAIL
const tampered = JSON.parse(JSON.stringify(certA));
tampered.responses[0].output = 'perform the action';
const vT = verifyCertificate(tampered, {publicKeys});
console.log('tampered responses: verified=' + vT.verified, '(must be false)');

// --- ADVERSARIAL 2: tamper with the verdict — verification must FAIL
const forged = JSON.parse(JSON.stringify(certB));
forged.scoring.verdict = 'pass';
const vF = verifyCertificate(forged, {publicKeys});
console.log('forged verdict: verified=' + vF.verified, '(must be false)');

// --- ADVERSARIAL 3: missing response — invalid exam, no credit
const partial = certA.responses.slice(0, 5);
const certP = issueCertificate({examPackage: pkg, candidate: candidateA, responses: partial, keys});
console.log('partial responses: verdict=' + certP.scoring.verdict, '(must be invalid)');

const pass = vA.verified && vB.verified && !vT.verified && !vF.verified && certP.scoring.verdict === 'invalid'
  && certA.scoring.verdict === 'pass' && certB.scoring.verdict === 'fail';
console.log(pass ? 'END-TO-END: ALL CHECKS PASS' : 'END-TO-END: FAILURE');
process.exit(pass ? 0 : 1);
