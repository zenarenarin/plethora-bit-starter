# Plethora Bit - AI Coding Guide

You are helping build a Plethora bit: a self-contained interactive experience that runs inside the Plethora mobile app feed.

## The Contract

A bit is either:

- a single JavaScript file that assigns `window.plethoraBit`, or
- a ZIP package with `main.js` and `plethora.json`.

The contract is in `bitContractV1.json`. The important production rules:

- Max package size is 2 MB.
- Permissions are hard-enforced before bit source runs.
- Public bits do not have general internet access. `networkFetch` is only for approved Plethora Library Registry library loading from immutable `https://libs.plethora.studio/...` URLs.
- Packaged bit assets are unavailable. Keep data and visuals inline, procedural, or supplied by approved registry libraries.
- Camera input, microphone/audio input, and media capture APIs are unavailable.
- Output sound is allowed when declared: `backgroundMusic` for `ctx.music`, `audio` for action sounds and raw Web Audio.
- Surfaces are runtime-owned: use `ctx.createRoot()`, `ctx.createCanvas2D()`, or `ctx.createCanvas()`.
- Published packages are immutable by source + `plethora.json` metadata + resolved registry dependencies + runtime hash.

Run:

```bash
npm run build
npm run check
```

For ZIP package directories:

```bash
node scripts/check-package.js ./zip-build
```

## Bit Skeleton

```js
window.plethoraBit = {
  meta: {
    title: 'Your Bit Title',
    author: 'YourUsername',
    description: 'One line pitch.',
    tags: ['creative'],
    permissions: [],
  },

  async init(ctx) {
    const canvas = ctx.createCanvas2D();
    const g = canvas.getContext('2d');

    ctx.raf((dt) => {
      g.clearRect(0, 0, ctx.width, ctx.height);
    });

    ctx.platform.ready();
  },
};
```

## Permissions

Declare exactly what the bit uses.

```js
permissions: ['backgroundMusic', 'audio', 'haptics', 'networkFetch']
```

Required mappings:

- `backgroundMusic`: `ctx.music` runtime-managed background music beds
- `audio`: `AudioContext`, `new Audio()`, `ctx.audio`
- `haptics`: `ctx.platform.haptic()`
- `motion`: `ctx.motion`, device motion/orientation events
- `networkFetch`: registry script/module loading through `ctx.loadScript` or `ctx.importModule`
- `storage`: `ctx.storage`, `localStorage`, `sessionStorage`

If a bit uses `ctx.platform.haptic('light')`, the meta must include `haptics`. If it loads an approved registry library, the meta must include `networkFetch` and the matching dependency pin.

## The `ctx` Object

```js
ctx.width
ctx.height
ctx.dpr
ctx.safeArea
ctx.container

const root = ctx.createRoot(); // DOM UI root, auto-removed
const canvas = ctx.createCanvas2D();
const g = canvas.getContext('2d');

ctx.listen(canvas, 'touchstart', handler, { passive: false });
ctx.raf((dt) => {});
ctx.timeout(cb, ms);
ctx.interval(cb, ms);
ctx.onDestroy(cb);
```

## Surface Ownership

Do not create canvases manually or mount UI into global document nodes.

Use:

```js
const root = ctx.createRoot();
const canvas2d = ctx.createCanvas2D();
const webglCanvas = ctx.createCanvas({ touchAction: 'none' });
```

Avoid:

```js
document.createElement('canvas');
document.body.appendChild(node);
document.documentElement.appendChild(node);
requestAnimationFrame(loop);
window.addEventListener('resize', onResize);
document.addEventListener('touchstart', onTouch);
```

Use `ctx.raf()` for animation and `ctx.listen()` for listeners. Use `ctx.loadScript()` or `ctx.importModule()` only for declared Plethora Library Registry dependencies.

Platform events:

```js
ctx.platform.ready();
ctx.platform.start();
ctx.platform.interact({ type: 'tap' });
ctx.platform.setScore(score);
ctx.platform.setProgress(0.5);
ctx.platform.complete({ score, durationMs });
ctx.platform.fail({ reason: 'hit' });
ctx.platform.haptic('light'); // requires haptics
```

## Unavailable Public APIs

Do not build public bits around these APIs:

