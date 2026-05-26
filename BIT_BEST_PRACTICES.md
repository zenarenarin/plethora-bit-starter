# Plethora Bit - Best Practices

Living document. Update this whenever a non-obvious pattern is discovered.

## Contract First

- The public BitRuntime is a fixed sandbox.
- Every built bit package must stay under 2 MB.
- A published version is immutable: `source + plethora.json metadata + resolved registry dependencies + runtime` produces a package hash.
- Public bits may use only self-contained code plus approved, exact-version Plethora Library Registry dependencies.
- Public bits do not have general internet access. The registry is the only external load path.
- Packaged bit assets are not available. Keep data and visuals inline, procedural, or supplied by approved registry libraries.
- Camera input, microphone/audio input, and media capture APIs are not available.
- Output sound is available only when declared: `backgroundMusic` for `ctx.music`, `audio` for action sounds and raw Web Audio.
- Run `npm run build` for single-file bits and `npm run check` before upload.
- Bits do not own global document surfaces. Mount DOM with `ctx.createRoot()` and canvases with `ctx.createCanvas2D()` or `ctx.createCanvas()`.

## Permissions

Permissions are not decoration. If a bit does not declare a permission, that API is blocked at runtime.

| Permission | Required for |
|---|---|
| `backgroundMusic` | `ctx.music` runtime-managed background music beds |
| `audio` | `AudioContext`, `new Audio()`, `ctx.audio` |
| `haptics` | `ctx.platform.haptic()`, `navigator.vibrate()` |
| `motion` | `ctx.motion`, device motion/orientation events |
| `networkFetch` | approved registry script/module loading through `ctx.loadScript` or `ctx.importModule` |
| `storage` | `ctx.storage`, `localStorage`, `sessionStorage` |

Declare only what the bit actually uses:

```js
window.plethoraBit = {
  meta: {
    title: 'Tap Bloom',
    author: 'you',
    description: 'Tap to grow a tiny garden.',
    tags: ['creative'],
    permissions: ['haptics'],
  },
  async init(ctx) {
    ctx.platform.ready();
  },
};
```

## Network And Library Dependencies

