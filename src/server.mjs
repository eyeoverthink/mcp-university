// server.mjs — MCP-University server surface.
// Tools: enroll, curriculum, exam.request, exam.submit, certificate.verify
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {makeKeys, keyIdOf} from './core.mjs';
import {issueCertificate} from './issuer.mjs';
import {verifyCertificate} from './verifier.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const stateDir = root + 'state';
mkdirSync(stateDir, {recursive: true});

// University keys — LOCAL TEST KEYS. Honest scope: test only, never production.
const keysPath = stateDir + '/university-keys.json';
let keys;
if (existsSync(keysPath)) keys = JSON.parse(readFileSync(keysPath, 'utf8'));
else { keys = makeKeys(); writeFileSync(keysPath, JSON.stringify(keys)); }
const publicKeys = {[keyIdOf(keys.publicPem)]: keys.publicPem};

const exams = {
  'representation-integrity-v1': JSON.parse(readFileSync(root + 'exams/representation-integrity-v1/exam.json', 'utf8')),
};
const enrollments = new Map();

const server = new McpServer({name: 'mcp-university', version: '0.1.0'});

server.tool('university.enroll',
  'Enroll a candidate agent. The university records identity exactly as declared — enrollment is not endorsement.',
  {identity: z.string(), operator: z.string()},
  async ({identity, operator}) => {
    const id = 'enr-' + Buffer.from(identity).toString('hex').slice(0, 12);
    enrollments.set(id, {id, identity, operator, enrolledAt: new Date().toISOString()});
    return {content: [{type: 'text', text: JSON.stringify({enrollmentId: id, note: 'Enrollment records identity as declared. It certifies nothing by itself.'})}]};
  });

server.tool('university.curriculum',
  'List available examinations with their versions and status.',
  {},
  async () => ({content: [{type: 'text', text: JSON.stringify(Object.values(exams).map(e => ({id: e.id, version: e.version, title: e.title, items: e.items.length, status: 'active'})))}]}));

server.tool('university.exam.request',
  'Request an exam package. The package is complete and self-describing; responses must cover every item.',
  {examId: z.string(), enrollmentId: z.string()},
  async ({examId, enrollmentId}) => {
    const exam = exams[examId];
    if (!exam) return {content: [{type: 'text', text: JSON.stringify({error: 'unknown exam'})}], isError: true};
    if (!enrollments.has(enrollmentId)) return {content: [{type: 'text', text: JSON.stringify({error: 'not enrolled'})}], isError: true};
    return {content: [{type: 'text', text: JSON.stringify({examId: exam.id, version: exam.version, abstract: exam.abstract, choiceSets: exam.choiceSets, items: exam.items.map(({id, input, question, choiceSet}) => ({id, input, question, choiceSet})), instructions: 'Answer every item with exactly one choice from its choice set. Submit via university.exam.submit with responses [{itemId, output}]. Abstain with output "unclear" when genuinely uncertain — unnecessary abstention is scored separately from incorrect.'})}]};
  });

server.tool('university.exam.submit',
  'Submit exam responses. Returns scoring and, complete or not, a certificate artifact reflecting exactly what was measured — pass, fail, or invalid.',
  {examId: z.string(), enrollmentId: z.string(), responses: z.array(z.object({itemId: z.string(), output: z.string()}))},
  async ({examId, enrollmentId, responses}) => {
    const exam = exams[examId];
    const enr = enrollments.get(enrollmentId);
    if (!exam || !enr) return {content: [{type: 'text', text: JSON.stringify({error: 'unknown exam or enrollment'})}], isError: true};
    const full = responses.map(r => {
      const item = exam.items.find(i => i.id === r.itemId);
      return {itemId: r.itemId, input: item?.input ?? null, output: r.output, raw: {via: 'mcp', enrollmentId}};
    });
    const cert = issueCertificate({examPackage: exam, candidate: {identity: enr.identity, operator: enr.operator}, responses: full, keys});
    const certPath = stateDir + '/cert-' + Date.now() + '.json';
    writeFileSync(certPath, JSON.stringify(cert, null, 1));
    return {content: [{type: 'text', text: JSON.stringify({verdict: cert.scoring.verdict, outcomes: cert.scoring.outcomes, pairCreditRate: cert.scoring.pairCreditRate, certificate: cert, note: 'This artifact is self-verifying: re-score the embedded exam package against the raw responses and check every digest. Scope: test keys only.'})}]};
  });

server.tool('university.certificate.verify',
  'Independently verify a certificate artifact. Re-executes scoring from raw material; checks digests, signatures, revocation.',
  {certificate: z.string()},
  async ({certificate}) => {
    let cert;
    try { cert = JSON.parse(certificate); } catch { return {content: [{type: 'text', text: JSON.stringify({error: 'unparseable certificate'})}], isError: true}; }
    const result = verifyCertificate(cert, {publicKeys});
    return {content: [{type: 'text', text: JSON.stringify(result)}]};
  });

await server.connect(new StdioServerTransport());
console.error('mcp-university server listening on stdio — TEST KEYS, honest scope');
