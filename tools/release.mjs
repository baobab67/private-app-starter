// New version: bumps the number in app.js and sw.js together and adds a What's new note with the real time.
//   node tools/release.mjs "One plain sentence about what changed"
// The note is public (anyone with the web address can read data/changelog.json): no names, emails, phone numbers,
// booking references or group links. This script refuses the common slips.
import fs from 'node:fs';
const f = p => new URL('../' + p, import.meta.url), die = m => { console.error('release: ' + m); process.exit(1); };
const note = process.argv[2] || die('write a one-line note: node tools/release.mjs "What changed"');
if (note.length < 15) die('the note is too short to tell anyone what changed');
for (const [re, what] of [[/[\w.+-]+@[\w-]+\.[\w.]+/, 'an email address'], [/[#?&]k=/, 'the group link'], [/\+?\d[\d -]{7,}\d/, 'a phone number'], [/\b(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6,}\b/, 'a booking reference']])
  if (re.test(note) && !process.argv.includes('--force')) die(`the note looks like it has ${what}; notes are public (--force if it's a false alarm)`);
let app = fs.readFileSync(f('app/app.js'), 'utf8'), sw = fs.readFileSync(f('app/sw.js'), 'utf8');
const m = /const APP_VERSION = 'v(\d+)', APP_UPDATED = '[^']*'/.exec(app) || die('APP_VERSION not found in app.js');
const v = 'v' + (+m[1] + 1), at = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
app = app.replace(m[0], `const APP_VERSION = '${v}', APP_UPDATED = '${at}'`);
/const V = 'app-v\d+'/.test(sw) || die("const V = 'app-vN' not found in sw.js");
sw = sw.replace(/const V = 'app-v\d+'/, `const V = 'app-${v}'`);
const log = JSON.parse(fs.readFileSync(f('app/data/changelog.json'))); log.unshift({ v, date: at.slice(0, 10), at, items: [note] });
fs.writeFileSync(f('app/app.js'), app); fs.writeFileSync(f('app/sw.js'), sw); fs.writeFileSync(f('app/data/changelog.json'), JSON.stringify(log, null, 0).replace(/\},\{/g, '},\n{') + '\n');
console.log(`${v} ready. Commit and push to the "next" branch.`);