- General network access is unavailable.
- Public/published bits may load external code only from the Plethora Library Registry, currently `https://libs.plethora.studio`.
- Registry library loading requires `permissions: ['networkFetch']`.
- Declare dependencies in `plethora.json` as exact approved pins, for example `dependencies: ["three@0.164.1"]`.
- Upload/publish resolves dependency pins into immutable snapshot metadata: `name`, `version`, `url`, `sha256`, `size`, `mime`, and `kind`.
- Do not use `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, `latest`, semver ranges, public CDN imports, arbitrary external script/module URLs, or remote media/data files.
- Do not call random APIs from bits. Keep required data inline/procedural, or use an approved registry dependency.
- Use `ctx.loadScript(url)` or `ctx.importModule(url)` only with the resolved Plethora-hosted registry URL.

## Registry Libraries With Secondary Downloads

Some libraries load more files after the first script tag, such as `.wasm`,
`.data`, worker, or packed support files.

- Declare `networkFetch` for the loader script and every registry-hosted secondary file.
- Keep every secondary URL under the same immutable Plethora-hosted registry version.
- Prefer `ctx.loadScript()` for the first script, and pass the library a
  `locateFile` option when it supports one so follow-up files stay on the same
  approved registry base.
- Do not use libraries that require camera, microphone, or arbitrary external downloads in public bits.

```js
const THREE_URL = 'https://libs.plethora.studio/three/0.164.1/three.module.js';
const THREE = await ctx.importModule(THREE_URL);
```

## Lifecycle

- Assign `window.plethoraBit` at the top level, not inside `init()` or another function.
- No custom `destroy()` is needed for new bits. Ctx helpers auto-clean when the bit scrolls away.
- Use `ctx.onDestroy(cb)` only for resources the ctx cannot infer, such as closing a custom `AudioContext`.
- Call `ctx.platform.ready()` at the end of `init`.
- Call `ctx.platform.start()` on the first real user interaction.

## Surface Ownership

- Use `ctx.createRoot()` for HTML UI. It is appended inside the bit container and removed automatically.
- If a WebGL, Three.js, shader, or VFX library creates its own output canvas, visible text and controls may be covered by that layer. Put instructional copy in a separate `ctx.createRoot({ style: 'background:transparent;pointer-events:none;z-index:2147483647;' })` overlay after the renderer is created.
- Use `ctx.createCanvas2D()` for normal 2D canvas work.
- Use `ctx.createCanvas({ touchAction: 'none' })` for WebGL, shader work, Three.js, or custom renderers.
- Do not call `document.createElement('canvas')`.
- Do not append to `document.body` or `document.documentElement`.
- Do not create script tags manually. Use `ctx.loadScript()` or `ctx.importModule()` for declared Plethora Library Registry dependencies.
- Do not call raw `requestAnimationFrame`; use `ctx.raf()`.
- Do not add global listeners directly; use `ctx.listen(window, ...)` or `ctx.listen(document, ...)` when a global listener is truly needed.

## Canvas

- Prefer `ctx.createCanvas2D()` for 2D. It is DPR-correct, auto-sized, auto-appended, and auto-removed.
- The returned 2D context is already scaled for DPR. Draw in CSS pixels: `ctx.width` by `ctx.height`.
- Name the canvas rendering context `g`, not `ctx`.
- For WebGL or custom canvases, use `ctx.createCanvas()`.

## Touch

- Use `ctx.listen()`, not raw `addEventListener`, so listeners clean up automatically.
- Use `changedTouches[0]`, not `touches[0]`, for newly landed fingers.
- Use `{ passive: false }` and `e.preventDefault()` when a touch should not scroll the WebView.
- Keep controls above `ctx.safeArea.bottom`. The bottom strip belongs to the feed gesture.
- If the bit uses haptics, declare `permissions: ['haptics']`.
- For finger-follow visuals, update the target position immediately on input. Avoid frame-count easing like `x += (target - x) * 0.06`; it turns into visible lag when mobile frame cadence changes. If smoothing is intentional, compute it from `dt`, for example `alpha = 1 - Math.exp(-followRate * dtSec)`, and use a high follow rate while the finger is down.

## Animation

- Use `ctx.raf(cb)`, not raw `requestAnimationFrame`.
- `cb` receives `dt` in milliseconds. Convert with `dt / 1000`.
- Clamp simulation deltas for games: `const dtSec = Math.min(dt / 1000, 0.05)`.
- The runtime cancels loops on destroy and pauses them when the bit is backgrounded.
- Cache WebGL programs, buffers, uniform locations, and attribute locations before the animation loop. Do not call `gl.getUniformLocation()` or rebuild shaders/buffers inside `ctx.raf()`.

## Background Music And Audio

- Declare `permissions: ['backgroundMusic']` before using `ctx.music`.
- Use `ctx.music` for subtle, low-volume background beds. Start it from the first user gesture and keep it optional.
- Declare `permissions: ['audio']` before using action sounds, `AudioContext`, `new Audio()`, or `ctx.audio`.
- Resume custom `AudioContext` on the first user gesture.
- Audio input is not available.
- Design for silent mode. Audio should never be the only feedback channel.
- Do a sound pass for games, toys, and expressive sketches: background music for mood, short action sounds for taps, wins, misses, and transitions.

```js
let music;
ctx.listen(canvas, 'touchstart', () => {
  music ||= ctx.music.play({ preset: 'ambient', volume: 0.16, fadeInMs: 600 });
}, { once: true });
```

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

## Platform Events

```js
ctx.platform.ready();                              // required at end of init
ctx.platform.start();                              // first real interaction
ctx.platform.interact({ type: 'tap' });            // each interaction
ctx.platform.setScore(42);                         // games
ctx.platform.setProgress(0.5);                     // progress 0..1
ctx.platform.complete({ score, durationMs });      // natural ending
ctx.platform.fail({ reason: 'hit' });              // game-over
ctx.platform.haptic('light');                      // requires haptics permission
```

## Upload Workflow

Single JS file:

```bash
npm install
npm run build
npm run check
plethora upload dist/bit.js --title "My Bit" --tags creative
```

ZIP package:

```bash
cd zip-build
Compress-Archive -Path main.js,plethora.json -DestinationPath ../my-bit.zip -Force
cd ..
plethora upload my-bit.zip --title "My Bit"
```

## Pre-Upload Checklist

- [ ] `window.plethoraBit` assigned at top level
- [ ] `meta.title`, `meta.author`, `meta.description`, `meta.tags`, `meta.permissions` filled in
- [ ] Permissions match actual API usage
- [ ] Sound pass considered: background music and action audio added when useful, or intentionally omitted
- [ ] No packaged bit assets or asset declarations
- [ ] No camera input, microphone/audio input, or media capture APIs
- [ ] UI is mounted only through ctx surface helpers
- [ ] External libraries are declared as approved, exact-version Plethora Library Registry dependencies
- [ ] Package is under 2 MB
- [ ] `ctx.platform.ready()` called at end of `init`
- [ ] `ctx.platform.start()` called on first user touch
- [ ] Using `ctx.listen()` and `ctx.raf()`
- [ ] Bit makes sense without sound
