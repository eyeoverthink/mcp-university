// verifier.mjs — independent verification. Re-executes everything from raw material.
// A certificate that verifies is proof. One that does not is paper.
import {digestOf, verifySignature} from './core.mjs';
import {scoreExam} from './exam.mjs';

export function verifyCertificate(cert, {publicKeys = {}, errata = []} = {}) {
  const checks = [];
  const check = (name, ok, detail = '') => checks.push({name, ok, detail});

  // 1. structure
  check('format', cert.format === 'mcp-university/certificate/v1');

  // 2. exam package digest matches embedded package
  const pkgDigest = digestOf(cert.exam.package);
  check('exam-package-digest', pkgDigest === cert.exam.packageDigest, pkgDigest.slice(0, 30));

  // 3. responses digest
  check('responses-digest', digestOf(cert.responses) === cert.artifacts.responsesDigest);

  // 4. RE-EXECUTE scoring from raw material — the heart of the design
  const rescored = scoreExam(cert.exam.package, cert.responses);
  const verdictMatches = rescored.verdict === cert.scoring.verdict;
  check('verdict-reproduced', verdictMatches, `rescored=${rescored.verdict} certified=${cert.scoring.verdict}`);
  check('outcomes-reproduced', digestOf(rescored.perItem) === cert.artifacts.scoringDigest);
  check('pair-rate-reproduced', Math.abs(rescored.pairCreditRate - cert.scoring.pairCreditRate) < 1e-9);

  // 5. signatures — verify against the digest signed at issuance.
  // NOTE: signatures cover the pre-signature certificate; recompute by stripping signatures.
  const unsigned = {...cert, signatures: []};
  const certDigest = digestOf(unsigned);
  let sigsOk = cert.signatures.length > 0;
  for (const s of cert.signatures) {
    const pem = publicKeys[s.keyId];
    if (!pem) { sigsOk = false; continue; }
    if (s.digestSigned !== certDigest || !verifySignature(pem, certDigest, s.sig)) sigsOk = false;
  }
  check('signatures', sigsOk, `${cert.signatures.length} signature(s)`);

  // 6. revocation / errata
  const revoked = errata.some(e => e.examId === cert.exam.id && e.examVersion === cert.exam.version && e.revokes);
  check('not-revoked', !revoked);

  const verified = checks.every(c => c.ok);
  return {verified, checks, rescoredVerdict: rescored.verdict};
}
