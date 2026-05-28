# Plethora Bit Starter

## First 10 Minutes

Run everything from this folder:

```sh
npm ci
npm run build
npm run check
node plethora.js login
node plethora.js whoami
node plethora.js upload dist/bit.js --title "My Bit" --tags art
```

`npm ci` installs the exact versions pinned in `package-lock.json`. If you are on an older copy of the starter without a lockfile, run `npm install` once first.

Then open Plethora, go to Profile -> Uploads, and tap the draft to preview it. Once it looks right, publish from the app or run:

```sh
node plethora.js publish <bit-id>
```

The usual loop is: edit `src/index.js`, run `npm run build`, run `npm run check`, then upload `dist/bit.js`.

Canonical starter files:

- `src/index.js` is the bit you edit.
- `npm run build` writes `dist/bit.js`.
- `npm run check` validates the built bit against the current Plethora contract.
- `node plethora.js login` signs you in for uploads. Enter your password, or leave it blank to receive an email code. If Supabase still sends a magic link, paste the full link at the code prompt. The email-code path is best if your Plethora account was created with Google sign-in.
- If email-code login says `email rate limit exceeded`, wait a few minutes before requesting another code, or sign in with the account password instead of leaving the password prompt blank.
- `node plethora.js whoami` confirms which Plethora account and profile the CLI will upload to.
- `CLAUDE.md` and `BIT_BEST_PRACTICES.md` are the creator/AI guidance.
- `.agents/skills/plethora-bit-maker/` is a portable Claude/Codex skill for creating, fixing, validating, packaging, uploading, and publishing Plethora bits.
- `.agents/skills/plethora-bit-maker.skill` is the packaged installable copy of that skill.
- `.agents/skills/skill-creator/` is the upstream OpenAI skill for creating and updating portable skills.
- `.agents/skills/anthropic-skill-creator/` is Anthropic's upstream skill for creating, evaluating, and packaging skills.

Important contract rules:

- Package size limit: 2 MB.
- ZIP packages use `main.js` plus `plethora.json`.
- Declare every permission you use.
- Public bits do not have general internet access. The only external loads allowed at publish time are approved, exact-version Plethora Library Registry libraries from `https://libs.plethora.studio`.
- Declare library dependencies as approved, exact pins such as `three@0.164.1`; no `latest`, semver ranges, public CDN imports, arbitrary external script/module URLs, API calls, or remote media/data files.
- Libraries that load `.wasm`, `.data`, models, workers, or other secondary files must keep those secondary URLs on immutable Plethora-hosted registry URLs too.
- Packaged bit assets, asset declarations, camera input, microphone/audio input, and media capture APIs are not part of the public contract.
- Output sound is allowed when declared: use `backgroundMusic` for `ctx.music` beds and `audio` for action sounds, `AudioContext`, `new Audio()`, or `ctx.audio`.
- Use `ctx.createCanvas2D()` for 2D, `ctx.createCanvas()` for WebGL/custom renderers, and `ctx.createRoot()` for DOM UI.
- Use `ctx.listen()` for listeners and `ctx.raf()` for animation loops.
- Use `ctx.loadScript()` or `ctx.importModule()` only for declared registry dependencies. Do not use `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, or public CDNs for bit content.

Every public example in this starter should follow the current contract. Before uploading any copied bit, run `npm run build` and `npm run check`.
