---
name: plethora-bit-maker
description: Create, fix, validate, package, upload, publish, or republish public Plethora bits under the current store-safe BitRuntime contract. Use this skill whenever the user is working on a Plethora bit, reports a bit startup/runtime error, needs permissions or Plethora Library Registry/Wasm/library wiring corrected, needs unavailable camera/audio-input/package-asset/CDN/network patterns removed, wants a new game or creative bit built, has a ZIP or single-file bit package to inspect, or asks to ship a bit through the Plethora CLI.
---

# Plethora Bit Maker

Use this skill to make Plethora bits that actually start, satisfy the runtime contract, and can be shipped by the user. A Plethora bit is usually either:

- a single JavaScript file that assigns `window.plethoraBit`
- a ZIP-style package with `main.js` and `plethora.json`

Read `references/contract-and-shipping.md` when the task involves the Plethora SDK, packaging, permissions, Plethora Library Registry loading, Wasm/secondary registry files, uploaded/live bits, or publishing. It contains the complete public `ctx` API reference; do not invent browser APIs when a runtime helper exists.

When creating a new bit, prefer starting from the bundled source templates instead of inventing the contract shape from memory:

- `assets/templates/single-file-bit.js` for a standalone JavaScript bit
- `assets/templates/package-main.js` and `assets/templates/package-plethora.json` for a ZIP/package bit

## Working Loop

1. Identify the bit target from the user's title, filename, folder, uploaded package, or error text.
2. Inspect the exact source or `plethora.json` before editing.
3. Classify the job: create, modify, debug, package, validate, upload, publish, or republish.
4. For bugs, trace the runtime error to the source line or missing contract capability before changing code.
5. Compare the failing pattern with the Plethora contract, not with generic browser assumptions.
6. Make the smallest useful source or `plethora.json` change.
7. Validate with the available Plethora checker, build command, or CLI.
8. Publish only when the user explicitly asks.

The important habit is source-first debugging. Plethora runtime errors are often caused by a mismatch between what the bit does and what the sandbox contract allows: missing permissions, raw browser APIs where `ctx` wrappers are expected, stale live packages, undeclared registry dependencies, secondary downloads, or WebView-incompatible library behavior.

## Creation Workflow

When creating a new bit:

1. Choose single-file JavaScript unless a separate manifest/package is required.
2. Start from the matching template in `assets/templates/`.
3. Define `window.plethoraBit` at top level for single-file bits.
4. Include useful metadata: `title`, `description`, `tags`, and `permissions`.
5. Build the interactive surface with `ctx.createCanvas2D()`, `ctx.createCanvas()`, or `ctx.createRoot()`.
6. Drive animation with `ctx.raf()`.
7. Call `ctx.platform.ready()` after the first usable render path is set up.
8. For games, toys, and expressive sketches, add a subtle low-volume `ctx.music` bed and short action sounds when they improve the feel.
9. Keep dependencies light; declare external libraries as approved, exact-version registry pins such as `three@0.164.1`.
10. Keep all data and visuals inline, procedural, or generated through approved registry libraries.
11. Validate before presenting the result.

## SDK Rule

Use only the public Plethora SDK surfaces documented in `references/contract-and-shipping.md`: `ctx.createCanvas2D`, `ctx.createCanvas`, `ctx.createRoot`, `ctx.listen`, `ctx.raf`, `ctx.timeout`, `ctx.interval`, `ctx.onDestroy`, `ctx.platform`, `ctx.music`, `ctx.audio`, `ctx.motion`, `ctx.storage`, `ctx.loadScript`, and `ctx.importModule`. If a bit needs something outside that SDK, first check whether the current public contract allows it. Public bits do not use camera, microphone, packaged assets, media capture, arbitrary network, raw script tags, raw global listeners, or raw animation loops.

## Debugging Workflow

When fixing an existing bit:

1. Capture the exact error message, including the function/property/URL named by the runtime.
2. Search the bit source for that function, property, URL, permission, or library.
3. Check whether the bit uses APIs that require permissions.
4. Check whether external libraries load follow-up `.wasm`, `.data`, graph, model, worker, or script files.
5. Patch the source or `plethora.json` at the actual mismatch.
6. Re-run the checker and, when possible, the bit itself.

Do not treat a browser console error as a generic web bug until the Plethora contract has been checked. The same code can work in a normal browser and fail inside the bit sandbox.

## Contract Checklist

Before calling a bit ready, verify:

