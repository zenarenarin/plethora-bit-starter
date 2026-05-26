# Plethora Bit Contract And Shipping

Use this reference when the task needs more detail than the main workflow: package metadata, Plethora Library Registry dependencies, Wasm, Web Audio, or publishing.

## Single JavaScript Bit Shape

```js
window.plethoraBit = {
  meta: {
    title: 'My Bit',
    author: 'plethora',
    description: 'One line description.',
    tags: ['game'],
    permissions: [],
  },

  async init(ctx) {
    const canvas = ctx.createCanvas2D();
    const g = canvas.getContext('2d');
    let visualReady = false;

    ctx.raf((dt) => {
      g.clearRect(0, 0, ctx.width, ctx.height);

      if (!visualReady) {
        visualReady = true;
        ctx.markVisualReady?.();
      }
    });

    ctx.platform.ready();
  },
};
```

## ZIP Package Shape

ZIP packages are for separating source from `plethora.json` metadata, not for bundling public bit assets.

```text
my-bit/
  main.js
  plethora.json
```

`plethora.json` should describe the entry, metadata, permissions, and registry dependencies:

```json
{
  "schemaVersion": 1,
  "runtime": "plethora-bit@1",
  "entry": "main.js",
  "title": "My Bit",
  "description": "A tiny interactive scene.",
  "tags": ["game"],
  "permissions": [],
  "dependencies": []
}
```

Do not include packaged bit assets or asset declarations. Public bits should keep visuals/data inline, procedural, or supplied by approved Plethora Library Registry dependencies.

## Complete Plethora SDK Reference

Use this as the public `ctx` API surface. If an API is not listed here, assume it is unavailable for public bits unless the active contract says otherwise.

### Runtime State

| API | Use |
|---|---|
| `ctx.container` | Runtime-owned container element for the bit. Do not append to `document.body` or `document.documentElement`. |
| `ctx.width`, `ctx.height` | Current container size in CSS pixels. Use these for layout and drawing coordinates. |
| `ctx.dpr` | Runtime device pixel ratio for DPR-aware drawing. `ctx.createCanvas2D()` handles this for normal 2D work. |
| `ctx.nativeDpr` | Raw `window.devicePixelRatio` when the bit truly needs the native value. |
| `ctx.safeArea` | `{ top, bottom, left, right }` in pixels. Keep controls and important gameplay above `ctx.safeArea.bottom`. |
| `ctx.manifest` | Normalized package metadata, including permissions and resolved dependencies. |
| `ctx.runtime` | `{ version, schemaVersion }`, currently `plethora-bit@1` and schema `1`. |
| `ctx.capabilities` | Booleans for declared capabilities: `backgroundMusic`, `audio`, `haptics`, `motion`, `storage`, and `networkFetch`; `camera` and `microphone` are always false in public bits. |

### Surfaces

| API | Use |
|---|---|
| `ctx.createRoot(opts?)` | Creates an auto-cleaned full-size DOM root inside the bit container. `opts` may include `className`, `touchAction`, and `style`. Use this for UI and overlays. |
| `ctx.createCanvas2D(opts?)` | Creates an auto-sized, auto-cleaned 2D canvas. The returned canvas is DPR-sized and its 2D context is already scaled, so draw in CSS pixels. |
| `ctx.createCanvas(opts?)` | Creates an auto-sized, auto-cleaned canvas for WebGL, custom renderers, Three.js, Pixi, shaders, and other library renderers. |

Never create canvases manually, mount to global document nodes, or create script tags manually.

### Lifecycle And Timing

| API | Use |
|---|---|
| `ctx.markVisualReady(reason?)` | Optional signal after the first intentional frame, useful for async-heavy setup. |
| `ctx.listen(target, event, handler, opts?)` | Adds an event listener and auto-removes it on destroy. Use this instead of raw `addEventListener`. |
| `ctx.raf((dt, ts) => {})` | Runtime-managed animation loop. `dt` is milliseconds since last frame; loop pauses and cleans up with the runtime. |
| `ctx.timeout(cb, ms)` | Managed `setTimeout`, auto-cleared on destroy. |
| `ctx.interval(cb, ms)` | Managed `setInterval`, auto-cleared on destroy. |
| `ctx.onDestroy(cb)` | Register cleanup for resources the runtime cannot infer, such as custom audio contexts or third-party renderer disposal. |

The runtime owns `ctx.cleanup()`. Bits should not call it directly. Optional bit object hooks `pause(ctx)` and `resume(ctx)` may be used for heavy work or custom audio, but new bits usually only need `ctx` cleanup helpers.

### Platform Events

