// Group key and private data. Plaintext must live OUTSIDE this repository; only encrypted files are committed.
//   node tools/keys.mjs new <plain.json>            new group key + backup phrase; encrypts the data; prints the link and phrase
//   APP_KEY=<k> node tools/keys.mjs encrypt <plain.json>   re-encrypt changed data with the same key (the link keeps working)
//   APP_KEY=<k> node tools/keys.mjs decrypt          print the current private data (to edit it outside the repo)
// <plain.json> = { "title": "...", "sections": [ { "heading": "...", "items": ["...", "..."] } ] }
// "new" on an existing app = a key change: old links and phrases stop working.
import fs from 'node:fs'; import path from 'node:path'; import { webcrypto as W } from 'node:crypto';
const C = W.subtle, ROOT = path.resolve(new URL('..', import.meta.url).pathname), f = p => path.join(ROOT, p);
const u64 = b => Buffer.from(b).toString('base64url'), b64 = s => Buffer.from(s, 'base64url');
const die = m => { console.error('keys: ' + m); process.exit(1); };
const [cmd, src] = process.argv.slice(2);
const aesKey = async (k, use) => C.importKey('raw', await C.digest('SHA-256', b64(k)), 'AES-GCM', false, [use]);
async function seal(obj, key) { const iv = W.getRandomValues(new Uint8Array(12)); return { v: 1, iv: u64(iv), ct: u64(await C.encrypt({ name: 'AES-GCM', iv }, key, Buffer.from(JSON.stringify(obj)))) }; }
function readPlain() {
  if (!src) die('give the path of the plaintext JSON file');
  const p = path.resolve(src); if (p.startsWith(ROOT + path.sep)) die('keep the plaintext OUTSIDE the repository (for example in /tmp), so it is never committed');
  const P = JSON.parse(fs.readFileSync(p, 'utf8')); if (!Array.isArray(P.sections)) die('plaintext needs a "sections" list'); return P;
}
const write = (p, o) => fs.writeFileSync(f(p), JSON.stringify(o) + '\n');

if (cmd === 'new') {
  const P = readPlain(), k = u64(W.getRandomValues(new Uint8Array(16)));
  const words = fs.readFileSync(f('tools/words.txt'), 'utf8').trim().split('\n'), pick = () => words[W.getRandomValues(new Uint32Array(1))[0] % words.length];
  const phrase = [pick(), pick(), pick(), pick()].join('-');
  write('app/data/private.enc.json', await seal(P, await aesKey(k, 'encrypt')));
  const salt = W.getRandomValues(new Uint8Array(16)), iter = 600000;
  const base = await C.importKey('raw', Buffer.from(phrase.replace(/[^a-z]/g, '')), 'PBKDF2', false, ['deriveKey']);
  const wrap = await C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  write('app/data/gate.json', { salt: u64(salt), iter, ...(await seal({ k }, wrap)) });
  console.log(`GROUP KEY (keep private; never commit or paste into files): ${k}\nGroup link: https://<your-app>.vercel.app/#k=${k}\nBackup phrase: ${phrase}`);
} else if (cmd === 'encrypt') {
  const k = process.env.APP_KEY || die('set APP_KEY to the group key'); write('app/data/private.enc.json', await seal(readPlain(), await aesKey(k, 'encrypt')));
  console.log('Encrypted app/data/private.enc.json with the same key. The group link still works.');
} else if (cmd === 'decrypt') {
  const k = process.env.APP_KEY || die('set APP_KEY to the group key'), box = JSON.parse(fs.readFileSync(f('app/data/private.enc.json')));
  console.log(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: b64(box.iv) }, await aesKey(k, 'decrypt'), b64(box.ct))));
} else die('usage: new <plain.json> | encrypt <plain.json> | decrypt');
