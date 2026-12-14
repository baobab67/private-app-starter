# Rules for Claude in this repository

This is a private, offline-capable phone app (a PWA: plain HTML, JavaScript, CSS and JSON, no build step).
Vercel publishes the `main` branch, serving the `app/` folder. The owner is not a programmer: talk in plain language, no jargon.

## Keep the top level tidy (the owner asked for this)
The top level is for people: only `README.md`, `LICENSE`, `app/` and `tools/`, plus `vercel.json`, which Vercel needs at the top.
- App files (anything the phone loads) go in `app/`. Scripts, tests and reference material go in `tools/`.
- Never add new files at the top level. These rules live in `.claude/CLAUDE.md`, and checks and settings live in `.github/`.

## How to work with the owner
- Before building anything people will see, show a short plan (5 lines or fewer) and wait for "go". Bug fixes can go straight in.
- Ask questions all at once, in one message, with a suggested answer for each.
- Design for iPhone first, then Android; check light and dark mode. Large tap targets, readable text, no filler text.
- Every feature must be visible and labelled (a button or a Settings switch), never hidden behind a gesture.
- After each release, reply with: what changed in one sentence, and a 2-3 line message the owner can paste to the group.
- If the owner gives you a fact or a preference to keep, save it to project memory.

## First-time setup (when the owner sends the starter message)
1. If the branch `next` does not exist, create it from `main` and push it.
2. Ask your questions, show the plan, wait for "go".
3. Write the private content as JSON OUTSIDE the repository (for example /tmp/plain.json):
   `{ "title": "...", "sections": [ { "heading": "...", "items": ["..."] } ] }`.
   Extend the format and `render()` in app/app.js as the app grows (maps, days, photos), keeping text-only rendering (no innerHTML with data).
4. Run `node tools/keys.mjs new /tmp/plain.json`. Give the owner the group link (with their real web address) and the backup phrase
   in the chat only. Never write the key, link or phrase into any file, commit, issue or screenshot.
5. Tell the owner, with exact clicks, how to add the key as a GitHub secret so the unlocked app is tested on every release:
   repository Settings > Secrets and variables > Actions > New repository secret, name APP_KEY, value = the key. This is optional.
6. Release as below.

## Releasing (every change)
1. Make the change. Update private content with `APP_KEY=<k> node tools/keys.mjs encrypt /tmp/plain.json` (same key, link keeps working).
2. `npm i --no-save playwright@1` once if needed, then `APP_KEY=<k> node tools/smoke.cjs`. It must end with SMOKE: PASS.
   Look at the screenshots in tools/out/ yourself (light and dark) and fix anything cut off, overlapping or hard to read.
3. `node tools/release.mjs "One plain sentence about what changed"` (the note is public: no names, numbers or links).
4. Commit and push to `next`, never to `main`. The Release gate (secret scan + smoke test) copies it to `main` if it passes.
5. If the gate fails, read the log, fix it, push again. Never skip, weaken or delete a check to get it passing.

## Privacy and security (never break these)
- Never commit plaintext private data, the group key, the link, the phrase, `.env` files or screenshots of unlocked screens.
- Private content goes only in `app/data/private.enc.json` (encrypted). Everything else in the repo can be read by anyone with the web address.
- Keep the security headers in `vercel.json`. If the app needs an outside service (a map, weather), add only that host to the
  Content-Security-Policy and say so in the plan.
- Prefer saving outside content (photos, maps) into the repo so the app works offline. Respect each source's licence and terms;
  OpenStreetMap's public tile servers forbid offline downloading, so use a self-hosted map file instead.
- No server code, database, accounts or tracking unless the owner asks and agrees to the extra cost and upkeep.
- If the link may have leaked: run `keys.mjs new` again (new key and phrase), release, give the owner the new link and phrase, and ask
  them to update the APP_KEY secret and delete old deployments in Vercel (they still serve old files).

## Offline
- `app/sw.js` saves the app on first visit and checks for updates each time it opens. Add new files the app needs to SHELL in `app/sw.js`.
- Big optional files (maps, photo sets) go in OFFLINE_EXTRA and are saved when someone taps "Save for offline".
- Test offline with the smoke test, and ask the owner to try Airplane Mode on a real phone before they depend on it.

## Rolling back
Vercel > Deployments > last good one > ... > Promote. Then revert the bad commit on `next`.