| API | Use |
|---|---|
| `ctx.platform.ready(payload?)` | Required at the end of `init` once the bit can render. |
| `ctx.platform.start(payload?)` | First real user interaction. Call from the first touch. |
| `ctx.platform.interact(payload?)` | Meaningful interaction, usually `{ type: 'tap' }`, `{ type: 'drag' }`, or similar. |
| `ctx.platform.setScore(score, payload?)` | Current score for games. |
| `ctx.platform.setProgress(value, payload?)` | Progress from `0` to `1`. |
| `ctx.platform.milestone(name, payload?)` | Named milestone or achievement. |
| `ctx.platform.complete(payload?)` | Natural ending or success. Include score/result/duration when useful. |
| `ctx.platform.fail(payload?)` | Failure or game-over. Include a short reason when useful. |
| `ctx.platform.error(payload?)` | Recoverable bit-level error event. |
| `ctx.platform.emit(name, payload?)` | Custom platform event for meaningful app analytics or state. |
| `ctx.platform.haptic('light' | 'medium' | 'heavy')` | Haptic feedback. Requires `haptics`. |

### Background Music And Audio Output

| API | Use |
|---|---|
| `ctx.music.presets` | Available procedural music presets: `ambient`, `pulse`, `arcade`, `drift`, `sparkle`. |
| `ctx.music.play(optsOrPreset)` / `ctx.music.start(optsOrPreset)` | Starts a runtime-managed procedural bed. Requires `backgroundMusic`; start from a user gesture. |
| `ctx.music.stop(opts?)`, `ctx.music.pause()`, `ctx.music.resume()`, `ctx.music.setVolume(value, opts?)` | Control the music bed. |
| music handle | `const h = ctx.music.play(...); h.stop()`, `h.pause()`, `h.resume()`, `h.setVolume(v)`, `h.playing`, `h.preset`. |
| `ctx.audio.play(url, opts?)`, `ctx.audio.loop(url, opts?)`, `ctx.audio.stopAll()` | Output-only audio helper. Requires `audio`. Public bits cannot load remote media or packaged audio assets; prefer raw Web Audio action sounds or tiny inline data URLs. |
| `AudioContext`, `new Audio()` | Allowed only for output sound with `audio`; resume/start from a real user gesture and clean up custom contexts with `ctx.onDestroy`. |

### Motion

| API | Use |
|---|---|
| `ctx.motion.start()` | Starts motion/orientation listening. Requires `motion`; call from a real user gesture on iOS and handle a `false` result. |
| `ctx.motion.tilt` | `{ x, y, z }` where `x` is beta, `y` is gamma, and `z` is alpha. |
| `ctx.motion.accel` | `{ x, y, z }` acceleration values. |
| `ctx.motion.active` | Whether the runtime is currently listening. |

Do not call `DeviceOrientationEvent.requestPermission()` directly.

### Storage

| API | Use |
|---|---|
| `ctx.storage.get(key)` | Reads a namespaced JSON value. Requires `storage`. |
| `ctx.storage.set(key, value)` | Writes a namespaced JSON value. Requires `storage`. |
| `ctx.storage.remove(key)` | Removes one namespaced value. Requires `storage`. |
| `ctx.storage.clear()` | Clears this bit's namespaced storage. Requires `storage`. |

### Plethora Library Registry

| API | Use |
|---|---|
| `ctx.loadScript(url)` | Loads a classic script from an approved immutable registry URL. Requires `networkFetch` and a matching exact dependency pin. |
| `ctx.importModule(url)` | Imports an ESM module from an approved immutable registry URL. Requires `networkFetch` and a matching exact dependency pin. |

`ctx.fetch` exists only as a registry-gated legacy helper and is not a public-data escape hatch. For public bits, do not use `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, remote API calls, remote media, or public CDNs.

### Explicitly Unavailable Public Surfaces

`ctx.camera`, `ctx.microphone`, `ctx.assets`, raw `getUserMedia`, packaged asset files, arbitrary external URLs, public CDN imports, workers, sockets, and document-global surface ownership are not available for public bits.

## Background Music And Action Audio

Use output sound when it makes the bit feel more alive, but keep it optional and low-pressure.

- `backgroundMusic` is for `ctx.music`, a runtime-managed procedural music bed.
- `audio` is for action sounds, raw `AudioContext`, `new Audio()`, or `ctx.audio`.
- Audio input, microphone APIs, media capture, and packaged audio assets are unavailable.
- Start sound from a real user gesture, keep volumes modest, and make visuals/haptics carry the interaction when sound is off.

```js
let music;
ctx.listen(canvas, 'touchstart', () => {
  ctx.platform.start();
  music ||= ctx.music.play({ preset: 'pulse', volume: 0.18, fadeInMs: 500 });
}, { once: true });
```

## Visual Readiness

Plethora separates JS init from first visual readiness. The host automatically detects common DOM, 2D canvas, and WebGL draw activity, but bits with async-heavy setup should call `ctx.markVisualReady?.()` immediately after their first intentional frame is drawn. Do not use arbitrary `setTimeout` calls to reveal a bit.

## Touch And Render Cadence

Liquid touch bits should treat pointer input as real-time data. Update the target pointer coordinates immediately inside the input handler. If the visible object should ease toward the target, make the easing `dt`-based, not frame-count based:

```js
const dtSec = Math.min(dt / 1000, 0.05);
const followAlpha = 1 - Math.exp(-42 * dtSec);
x += (targetX - x) * followAlpha;
```

Avoid constants such as `x += (targetX - x) * 0.06` for finger-follow interactions. That expression changes feel when frame cadence changes and reads as host input latency on mobile.

For WebGL bits, cache programs, buffers, attributes, and uniform locations before the render loop. Calls like `gl.getUniformLocation()` inside `ctx.raf()` are repeated driver lookups and can make WebView playback feel muddy on mobile.

## Plethora Library Registry

Public bits run in a fixed sandbox with no general internet access. External code may load only as approved, exact-version Plethora Library Registry dependencies resolved to immutable Plethora-hosted URLs.

Declare dependencies in `plethora.json`. `externalDependencies` is accepted as an alias when needed:

```json
{
  "dependencies": ["three@0.164.1"]
}
```

Upload/publish resolves each pin into immutable snapshot metadata:

```json
{
  "name": "three",
  "version": "0.164.1",
  "url": "https://libs.plethora.studio/three/0.164.1/three.module.js",
  "sha256": "sha256:...",
  "size": 123456,
  "mime": "text/javascript",
  "kind": "module"
}
```

Do not use `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, `latest`, semver ranges, public CDN imports, arbitrary external script/module URLs, remote API calls, or remote media/data URLs. If a needed library or secondary file is not in the registry, ask for it to be added to the registry.

