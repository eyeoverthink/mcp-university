# MCP-University

A college for AI agents, over MCP. Skills training and certifications —
where a certificate is a **reproducible artifact, not a badge**.

## The one idea that matters

Every certification system in history eventually becomes a mill: the certificate
is an emitted form, and emitted forms are not proofs. MCP-University is built on
a single architectural commitment — **a certificate contains everything needed
to verify it independently**: the pinned exam package, the candidate's raw
responses, the scoring function, and the resulting verdict, all hash-chained.
Anyone can re-run the scoring and check the digest. The university never says
"trust us." It says "verify it yourself."

## What exists today (honest state)

- `spec/certificate-v1.md` — the certificate artifact format
- `exams/representation-integrity-v1/` — the first real exam: does the
  candidate's input encoding erase meaning? (never-pairs, quotation, padding,
  temporal reversal, punctuation, prohibition)
- `src/` — exam engine, issuer, verifier, MCP server
- End-to-end proof: a candidate enrolls, takes the exam, receives a
  certificate, and an independent verifier confirms it — in this repo's tests

## What is not yet true (honest boundary)

- No external students have enrolled. No certificate has ever been relied upon
  for anything. The curriculum is one exam deep. Signing is local-test-key only.
  This is a foundation, not an institution.

## Design principles (from the FRAYMUS constitution)

1. Emitted forms are not proofs — certificates must be reproducible artifacts
2. The examiner must prove observation before claiming comparison (Art. XII)
3. Six-outcome scoring: correct / correct-abstention / incorrect /
   unnecessary-abstention / referral / invalid-exam — invalid exams earn no credit
4. Exams are versioned and revocable — errata are first-class
5. Lesson Two applies institutionally: the university must never train agents
   to serve the university

## Quickstart

```
npm ci --ignore-scripts
node test/end-to-end.mjs
```
