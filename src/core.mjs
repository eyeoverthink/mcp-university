// core.mjs — digests, canonicalization, signing. Zero dependencies.
import {createHash, generateKeyPairSync, sign as edsign, verify as edverify} from 'node:crypto';

export function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
export function sha256(text) {
  return 'sha256:' + createHash('sha256').update(text, 'utf8').digest('hex');
}
export function digestOf(value) {
  return sha256(canonical(value));
}
export function makeKeys() {
  const {publicKey, privateKey} = generateKeyPairSync('ed25519');
  return {
    publicPem: publicKey.export({type: 'spki', format: 'pem'}),
    privatePem: privateKey.export({type: 'pkcs8', format: 'pem'}),
  };
}
export function keyIdOf(publicPem) {
  return sha256(publicPem).slice(0, 26);
}
export function signDigest(privatePem, digestHex) {
  const sig = edsign(null, Buffer.from(digestHex, 'utf8'), privatePem);
  return 'ed25519:' + Buffer.from(sig).toString('hex');
}
export function verifySignature(publicPem, digestHex, sigHex) {
  try {
    return edverify(null, Buffer.from(digestHex, 'utf8'), publicPem, Buffer.from(sigHex.slice('ed25519:'.length), 'hex'));
  } catch { return false; }
}