## Startup Failure Trace

Use this order when the bit says it could not start:

1. Read the exact WebView or console error text.
2. Search the bit source for the named function, property, URL, permission, or library.
3. Identify the contract surface involved: permissions, CSP, script loading, lifecycle, WebView compatibility, or unavailable APIs.
4. Patch the source or `plethora.json` at that surface.
5. Validate locally.
6. If validation passes but the app still fails, check for stale uploaded packages or unpublished revisions.

## Unavailable Public APIs

Public bits cannot use:

- packaged bit assets or asset declarations
- camera input or media capture
- microphone/audio input or media capture
- general network APIs, public CDN scripts, `latest` versions, semver ranges, or arbitrary external URLs

## Motion

Declare `motion` before using `ctx.motion` or orientation data. iOS requires device orientation permission to be requested from a real user gesture, so start motion from a tap or touch and handle denial gracefully:

```js
ctx.listen(canvas, 'touchstart', () => {
  ctx.motion.start().catch(() => {});
}, { once: true, passive: false });
```

Do not call `DeviceOrientationEvent.requestPermission()` directly and do not depend on raw `deviceorientation` listeners when the runtime helper covers the use case.

## Registry Libraries With Secondary Files

Use an approved registry base and force secondary files through the same immutable version:

```js
const LIB_BASE = 'https://libs.plethora.studio/some-lib/1.2.3';
await ctx.loadScript(LIB_BASE + '/some-lib.js');
const lib = new window.SomeLib({
  locateFile: (file) => LIB_BASE + '/' + file,
});
```

This is for registry-hosted `.wasm`, `.data`, worker, graph, or model files. It is not permission to download arbitrary external files or call remote APIs.

## Overlay Text Above Renderer Libraries

Libraries such as VFX-JS, Three.js, and shader pipelines may insert or stack
their own output canvas above the DOM node used as a source texture. If labels,
instructions, or touch affordances disappear even though they exist in the DOM,
render them in a separate transparent root created after the renderer is ready:

```js
const overlay = ctx.createRoot({
  style: 'background:transparent;pointer-events:none;z-index:2147483647;',
});

const label = document.createElement('div');
label.textContent = 'tap to evolve';
label.style.cssText = 'position:absolute;left:0;right:0;bottom:80px;text-align:center;color:white;';
overlay.appendChild(label);
```

Keep this overlay non-interactive unless it truly owns controls; use
`pointer-events:none` for text-only instructions so touches still reach the bit.

## Web Audio Pattern

Use this for short action sounds, not for microphone input. Declare `audio`.

```js
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.connect(gain);
gain.connect(audioCtx.destination);

gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
osc.start();
osc.stop(audioCtx.currentTime + 0.1);
```

The `GainNode` is `gain`; the automatable `AudioParam` is `gain.gain`.

## Publishing Notes

Useful CLI commands:

```sh
node plethora.js login
node plethora.js list
node plethora.js check path/to/bit.js
node plethora.js upload path/to/bit.js --title "Bit Title" --tags game
node plethora.js publish <bit-id>
```

At login, enter a password when the account uses one, or leave the password blank to receive an email code if that flow is supported. If the provider sends a magic link and the CLI asks for a code, paste the full link.

For an already-live title, uploading often creates a draft revision on the existing published bit; publishing promotes that revision.

Never expose auth tokens, refresh tokens, cookies, or magic links in the final answer.