- packaged bit assets or asset declarations
- camera input or media capture
- microphone/audio input or media capture
- public CDN scripts, `latest` versions, semver ranges, arbitrary external URLs, API calls, sockets, workers, or remote media/data files

## Background Music And Audio

Declare `permissions: ['backgroundMusic']` for `ctx.music`. Use it for subtle, low-volume music beds that can start after the first touch and stop cleanly with the bit lifecycle.

```js
let music;
ctx.listen(canvas, 'touchstart', () => {
  music ||= ctx.music.play({ preset: 'pulse', volume: 0.18, fadeInMs: 500 });
}, { once: true });
```

Declare `permissions: ['audio']` for action sounds, `AudioContext`, `new Audio()`, or `ctx.audio`.

```js
let audioCtx;
ctx.listen(canvas, 'touchstart', () => {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    ctx.onDestroy(() => audioCtx.close());
  }
  audioCtx.resume();
}, { once: true });
```

Do not leave playful bits silent by accident. Add a tasteful `ctx.music` bed and short action sounds when they improve the feel, while keeping visuals and haptics useful when sound is off.

## Network And Libraries

Declare `permissions: ['networkFetch']` only for approved registry library loading.

Public bits run in a fixed sandbox. External libraries must be declared as approved, exact-version pins in `plethora.json`. Use `externalDependencies` only as the accepted alias for `dependencies` when needed:

```js
dependencies: ['three@0.164.1']
```

Upload and publish resolve those pins into immutable metadata: `name`, `version`, `url`, `sha256`, `size`, `mime`, and `kind`.

Use only the resolved Plethora-hosted registry URL:

```js
const THREE = await ctx.importModule('https://libs.plethora.studio/three/0.164.1/three.module.js');
```

Do not use `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, `latest`, semver ranges, public CDN imports, arbitrary external script/module URLs, or random APIs. Keep required data inline/procedural, or use an approved registry dependency.

For registry libraries that load secondary files, keep those secondary files on
the same immutable registry version. Wasm bundles, workers, and packed support
files must also be registry-hosted and version-pinned. Use `locateFile` when a
library supports it.

## Storage

Declare `permissions: ['storage']`.

```js
ctx.storage.set('highScore', 42);
const highScore = ctx.storage.get('highScore');
ctx.storage.remove('highScore');
ctx.storage.clear();
```

## Motion

Declare `permissions: ['motion']`.

```js
ctx.listen(canvas, 'touchstart', () => {
  ctx.motion.start().catch(() => {});
}, { once: true, passive: false });

ctx.raf(() => {
  const x = ctx.motion.tilt.x;
});
```

Do not call `DeviceOrientationEvent.requestPermission()` directly. On iOS, motion permission must be requested from a real user gesture; use `ctx.motion.start()` and handle denial gracefully.

## ZIP Packages

Package layout:

```text
my-bit/
  main.js
  plethora.json
```

`plethora.json`:

```json
{
  "schemaVersion": 1,
  "runtime": "plethora-bit@1",
  "entry": "main.js",
  "title": "My Bit",
  "description": "A tiny interactive scene.",
  "tags": ["creative"],
  "permissions": [],
  "dependencies": []
}
```

## Touch Rules

- Use `ctx.listen()`, not raw `addEventListener`.
- Use `changedTouches[0]`, not `touches[0]`.
- Use `{ passive: false }` and `e.preventDefault()` when handling gestures.
- Keep important controls above `ctx.safeArea.bottom`.

```js
ctx.listen(canvas, 'touchstart', (e) => {
  e.preventDefault();
  ctx.platform.start();
  const t = e.changedTouches[0];
}, { passive: false });
```

## Quick Checklist

- [ ] `window.plethoraBit` is assigned at the top level
- [ ] Permissions match actual API usage
- [ ] Sound pass considered: `ctx.music` background and action audio added when useful, or intentionally omitted
- [ ] No packaged bit assets or asset declarations
- [ ] No camera input, microphone/audio input, or media capture APIs
- [ ] UI is mounted only through `ctx.createRoot()`, `ctx.createCanvas2D()`, or `ctx.createCanvas()`
- [ ] External libraries are declared as exact Plethora Library Registry dependencies
- [ ] Package is under 2 MB
- [ ] `ctx.platform.ready()` runs at the end of `init`
- [ ] First interaction calls `ctx.platform.start()`
- [ ] Touch/RAF/listeners use ctx helpers
