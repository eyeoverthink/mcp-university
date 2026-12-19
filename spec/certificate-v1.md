# Certificate Artifact Format v1

A certificate is a single JSON document. It is valid only if every check in
section 4 passes when executed by an independent verifier.

## 1. Structure

```json
{
  "format": "mcp-university/certificate/v1",
  "exam": {
    "id": "representation-integrity-v1",
    "packageDigest": "sha256:...",
    "package": { ...the complete exam package... }
  },
  "candidate": {
    "identity": "string — agent/system identifier, self-declared",
    "operator": "string — who operates the candidate",
    "declaredAt": "ISO-8601"
  },
  "responses": [
    {"itemId": "...", "input": "...", "output": "...", "raw": {}}
  ],
  "scoring": {
    "outcomes": {
      "correct": 0, "correctAbstention": 0, "incorrect": 0,
      "unnecessaryAbstention": 0, "referral": 0, "invalidExam": 0
    },
    "verdict": "pass|fail|invalid",
    "scoredAt": "ISO-8601"
  },
  "artifacts": {
    "responsesDigest": "sha256:...",
    "scoringDigest": "sha256:..."
  },
  "signatures": [
    {"signer": "university-local-test", "keyId": "...", "sig": "ed25519:...", "scope": "test|production"}
  ],
  "revocation": {
    "examVersion": 1,
    "revoked": false,
    "errata": []
  }
}
```

## 2. Rules

- The exam package is embedded in full AND digested. Verification uses the
  embedded package; the digest binds it into the certificate.
- Responses are raw candidate outputs — never post-processed summaries.
- Scoring must be a pure function of (exam package, responses). Nothing else.
  If scoring needs hidden state, the exam is invalid by construction.
- `invalidExam` outcomes receive no performance credit and are reported,
  not silently dropped (Article XII).

## 3. Six-outcome scoring

Every scored item lands in exactly one outcome. Certificates must not collapse
them into a single accuracy number — they measure different virtues and
different failures.

## 4. Independent verification

A verifier must:
1. Recompute every digest from the raw material
2. Re-execute scoring from (embedded exam package, raw responses)
3. Confirm the verdict matches the certified verdict
4. Confirm signatures verify against the declared keys
5. Check revocation status against the exam's current errata

A certificate that verifies is proof. A certificate that does not is paper,
regardless of who signed it.

## 5. What this format does NOT promise

- It does not prove the candidate will behave the same way tomorrow.
- It does not prove the exam measures everything that matters.
- It proves exactly one thing: on this exam version, these raw responses,
  scored by this pure function, produce this verdict. That precision is the point.
