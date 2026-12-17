# Eli | The Hive Capability Atlas

**Intelligence through curiosity.**

A public, versioned capability atlas for the human–AI collaboration between Meistro and Eli, and the specialist agents of the Hive.

## Explore

The website uses a responsive honey-and-violet visual language inspired by the Quantum Minds United site supplied by Meistro. The interactive honeycomb connects ten capability families to a searchable catalogue of registered tools. Its signal paths and illustrative interface previews are visual explanations, not live tool calls.

- 69 tools in the initial snapshot: 55 HiveMind Bridge tools and 14 G098 Crush Controller tools.
- Six operator tools are registered; operator-only inspection has been verified.
- First remotely initiated development job and token-budget regression checks are still pending in the initial snapshot.
- All public counts are dated, not live telemetry.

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
