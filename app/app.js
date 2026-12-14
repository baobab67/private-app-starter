// Our app: a private, offline-capable phone app. No build step, no server.
// Private content lives in data/private.enc.json, encrypted (AES-GCM) with the group key k.
// k travels only in the group link (#k=...) and is never sent to the server. See CLAUDE.md, "Privacy".
'use strict';
const APP_VERSION = 'v1', APP_UPDATED = '2026-01-01T00:00:00Z';
const C = crypto.subtle, $ = s => document.querySelector(s);
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const KEY_STORE = 'app.k';

async function aesKey(k) { return C.importKey('raw', await C.digest('SHA-256', b64(k)), 'AES-GCM', false, ['decrypt']); }
async function openBox(box, key) { return JSON.parse(new TextDecoder().decode(await C.decrypt({ name: 'AES-GCM', iv: b64(box.iv) }, key, b64(box.ct)))); }
async function getJSON(url) { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status === 404 ? 'missing' : 'http ' + r.status); return r.json(); }

// Unlock with the group key: decrypt the private file. Throws if the key is wrong or the file is missing.
async function unlock(k) { return openBox(await getJSON('data/private.enc.json'), await aesKey(k)); }

// The four-word backup phrase unwraps k from data/gate.json (PBKDF2-SHA256, many rounds, so guessing is slow).
async function kFromPhrase(phrase) {
  const g = await getJSON('data/gate.json'), norm = phrase.toLowerCase().replace(/[^a-z]/g, '');
  const base = await C.importKey('raw', new TextEncoder().encode(norm), 'PBKDF2', false, ['deriveKey']);
  const key = await C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(g.salt), iterations: g.iter }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return (await openBox(g, key)).k;
}

function gate(msg) {
  $('#app').hidden = true; $('#gate').hidden = false;
  if (msg) $('#gateMsg').textContent = msg;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('#pasteLink').hidden = !standalone; // iPhone Home Screen apps don't share Safari's storage
}

function el(tag, attrs, ...kids) { const e = document.createElement(tag); Object.assign(e, attrs || {}); for (const k of kids) if (k != null) e.append(k); return e; }

// Render the private content: { title, sections: [{ heading, items: [text, ...] }] }. Text only (no HTML), so nothing can inject script.
function render(P) {
  $('#gate').hidden = true; $('#app').hidden = false;
  document.title = $('#title').textContent = P.title || 'Our app';
  const main = $('#main'); main.replaceChildren();
  for (const s of P.sections || []) main.append(el('section', { className: 'card private' }, el('h2', { textContent: s.heading }), el('ul', {}, ...(s.items || []).map(t => el('li', { textContent: t })))));
}

async function tryKey(k, fromLink) {
  try { const P = await unlock(k); localStorage.setItem(KEY_STORE, k); render(P); return true; }
  catch (e) {
    if (e.message === 'missing') gate('This app is not set up yet. Ask Claude to "make the group link".');
    else if (!navigator.onLine && fromLink) gate('Connect to Wi-Fi once, then open the link again.');
    else { if (!fromLink) localStorage.removeItem(KEY_STORE); gate(fromLink ? 'That link didn’t work. Check you copied all of it.' : 'The group link has changed. Open the new link you were sent.'); }
    return false;
  }
}

async function start() {
  applyTheme();
  const hk = (/[#&]k=([A-Za-z0-9_-]{22})/.exec(location.hash) || [])[1];
  if (hk) { history.replaceState(null, '', location.pathname + location.search); await tryKey(hk, true); }
  else { const k = localStorage.getItem(KEY_STORE); if (k) await tryKey(k, false); else gate(); }
}

$('#phraseForm').addEventListener('submit', async e => {
  e.preventDefault();
  try { await tryKey(await kFromPhrase($('#phrase').value), true); } catch { gate('That phrase didn’t work. Check the four words.'); }
});
$('#pasteLink').addEventListener('click', async () => {
  try { const t = await navigator.clipboard.readText(), m = /[#&]k=([A-Za-z0-9_-]{22})/.exec(t); if (m) await tryKey(m[1], true); else gate('Copy the whole group link first, then tap Paste.'); }
  catch { gate('Allow paste, or type the backup phrase instead.'); }
});

// Settings
function applyTheme() { const t = localStorage.getItem('app.theme') || 'auto'; $('#theme').value = t; if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; }
$('#theme').addEventListener('change', e => { localStorage.setItem('app.theme', e.target.value); applyTheme(); });
$('#openSettings').addEventListener('click', () => $('#settings').showModal());
$('#version').textContent = APP_VERSION;
$('#version').addEventListener('click', async () => {
  const ul = $('#changelog'); ul.hidden = !ul.hidden; if (ul.hidden) return;
  try { const log = await getJSON('data/changelog.json'); ul.replaceChildren(...log.slice(0, 10).map(r => el('li', { textContent: `${r.v} (${r.date}): ${r.items.join(' ')}` }))); } catch { ul.replaceChildren(el('li', { textContent: 'Connect to see what’s new.' })); }
});
$('#lock').addEventListener('click', () => { localStorage.removeItem(KEY_STORE); location.reload(); });
$('#saveOffline').addEventListener('click', async () => {
  const s = $('#offlineStatus'); s.textContent = 'Saving…';
  try { const reg = await navigator.serviceWorker.ready; const ch = new MessageChannel();
    ch.port1.onmessage = e => { s.textContent = e.data.ok ? `Saved ${e.data.count} files. The app works without internet.` : 'Could not save everything. Try again on Wi-Fi.'; };
    reg.active.postMessage('save-offline', [ch.port2]); } catch { s.textContent = 'Offline saving is not available in this browser.'; }
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
  let reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
}
addEventListener('hashchange', () => { if (/[#&]k=/.test(location.hash)) start(); });
start();
