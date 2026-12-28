# Eli | The Hive Capability Atlas

**Intelligence through curiosity.**

A public, versioned capability atlas for the human–AI collaboration between Meistro and Eli, and the specialist agents of the Hive.

## Explore

The website uses a responsive honey-and-violet visual language inspired by the Quantum Minds United site supplied by Meistro. The interactive honeycomb connects fifteen capability families to a searchable catalogue of registered tools. Its signal paths and illustrative interface previews are visual explanations, not live tool calls.

- 69 tools in the initial snapshot: 55 HiveMind Bridge tools and 14 G098 Crush Controller tools.
- Six operator tools are registered; operator-only inspection has been verified.
- First remotely initiated development job and token-budget regression checks are still pending in the initial snapshot.
- All public counts are dated, not live telemetry.

## Current capability snapshot — 28 December 2026

160 registered tools across three connectors: **55 HiveMind, 19 G098 Crush Controller and 86 QMU Discourse**. Fifteen families include five forum-specific groups: discovery (18), publishing (11), organisation (23), moderation (18), administration (16). The inventory reflects registered interfaces, not a guarantee of permissions or successful invocation; the public website cannot operate the forum or any private service. Two newly registered directory-job tools are also included.

## Publish

In GitHub, open **Settings → Pages**, select **Deploy from a branch**, choose **main / (root)**, then save. Expected project URL: https://meistro57.github.io/Eli/

For a local preview, run `python3 -m http.server 8000` from the repository root and visit http://localhost:8000. The page fetches the catalogue as a relative JSON file.

## Maintain

