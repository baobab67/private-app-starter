// Smoke test of what must never break: start screen without the link, unlock with it, reload with no internet,
// no JavaScript or Content-Security-Policy errors, and a What's new note for this version.
//   APP_KEY=<k> node tools/smoke.cjs      (without APP_KEY only the start screen is tested)   exit 0 = pass
// Screenshots go to tools/out/ (git-ignored): look at them before every release.
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.join(__dirname, '..'), ROOT = path.join(REPO, 'app'), KEY = process.env.APP_KEY || '', OUT = path.join(__dirname, 'out');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const VH = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(REPO, 'vercel.json'))).headers[0].headers.map(h => [h.key, h.value]));
let offline = false;
const srv = http.createServer((q, r) => { if (offline) return r.destroy();
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { ...VH, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(r); });
const fails = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
{ const v = (/const APP_VERSION = '(v\d+)'/.exec(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8')) || [])[1], top = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/changelog.json')))[0];
  ok(top && top.v === v && top.items?.length, `What's new has a note for ${v}`);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); ok(sw.includes(`const V = 'app-${v}'`), 'sw.js cache name matches the version'); }
srv.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${srv.address().port}/`, b = await chromium.launch(), errs = [];
  fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const scheme of ['light', 'dark']) {
      const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, colorScheme: scheme }); const p = await ctx.newPage();
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/Content Security Policy|Refused to/.test(m.text())) errs.push('CSP: ' + m.text()); });
      await ctx.route(u => !u.href.startsWith(base), r => r.abort());
      await p.goto(base); await p.waitForTimeout(1200);
      ok(await p.isVisible('#gate'), `${scheme}: start screen shows without the link`); await p.screenshot({ path: path.join(OUT, `gate-${scheme}.png`) });
      if (KEY) {
        await p.goto(base + '#k=' + KEY); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 });
        ok(!(await p.url()).includes('k='), `${scheme}: link unlocks the app and the key leaves the address bar`);
        await p.screenshot({ path: path.join(OUT, `app-${scheme}.png`), fullPage: true });
        await p.click('#openSettings'); await p.screenshot({ path: path.join(OUT, `settings-${scheme}.png`) }); await p.keyboard.press('Escape');
        if (scheme === 'light') {
          await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
          offline = true; await ctx.setOffline(true); await p.reload(); await p.waitForSelector('#app:not([hidden])', { timeout: 15000 });
          ok(await p.isVisible('#main .card'), 'reload with no internet still shows the private content'); offline = false;
        }
      } else console.log('APP_KEY not set: skipping the unlocked checks');
      await ctx.close();
    }
    ok(!errs.length, 'no JavaScript or CSP errors' + (errs.length ? ': ' + [...new Set(errs)].join(' | ').slice(0, 400) : ''));
  } catch (e) { ok(false, 'crashed: ' + e.message.split('\n')[0]); }
  await b.close(); srv.close();
  console.log(fails.length ? `SMOKE: FAIL (${fails.length})` : 'SMOKE: PASS'); process.exit(fails.length ? 1 : 0);
});
