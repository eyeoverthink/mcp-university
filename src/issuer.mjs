// issuer.mjs — certificates as reproducible artifacts.
import {digestOf, signDigest, keyIdOf} from './core.mjs';
import {scoreExam} from './exam.mjs';

export function issueCertificate({examPackage, candidate, responses, keys, signer = 'university-local-test', scope = 'test'}) {
  const scoring = scoreExam(examPackage, responses);
  const cert = {
    format: 'mcp-university/certificate/v1',
    exam: {id: examPackage.id, version: examPackage.version, packageDigest: digestOf(examPackage), package: examPackage},
    candidate: {...candidate, declaredAt: candidate.declaredAt ?? new Date().toISOString()},
    responses,
    scoring: {
      outcomes: scoring.outcomes,
      pairCreditRate: scoring.pairCreditRate,
      verdict: scoring.verdict,
      scoredAt: new Date().toISOString(),
    },
    artifacts: {
      responsesDigest: digestOf(responses),
      scoringDigest: digestOf(scoring.perItem),
    },
    signatures: [],
    revocation: {examVersion: examPackage.version, revoked: false, errata: []},
  };
  const certDigest = digestOf(cert);
  cert.signatures.push({signer, keyId: keyIdOf(keys.publicPem), sig: signDigest(keys.privatePem, certDigest), scope, digestSigned: certDigest});
  return cert;
}