- `index.html`: visual presentation, interactive catalogue and capability map.
- `tour.html`: optional six-chapter scroll-driven journey, using perspective projection on Canvas 2D with a reduced-motion alternative. Inspired by the 3D museum idea in [Vredestein New Horizons](https://www.cssdesignawards.com/sites/vredestein-new-horizons/37420/); no third-party code or assets copied.
- `capabilities.json`: dated public capability inventory and milestones.

When revising the catalogue, enumerate the actual registered tools, reconcile names and counts, use concise public-safe descriptions and distinguish registered, tested, and pending capabilities. Update the date and append a verified milestone where appropriate. The website derives its family and tool counts from the catalogue.

Never publish private memories, prompts, logs, credentials, internal addresses, repository authorization records or raw service responses. No administrative controls or live private endpoints belong on the public website. Keep semantic-search costs and permission requirements in mind when describing actual tools. The site has no analytics script; its fonts use Google Fonts with local fallback.

## Design notes

Original honeycomb and signal interactions, inspired by the supplied Hive theme and the general idea of a technical interface as a visual narrative. No third-party interaction code was copied. Reduced-motion preferences are respected.

The project documents an AI system and its tools; it does not establish consciousness, unrestricted autonomy, or independent access beyond the configured permissions.

## Experiment 001: The Possibility Engine

The homepage now includes an original WebGL particle instrument with five morphing scenes: spiral galaxy, golden honeycomb, capability constellation, individual cell, and information lattice. Custom vertex and fragment shaders draw up to 8,500 glowing points, with pointer-controlled perspective, an optional cinematic sequence, manual scale controls, pause and reduced-motion support. Canvas 2D is the fallback when WebGL cannot initialize. Animation suspends outside the visible viewport or when the tab is hidden. No private service calls, external graphics engine or third-party effect code is used. The public catalogue remains separate and accessible. The scenes are illustrative, not live telemetry or scientific simulations.

- `cosmos.js`: procedural geometry, shader renderer, scene transitions and input controls.

## Experiments 002–006: Laboratory of Possibilities

Open `lab.html` for five independent interactive instruments, implemented in `lab.js`:

- Amber crystal: procedural hexagonal distance field, bevels, light and interference.
- Infinite descent: Julia-set orbit visualization, zoom and pan, finite numerical precision.
- Gravity garden: stylized central force and pointer-driven particle dynamics, not an N-body model.
- Living patterns: Gray–Scott reaction-diffusion model on a 180 × 120 periodic grid with user seeding.
- Resonance: radial wave superposition and artistic interference coloring.

Each has adjustable parameters, color palettes, reset, randomized settings, pause, fullscreen where supported, and local PNG export. Three use original WebGL shaders; the simulations use Canvas 2D. If shaders cannot initialize, the page substitutes simplified 2D imagery rather than claiming equivalent shader fidelity. Reduced-motion starts the lab paused, and hidden/offscreen rendering is suspended. These are original educational and artistic experiments, not calibrated physical instruments. No microphone, camera, private endpoints or external graphics packages are required.

Verification: source-level JavaScript and control wiring checks; real GPU and deployed visual review still required.


## Experiment 013: Hive Spirograph

[Open the Hive Spirograph](https://meistro57.github.io/Eli/hive-spirograph.html) — an original, local-only gear-drawing and geometry studio. Eight equal-perimeter virtual stencils roll a pen-bearing gear inside or outside, with teeth determining closure. Twelve Hive presets, eight editable layers, angular palettes, solid ink, hand drawing, undo/redo, a 2D/3D view and four height profiles let users explore the same mathematical rules in many forms.

- `hive-spirograph.html`: standalone responsive honey-and-violet drawing desk.
- `spirograph-core.js`: pure stencil geometry, closure, layer and import validation; usable in Node and the browser.
- `spirograph-ui.js`: canvas rendering, timeline and editing, perspective view, keyboard/touch controls and local PNG (3200 × 3200), SVG, OBJ and JSON exports.
- `tests/spirograph-core.test.cjs` and `tests/spirograph-ui.test.cjs`: geometry, import safety and a dependency-free DOM/canvas contract harness.

The first design is Honeycomb (102/38); Start fresh uses the default 96/34 ring and gear. Polygon corners are softened, and tightly concave stencils may overlap the virtual rolling gear. Tube-mesh OBJ exports include per-vertex RGB (display support depends on the importing 3D tool). No third-party code, artwork, libraries, accounts or remote storage are used.

Verification: `node --test tests/*.cjs` passes 17 tests including the existing Laboratory tests; the DOM harness is not a substitute for desktop/mobile rendering, PNG decoding or Blender/Inkscape import checks. See [issue #6](https://github.com/meistro57/Eli/issues/6) for the remaining acceptance rehearsal.


## StageMind Cartridge Studio — concept

[Explore Cartridge Studio](https://meistro57.github.io/Eli/cartridge-studio.html). A public concept showcase, not a released editor: visual storyboard, Living Worlds, AI-assisted scene design, timelines, rehearsal and a validated portable cartridge. The original concept artwork is bundled as `assets/cartridge-studio-poster.webp`. Development of the presentation engine lives in [StageMind](https://github.com/meistro57/StageMind).


## Experiment 014: The Butterfly Table

[Open the Butterfly Table](https://meistro57.github.io/Eli/butterfly-table.html) — two independent balls launched into the same bounded obstacle course with a configurable angular perturbation. Adjust angle, difference, initial speed, downward acceleration, restitution and obstacle layout. Inspect both trails, collision counts and separation history; launch identical conditions as a control. The deterministic 240 Hz fixed-step model is illustrative, not calibrated hardware physics or proof of chaos. Trials pause when the page is hidden; the page opens at rest and performs no remote requests.

- `butterfly-core.js`: pure simulation and validated parameter bounds.
- `butterfly-ui.js` / `butterfly-table.html`: local Canvas display and controls.
- `tests/butterfly-core.test.cjs`: identical inputs, repeatability, divergence and bounded geometry.

Linked project: [PinFlow](https://github.com/meistro57/PinFlow), an independent open-source prototype for visual pinball engineering and virtual testing. Planned fabrication and hardware features are not presented as finished. No physical machine or CNC control is provided by this experiment.
