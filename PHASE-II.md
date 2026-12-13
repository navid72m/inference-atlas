# Phase II · Visualizing transformer execution

This is a local review build. No remote, workflow run or public site was changed.

## Open and explore

Use [the offline build](Inference-Atlas.html#lab/0) or run `npm run dev` with the existing dependencies. On a clean checkout, use Node 24 and `npm ci` first. Vite normally serves [the home page](http://127.0.0.1:5173/), [the explorer](http://127.0.0.1:5173/#lab/0) and [Journey](http://127.0.0.1:5173/#journey/1). The managed environment used for this iteration denied loopback binding. These HTTP links require Vite to be running.

1. Start with **Execution**. The last prompt token “is” is selected. Rotate with a horizontal drag or the arrow controls. Focus the viewport for arrow keys, Shift + arrows for pan and + or − for zoom. Use the layers icon to simplify the plate detail. The layer buttons beneath the drawing are a second selection path.
2. Choose **Block 01 → Query**. The selected output is row 2, column 0. Each product in the strip combines one normalized input coordinate and one weight. Step the local player to reveal the partial sum. The lower timeline moves across whole operations instead.
3. Open **Tensor → Weights**. Select and edit a coefficient. Replaying starts from prefill and retains the original output prototypes. The default computation can be restored with Reset. The nested Journey trace keeps weights fixed.
4. Open **Memory** on the query output. For the 3 × 8 tensor, row 2 column 0 is 16 elements from the start, or 64 bytes in FP32. Transposition changes the mapping between logical coordinates and this underlying offset. Flatten and slice preserve the underlying order. FP32 and INT4 are explicit storage examples. Real JavaScript values use binary64.
5. Open **Hardware**. Switch backends and inspect the stages. The panel carries the selected scalar and its modeled byte offset along with the graph operation. Storage and transfers are conceptual. Neither the vertical stack nor the duration of a step corresponds to a chip layout or profiler measurement.
6. Scrub into **Decode**. Only the newest token is an active input. Open **Cache & attention at this event** and rewind across Rotate K. Watch the current layer gain or lose committed entries while other layers preserve their own positions.
7. In Journey, type a prompt and use **Trace**. This opens the entire execution instrument with the same frames, layer and pass as the guide. Close it to continue reading. The guided chapters still include local example players. Chapters 4–6 retain their prefill explanations even after selecting decode in the trace.

## Architecture and assumptions

| File | Role |
| --- | --- |
| src/math.ts | Seeded pre-norm decoder, replay and the shared online softmax reduction. The first two parameter sets preserve the original decoder. Additional layers use the same deterministic generator. |
| src/execution.ts | Builds typed operation events from recorded tensors, computes per-layer KV visibility, analytical configurations, gated network variants and expert routing. |
| src/Tower.tsx | Orthographic projection of procedural plates. Yaw, zoom and pan update SVG coordinates on demand. Up to twelve executable layers. Small gaps collapse plate detail. No WebGL, shader or animation loop. |
| src/Explorer.tsx | Semantic levels, context and timeline. Each pass has one gather, 23 events per block and four readout events. The global scrub position selects a pass and event together. |
| src/Diagrams.tsx | Node map, selectable heatmaps, dot-product detail, FP32 bit display, cache slices and device diagrams. |
| src/Compare.tsx | Side-by-side structural comparisons. Analytical configurations support up to 80 layers and use a compact repetition strip. |
| src/Experiments.tsx | Editable tensor examples, frequency planes, FFN comparison and capacity-constrained expert routing. |
| src/Systems.tsx | Packed codes, illustrated memory pages, tile statistics and scalar/SIMD/GPU memory access views. |

Teal marks the active path and positive cells. Violet distinguishes projections, key storage and negative cells. Amber marks values, output or cost. Labels, numeric signs, dimensions and the timeline selector supplement color. The large model diagram is an architectural abstraction. Tile subdivisions distinguish functional regions and are not literal tensor element counts. The small diagrams and matrices derive their displayed numbers from the current computation.

### What the model computes

Atlas Mini is an untrained teaching decoder, with an engineered output classifier. It has two width-four query heads sharing a single KV head, unit RMS gains, adjacent rotary pairs, hidden width 8 and SwiGLU width 16. The execution tab can vary depth from 1 to 12. Each displayed operator consumes arrays from the selected frame. Matching, masking, normalization and mixing are separate events. Conceptual KV visibility changes after both the value and rotated key exist in that layer. The simulator computes an immutable replay first and reveals the appropriate portion. An output is not a cached input until the following pass.

A multiply-add counts as two operations. The score event includes scaling. Simple nonlinear events use rough scalar-operation equivalents. A dash denotes unmodeled work. Logical FP32 traffic counts one read per input or operand element and one write per output element. This omits cache hits, physical transaction sizes, data conversion, actual fused kernels, intermediate register traffic and index widths. The layer order is explanatory. Real runtimes can execute independent projections concurrently.

The editable side-by-side architecture view is analytical. It uses bias-free projection matrices, separate embedding and vocabulary tables, two norm vectors per layer and a final norm vector. The TinyLlama and Mistral configurations start from published dimensions. Changing a value turns the selection into a custom model. Sequence lengths and FP16 storage are illustrative. The window includes the current position. Sliding attention is modeled as a retention rule. No model checkpoint is downloaded. MoE runs small gated networks with a coordinate router, top-k selection, first-come capacity and renormalization after dropped assignments. A completely dropped update is zero. These are explicit educational choices.

The attention lab shows each row's maximum, denominator and accumulator after a tile. It compares tiled and dense results while retaining scores for inspection. The numerical tests use absolute tolerance 1e-10 with the bounded examples. The traffic comparison isolates materialized intermediate scores and probabilities, not total device traffic. The cache allocator uses two or four positions per physical page, first-fit allocation and release on completion. Quantization views use generic simulated payloads with separate scales. GGUF Q4_0 and Q8_0 are documented layout references. The UI does not implement byte-compatible GGUF codecs.

## Primary sources

- [TinyLlama 1.1B Chat v1.0 configuration](https://huggingface.co/TinyLlama/TinyLlama-1.1B-Chat-v1.0/blob/main/config.json) and [Mistral 7B v0.1 configuration](https://huggingface.co/mistralai/Mistral-7B-v0.1/blob/main/config.json)
- [Transformers Llama implementation v4.49.0](https://github.com/huggingface/transformers/blob/v4.49.0/src/transformers/models/llama/modeling_llama.py) and [llama.cpp generation loop b5046](https://github.com/ggml-org/llama.cpp/blob/b5046/examples/simple/simple.cpp)
- [RoFormer](https://arxiv.org/abs/2104.09864), [GLU variants](https://arxiv.org/abs/2002.05202), [sparsely gated experts](https://arxiv.org/abs/1701.06538) and [GQA](https://arxiv.org/abs/2305.13245)
- [FlashAttention](https://arxiv.org/abs/2205.14135) and [PagedAttention](https://arxiv.org/abs/2309.06180)

## Verification

Run `npm run lint`, `npm test`, `npm run build`, `npm run static`, `npm run production-dom` and `npm run dom`. For live browser tests, run `npm run qa` with Playwright installed and browser launches permitted. Without URL this targets the offline build. Set URL to a local production preview rooted at /inference-atlas/ to exercise the deployment layout.

- Strict TypeScript, ESLint, production and offline builds passed. All 24 numerical and simulation tests passed. They include shape invariants, causal and tiled attention, cache boundaries, both published model counts, MoE admission, FFN output, RoPE identities, decoding and edited weight propagation.
- All 25 Pages static entries passed metadata and resource checks. Native ESM entry points loaded under simulated /inference-atlas/lab/0/ and /inference-atlas/journey/6/ origins in jsdom with local asset and stylesheet shims.
- The offline DOM suite visited 11 chapters and 9 laboratories, changed sliders, transitioned between all six levels, changed the camera, toggled simplified geometry and presentation state, edited a projection and opened Journey's trace. No captured DOM errors. Eleven nonvisual axe rules reported no violations in the sampled views. This excludes real contrast, focus order, screen reader, native fullscreen and motion testing.
- Vite could not bind 127.0.0.1:5173 (EPERM). Installed Chrome, Firefox and WebKit exited before Playwright could open the app, both before and after the changes. No real-browser screenshots, console results, layout validation, touch measurements, frame rates, network transfer timing, interaction latency, main-thread blocking, heap trends or GPU measurements are claimed. No native Apple inference benchmark was run.

### Local measurements

Apple M2, macOS arm64, Node 23.11.0. Vite build reports in decimal kB. Gzipped totals sum every JavaScript and CSS chunk including lazy code. They exclude HTML, fonts and graphics and should not be interpreted as network transfers.

| Measure | Before | Phase II |
| --- | ---: | ---: |
| Entry JS gzip | 86.70 kB | 87.18 kB |
| Entry CSS gzip | 4.31 kB | 4.37 kB |
| All JS and CSS gzip | 111.83 kB | 139.15 kB |
| All JS and CSS raw | 326.08 kB | 391.40 kB |
| Standalone file | 445,515 B | 511,630 B |
| Vite bundle step | 1.20 s | 1.34 s |

The static check enforces gzip budgets of 90,000 B for entry JS, 5,000 B for entry CSS and 16,000 B for the explorer component chunk alone. The latter measured 8,408 B. Shared execution code and lab dependencies load separately. No new dependencies, workers, WebAssembly, WebGL contexts or external assets are required.

Node microbenchmarks from npm run measure, 50 warmups and 300 timed iterations per run. Median and p95 in milliseconds. These small single-run differences do not establish a performance improvement or regression.

| Routine | Before median / p95 | After median / p95 |
| --- | ---: | ---: |
| 24 prompt positions + 6 cached passes | 2.920 / 3.865 | 2.851 / 3.064 |
| 16 × 16 dense and tiled attention | 0.364 / 0.441 | 0.380 / 0.478 |
| Scheduler, 12 requests | 0.026 / 0.031 | 0.027 / 0.030 |

## Review materials and next steps

- [18-second semantic zoom](review/semantic-zoom.mp4) uses rendered SVG components and query values from the actual teaching decoder. It is a generated walkthrough with explanatory captions, separate from browser QA.
- The [desktop before](review/before-1440.png), [desktop after](review/after-1440.png), [mobile before](review/before-390.png) and [mobile after](review/after-390.png) images are print-rendered DOM studies with adjusted CSS and controls. They are not live screenshots.

Deferred work includes calibrated device models, native profiling trace import, additional named families and multi-head latent attention, larger-than-teaching-scale numeric execution, exact GGUF packing, per-thread GPU scheduling and end-to-end scroll choreography. Existing benchmark sample import remains available through Case Studies. The application preserves normal chapter scrolling. The Trace overlay provides unified computational playback instead of driving the browser scroll position.

After owner review, use the existing Pages workflow and consider adding npm run production-dom to validation. Verify native browsers, reduced motion, low-end devices and responsive captures before approving release. No hosting changes are needed.