- `window.plethoraBit` is assigned at top level for single-file bits.
- `meta.title`, `meta.description`, `meta.tags`, and `meta.permissions` are present.
- Permissions match actual API usage.
- Sound has been considered: use `ctx.music` for background beds and action audio for meaningful taps, wins, misses, or transitions when useful.
- Canvas and DOM surfaces use `ctx.createCanvas2D()`, `ctx.createCanvas()`, or `ctx.createRoot()`.
- Instructional UI that must stay visible over WebGL, Three.js, shader, or VFX library output uses a separate transparent `ctx.createRoot()` overlay with a high z-index after the renderer is created.
- Animation uses `ctx.raf()`, not raw `requestAnimationFrame`.
- Long-lived event listeners use the runtime listener helpers when available.
- External scripts/modules use Plethora's `ctx.loadScript()` or `ctx.importModule()` path.
- Public/published bits use only immutable `https://libs.plethora.studio/...` library URLs.
- Every external library URL has a matching approved exact-version dependency in `dependencies` or `externalDependencies`.
- Libraries with secondary downloads keep every follow-up URL under the same immutable registry version.
- Public bits do not ship packaged bit assets or asset declarations.
- Public bits do not use camera input, microphone/audio input, or media capture APIs.
- Public bits do not use general network APIs: no `fetch`, `ctx.fetch`, `XMLHttpRequest`, sockets, workers, public CDNs, remote API calls, or remote media/data files.
- Package size stays inside the active contract limit.
- Finger-follow visuals update the input target immediately and use either direct tracking or `dt`-based smoothing. Do not use frame-count easing constants such as `x += (target - x) * 0.06` for liquid touch interactions.
- WebGL locations, programs, buffers, and shaders are created outside the render loop. Do not call `gl.getUniformLocation()` inside `ctx.raf()`.

## Recommended Best Practices Reminder

1. The bottom of the screen is unsafe for heavy UI or core gameplay because feed chrome and swipe gestures live near `ctx.safeArea.bottom`; keep important controls and targets above it.
2. Add an instructions button when the bit needs explanation, and put the actual instructions behind that button instead of cluttering the play surface.
3. Add tap-to-replay behavior or a replay button when the bit can end, fail, complete, or reset.
4. Ensure buttons, labels, controls, score UI, replay UI, and instructions never overlap each other on small or large screens.
5. Add background music with `ctx.music` and short action sounds when they improve the feel; declare `backgroundMusic` and `audio` exactly as used.
6. Make it sexy: strong art direction, responsive motion, satisfying transitions, tactile feedback, polished typography, and no default-looking throwaway UI.
7. Update permissions accurately every time source behavior changes.

## Permission Map

Declare permissions based on behavior, not vibes:

- `backgroundMusic`: `ctx.music` runtime-managed background music beds
- `audio`: `AudioContext`, `new Audio()`, runtime audio helpers and action sounds
- `haptics`: vibration or platform haptic feedback
- `motion`: device motion or orientation APIs
- `networkFetch`: approved registry library loading through `ctx.loadScript()` or `ctx.importModule()`, plus registry-hosted secondary files allowed by that library
- `storage`: runtime storage helpers, `localStorage`, `sessionStorage`

Camera input, microphone/audio input, packaged bit assets, media capture APIs, and general network access are not available in the public BitRuntime.

If a permission is not recognized by the active contract, prefer the contract's exact current spelling over this list.

## Common Fix Patterns

- Web Audio automation belongs on `AudioParam`s: use `gain.gain.setValueAtTime(...)`, not `gain.setValueAtTime(...)`.
- Background music belongs on `ctx.music`: start with `ctx.music.play({ preset: 'ambient', volume: 0.16 })` or another fitting preset after a user gesture, and declare `backgroundMusic`.
- Start or resume `AudioContext` from a real user gesture when the WebView requires it.
- Start motion from a real user gesture with `ctx.motion.start().catch(() => {})`; do not call `DeviceOrientationEvent.requestPermission()` directly.
- Close custom audio contexts, timers, workers, and listeners during teardown.
- Wasm libraries may need a contract-supported CSP and approved secondary `.wasm` registry URL.
- VFX/canvas libraries can cover DOM labels with their own output canvas; move labels into a separate transparent `ctx.createRoot({ style: 'pointer-events:none;z-index:2147483647;' })` overlay instead of appending them to the renderer/source root.
- If a touch-driven bit feels like it is dragging behind the finger, inspect the bit source for frame-count smoothing and per-frame WebGL lookups before blaming the host app. Mobile WebView frame cadence makes both problems much more visible.
- If a source fix validates but the app still fails, check whether the live bit package is stale and needs upload or publish.

## Validation

Use the user's available checker or CLI. Common commands include:

```sh
node scripts/check-package.js path/to/bit.js
npm run build
npm run check
node plethora.js check path/to/bit.js
```

For package directories, use manifest-writing validation when available:

```sh
node scripts/check-package.js ./my-bit --write-plethora-json
```

If no automated checker is available, manually validate against the checklist and clearly say automated validation was not available.

## Upload And Publish

Validate first, then upload:

```sh
node plethora.js check path/to/bit.js
node plethora.js upload path/to/bit.js --title "Bit Title" --tags game
```

Publish only after the user asks:

```sh
node plethora.js publish <bit-id>
```

If the CLI reports an expired or invalid JWT, refresh the login or ask the user to log in again. Do not reveal access tokens, refresh tokens, cookies, or magic links in the final response.

## Completion Report

End with:

- what source or package files changed
- what validation ran and whether it passed
- any remaining manual check the user should perform
- the bit id or live status only if publishing happened
