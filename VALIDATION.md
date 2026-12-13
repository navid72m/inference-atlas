# Validation and limitations

## Completed locally

| Check | Result |
| --- | --- |
| Strict TypeScript and Vite production build | Passed. Vite emitted two ignored dependency-level use-client directives from lucide-react. |
| Standalone esbuild edition | Passed. Loaded directly from the generated HTML string into jsdom. |
| ESLint | Passed. |
| Node mathematical and simulation tests | 15 passed, 0 failed. Includes independent small examples and 120 seeded scheduler combinations. |
| DOM integration | All eleven scenes rendered, nine lab routes and reading sections mounted. Tested chapter carousel, search focus, saved chapter, arrow navigation, emoji preset propagation, stepping and resets. No captured DOM or console errors. |
| Partial axe-core scan | No violations returned by the 11 selected rules in jsdom. |

The DOM harness stubs scrolling, intersection observation, media queries and native dialog methods. Its axe subset covers button and link names, labels, select names, alternate text, document title and language, ARIA values, roles, duplicate ARIA IDs and nested interactive controls. This cannot establish contrast, keyboard focus behavior in native dialogs, screen-reader behavior or WCAG conformance.

## Measured JavaScript costs

Apple M2, Darwin arm64, Node 23.11.0. One local run per workload with 50 warm-up iterations and 300 timed calls to pure functions. Values are individual elapsed times from performance.now(), sorted for the median and p95. Run npm run measure to repeat.

| Workload | Median ms | p95 ms |
| --- | ---: | ---: |
| 24-position toy prefill plus six cached passes | 2.831 | 3.230 |
| 16 × 16 single-head dense and tiled attention | 0.368 | 0.448 |
| 12-request continuous scheduling simulation | 0.026 | 0.027 |

These times exclude React, rendering, native model execution, browser interaction and network access. No frames-per-second claim can be derived from them.

## Blocked checks

The managed macOS session denied the loopback bind with EPERM. No development server is running. Playwright attempted installed Chrome, Firefox and WebKit. All terminated during launch. The raw failure summary is excluded from version control because browser logs contain machine-specific paths. No real-browser screenshot, console inspection, layout pass, end-to-end interaction, frame pacing or cross-engine accessibility result was obtained. QA targets widths 390, 768, 1024, 1280, 1440 and 1920 when run in an environment that permits browsers.

The [desktop](shots/print-1440.png), [tablet](shots/print-768.png) and [mobile](shots/print-390.png) images are **landing-page print previews** from a jsdom snapshot rendered with WeasyPrint, with print-specific width rules and fixed equivalents for viewport units. That renderer differs in SVG gradients, fonts, icon colors, masking, animation and flex layout. These are composition studies only. They cannot validate live CSS or substitute for the requested primary-page screenshots.

## Technical review

- The forward-pass tests compare complete cached tensors and last hidden states against full-sequence recomputation. The default completion uses an engineered head. The tokenizer is intentionally small.
- Causal masks, tiled rescaling, greedy sampling and signed quantization have independent numerical checks. The compressed payload example has a different byte layout from ggml. GGUF offsets are relative to the tensor-data region.
- The initial prediction belongs to prefill. With N generated tokens, N − 1 decode inputs enter the cache. The mean prior length over those passes equals prompt + (N − 2)/2.
- Cache and scheduling results depend on deterministic abstractions. The transfer map, memory city and model loading path are conceptual. There is no actual mmap, device profiling, native inference, full file-format decoder or benchmark attribution.
- Mobile adaptation, pointer and keyboard behavior, saved state on file origins and clipboard permissions remain browser verification items. The scroll guide uses discrete chapter transitions. It does not offer a single continuous autoplay of the entire publication. Advanced lab math uses bounded arrays on the main thread. The engine panel shows pseudocode alongside deep links rather than mirroring upstream files. Benchmark ingestion requires conversion to the documented JSON schema.

## Release preparation

- A clean npm ci using the local npm cache installed 166 packages from the lockfile. Local Node 23 emitted engine warnings. CI selects Node 24. Registry availability and Linux execution require a connected runner.
- The static checker parsed 25 Pages entries, checked the canonical links, descriptions, JSON-LD, sitemap, assets, CSS font paths and dynamic import references. The build is scoped to /inference-atlas/. The implementation uses SVG and JavaScript, with no WebGL, worker, WASM or external tokenizer asset dependency.
- Vite reported the following decimal kilobytes for the release build.

| Bundle | Raw kB | Gzip kB |
| --- | ---: | ---: |
| Entry JS | 265.42 | 86.70 |
| Entry CSS | 13.57 | 4.31 |
| Journey JS | 12.05 | 5.11 |
| Lab JS | 27.50 | 11.97 |
| Reading JS | 7.54 | 3.74 |

These are build sizes. Images, font files, HTML and transport overhead are separate. The 1200 × 630 preview is only referenced in metadata. Three graphics in shots/ are explicitly labeled print previews. No live measurements are included in this report.

The initial source tree had no Git history and no project license. The staged release was checked for private paths, embedded credentials, environment files and private datasets. Browser logs, standalone output, dependencies and temporary files are excluded. This review does not constitute an independent security audit.
