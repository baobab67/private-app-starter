# Private app starter

A starting point for a private phone app that you build by talking to Claude. It works offline, installs on the Home Screen,
and only people with your group link can open it. No coding needed.

**[Create my app](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbaobab67%2Fprivate-app-starter&project-name=my-app&repository-name=my-app)**
(copies this starter into your own private GitHub repository and puts it online with Vercel)

Then follow the guide: connect Claude to your new repository and send the starter message. Claude follows `CLAUDE.md`.

## What's inside
| File | What it does |
| --- | --- |
| `index.html`, `app.js`, `app.css` | The app: start screen, private content, Settings |
| `sw.js`, `manifest.webmanifest`, `icons/` | Offline use and the Home Screen icon |
| `vercel.json`, `robots.txt` | Security settings; keeps the app out of search engines |
| `data/` | `private.enc.json` (encrypted content), `gate.json` (backup phrase), `changelog.json` (version notes) |
| `scripts/keys.mjs` | Makes the group link and phrase; encrypts the content |
| `scripts/release.mjs`, `scripts/smoke.cjs` | New version number and note; the automatic test |
| `.github/` | The release gate (secret scan + test before publishing) and weekly update suggestions |
| `CLAUDE.md` | The rules Claude follows in this repository |

## Credits
Backup-phrase words: the EFF Large Wordlist by the Electronic Frontier Foundation, CC BY 3.0 US
(https://www.eff.org/dice). Starter code: MIT licence (see LICENSE).
