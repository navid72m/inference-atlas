<img src="public/favicon.svg" width="56" alt="">

# Inference Atlas

[**Explore Inference Atlas on GitHub Pages**](https://navid72m.github.io/inference-atlas/) · [Technical guide](GUIDE.md) · [Validation](VALIDATION.md)

[![Validation and Pages deployment](https://github.com/navid72m/inference-atlas/actions/workflows/pages.yml/badge.svg?branch=main)](https://github.com/navid72m/inference-atlas/actions/workflows/pages.yml)
[![Pull request validation](https://github.com/navid72m/inference-atlas/actions/workflows/pages.yml/badge.svg?event=pull_request)](https://github.com/navid72m/inference-atlas/actions/workflows/pages.yml?query=event%3Apull_request)


**From tokens to silicon.** A local, interactive guide to what changes when a trained model meets a machine. Follow a prediction through an executable two-layer decoder, stop on an individual operation, then test how the same idea scales in a laboratory.

![Inference Atlas landing page, desktop print preview](shots/print-1440.png)

[Tablet preview](shots/print-768.png) · [Mobile preview](shots/print-390.png). These static layout studies predate browser verification. The Pages workflow records live screenshots in the live-pages-browser-checks artifact.

## Learn Transformers — From Zero to Understanding

Choose **Start Learning** on the local homepage. Begin by finishing “The cat sat on the ___”, work out how one word can draw on another, then assemble a decoder block from the parts you have tried. All 23 lessons run locally. You can skip exercises, resume your place or leave the course for a laboratory at any time.

[Course and prerequisite map](PHASE-III.md) · [22-second print walkthrough](review/course.mp4) · [Local guided course](http://127.0.0.1:5173/#learn/1)

## Phase IV · Interactive inference engineering textbook

The local review build now includes the curriculum map, seven learning paths, searchable technical glossary, bibliography, source research manifest, and four reviewed foundation chapters. Open [the textbook index](http://127.0.0.1:5173/#textbook) after starting Vite, or read the [Phase IV coverage and validation report](PHASE-IV.md). Chapters 1–4 are complete for this milestone; all later chapters are explicitly labeled partial or planned. The Phase IV work has not been published.

## What you can explore

Follow “The sky is” from UTF-8 bytes to a sampled continuation in [Journey of a Token](https://navid72m.github.io/inference-atlas/journey/1/). Inspect a toy decoder without a GPU, then ask how memory and compute change at production dimensions.

| Laboratory | Try this |
| --- | --- |
| [Model architecture](https://navid72m.github.io/inference-atlas/lab/0/) | Count active and total parameters. |
| [Memory](https://navid72m.github.io/inference-atlas/lab/1/) | Change page capacity and replay evictions. |
| [Quantization](https://navid72m.github.io/inference-atlas/lab/2/) | Edit one outlier and measure reconstruction error. |
| [Attention](https://navid72m.github.io/inference-atlas/lab/3/) | Check tiled attention against dense outputs. |
| [Silicon](https://navid72m.github.io/inference-atlas/lab/4/) | Compare shared and discrete memory paths. |
| [Performance](https://navid72m.github.io/inference-atlas/lab/5/) | Find the crossover between compute and bandwidth. |
| [Kernels](https://navid72m.github.io/inference-atlas/lab/6/) | Trace loop order through matrix products. |
| [Scheduling](https://navid72m.github.io/inference-atlas/lab/7/) | Replay the same arrival sequence under different policies. |
| [Speculation](https://navid72m.github.io/inference-atlas/lab/8/) | Find the acceptance rate where drafting pays off. |

## Start here

After building, open `Inference-Atlas.html` directly. The standalone edition contains the application, data, styles and fonts. No server, account, model download or API key is required. Links to papers and upstream code require internet access. File-origin storage and clipboard access depend on the browser.

For development use Node 24 LTS and npm. The build was also exercised on Node 23.11, which produces engine warnings for some development tools.

```sh
npm ci
npm run dev
```

Visit [the local Vite site](http://127.0.0.1:5173/) or the port printed by Vite. The server binds to loopback. The build command checks strict TypeScript and creates both a split web build in dist/ and the portable HTML at the project root.

```sh
npm run build
npm run lint
npm test
npm run static
npm run dom
npm run measure
```

For browser QA install the Playwright browsers with `npx playwright install chromium firefox webkit`, then use `npm run qa`. Set CHROME=1 to use installed Chrome in place of Playwright Chromium. Set URL to a running local site to test HTTP instead of the portable file. The script attempts all engines, writes images under shots/ and records errors and frame intervals in browser-results.json. See [validation](VALIDATION.md) before interpreting any results.

## Read the guide

The landing page opens the last visited chapter. The header Journey link always starts at the beginning. Scroll normally or use the chapter selector, previous and next arrows, or left and right keys outside controls. Command/Ctrl K opens search. Use the bookmark next to a chapter or lab, then the header bookmark to return. The motion control pauses ambient animation. Each computational replay has its own player. Local storage keeps chapter progress, saved links and the motion preference. Prompt text, experiments and imported samples are transient.

### Journey of a Token walkthrough

1. **A prompt enters** — Start with “The sky is”. Play Token Flight to see IDs, a row of weights, an attention mix, scores and the first choice. Return to Input to edit the prompt.
2. **Tokenization** — Select the space-prefixed sky piece, then try Persian and emoji. Compare code points and byte counts. Restore the English preset for the remaining walkthrough.
3. **Loading** — Compare a warm resident tensor with file mapping. A virtual mapping can exist before a page is physically resident.
4. **Embedding** — Select ID 1. Read the highlighted row and inspect any cell. The projection displays the first two coordinates.
5. **Block** — Scrub the operation trace. Look for the 8 → 16 → 8 change in the gated feed-forward path. Compare the first layer’s output with the second layer’s input.
6. **Attention** — Select row zero and check the masked scores. The first position can see only itself. Select the last row and switch heads. Both heads share K and V.
7. **Prefill vs. decode** — Step forward. The right panel now takes one new row while retaining a longer history.
8. **KV cache** — Scrub back to the first frame. Three positions cost 192 equivalent FP32 bytes. Step once and inspect the new 64-byte increment across both layers.
9. **Silicon** — Switch logical layers. Open Silicon Explorer to compare shared memory with a discrete transfer path.
10. **Sampling** — Raise temperature and change the seed. Top k = 1 makes the selection deterministic again.
11. **Replay** — At zero temperature the example continues with “ blue today.” Each visible choice enters the cache on the following pass. The period stops the default run. The lifecycle links revisit any chapter.

## Experiments

The model explorer starts from [TinyLlama’s published configuration](https://huggingface.co/TinyLlama/TinyLlama-1.1B-Chat-v1.0/blob/main/config.json). The other labs use user-controlled examples. No lab probes your machine or loads production weights. Reset restores the current lab. Export reading saves visible text, not a restorable session. Matrix cells expose precise values and row-major indices, with zoom and native scrolling for larger arrays.

The six case studies reuse the experiments. Engine Internals connects twelve lines of original pseudocode to upstream files. The [technical guide](GUIDE.md) documents architecture, design, mathematics, references and scope. [Third-party notices](THIRD_PARTY.txt) cover bundled components.

## Import personal benchmarks

Open **Case Studies → Regressions**. Choose a local JSON file under 1 MB or paste an array. Each row must have a distinct label, a unit of `ms` or `tok/s` and at least two finite positive numbers. The following numbers illustrate syntax only.

```json
[
  {"label":"A · prompt processing","unit":"tok/s","samples":[1,2,3]},
  {"label":"B · prompt processing","unit":"tok/s","samples":[2,3,4]}
]
```

For llama-bench JSON, separate each configuration and phase. Copy individual measurements from samples_ts if your version emits it. For repeated, fixed-length decode runs timed in nanoseconds, convert each duration with tokens × 1e9 / elapsed_ns. For latency use elapsed_ns / 1e6. Keep warm-ups separate. Record the model hash, commit, machine, context, batch, backend, thread count, power and thermal conditions alongside the file. Avoid combining prefill and generation rates or treating a single summary average as repeated samples. Files remain in the tab. The reader reports run count, median and range.

## Next work

1. Run the whole visual regression suite on unrestricted desktop engines and physical mobile devices. Add layout baselines after manual review.
2. Add a versioned production tokenizer and optional trained miniature model, keeping the transparent classifier available.
3. Extend the illustrative silicon view with calibrated hardware profiles, measured kernel traces and an explicit data provenance panel.
4. Add a per-thread GPU tile simulator, exact GGUF codecs, variable-duration scheduling and a probability-correct speculative sampler.
5. Extend benchmark import with native llama-bench schema detection, paired trials and uncertainty intervals.

## Architecture and validation

React and strict TypeScript provide the controls and chapter navigation. Vite splits the journey, reading and experiment views. The scientific visualizations use procedural SVG and accessible tables. GitHub Pages serves the static output at `/inference-atlas/`. Each chapter has a static reading entry with metadata and canonical URL. The interactive application uses fragments so refresh works without a rewrite server.

The math suite checks hand-calculated examples, compares cached forward passes with full recomputation, checks tiled softmax against dense attention and verifies scheduling invariants. The [guide](GUIDE.md) gives the equations, model assumptions and citations to llama.cpp, ggml, vLLM, MLX, FlashAttention, Transformers and the original research.

## Contributing

Open an issue with a reproducible configuration, expected behavior and observed result. For numerical changes, include a reference calculation, assumptions and a regression test. For a visualization change, include desktop and mobile captures and describe keyboard and reduced-motion behavior. Run the checks above before submitting a pull request. Keep credentials and private measurement files out of contributions.

## License

The project owner has not selected a license for the original work. Public availability does not by itself grant an open-source license. Bundled libraries and fonts retain their respective [third-party licenses](THIRD_PARTY.txt).

## Phase II · Transformer Architecture Explorer

Open [the local explorer](http://127.0.0.1:5173/#lab/0) after starting Vite, or open [the standalone application](./Inference-Atlas.html#lab/0) after building. In Journey, **Trace** opens the same instrument using your prompt, cache and sampling state.

Try selecting Block 01, then Query. Select an output to inspect eight products. Open Tensor → Weights, edit one coefficient and see how the logits change. Explore Memory to find the corresponding byte offset and Hardware to compare conceptual backends.

- [18-second semantic zoom animation](review/semantic-zoom.mp4)
- [Phase II guide and validation notes](PHASE-II.md)
- [Desktop print preview](review/after-1440.png) and [mobile print preview](review/after-390.png)
