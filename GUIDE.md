# Engineering guide

## Structure and design

The product pairs a scrollable technical publication with small numerical experiments. The opening illustration separates three roles that often get conflated. A grid represents a tensor, a die represents operations, and a substrate represents storage and transfer. Its spacing, trace positions and particle speeds are illustrative. The chip uses procedurally generated SVG geometry from a fixed seed. A static cross-section and an instrument-style exploded view were the alternatives considered. The latter keeps labels legible while showing data paths across scales.

- **main.tsx** owns hash routing, the chapter rail, saved items, glossary, search dialog, error boundary, motion state and off-screen observation.
- **content.ts** owns the chapter narrative, cross-links, perspective text and source registry. Chapter indices in URLs start at 1, lab indices at 0.
- **Journey.tsx** builds an immutable trace per prompt and sampling setup. Native scrolling updates the chapter readout, URL and saved position. Local players expose individual transitions. Chapters 7, 8 and 11 share a replay index.
- **math.ts** holds the decoder, matrix primitives, sampling, payload and roofline calculations. **sim.ts** contains independent cache, quantization, scheduling and speculative-cost routines.
- **ui.tsx** provides labeled inputs, editable numerical tables, playback and metrics. **art.tsx** owns the illustrations. **Lab.tsx** groups the nine experiments. **Reading.tsx** provides source navigation, cases and JSON import.
- **style.css** supplies shared tokens and responsive rules. The browser build uses route-level dynamic imports. The portable esbuild edition inlines the dependencies and local fonts. Each computation is bounded and synchronous. No worker or graphics context is required.

Inter carries headings and body text. IBM Plex Mono marks values, identifiers and figure captions. Graphite surfaces frame off-white text. Mint highlights focus in the narrative, active signals and positive matrix cells. Violet identifies weights in Memory City and negative numbers in signed tables. Amber marks cache storage, predictions or limiting conditions. Quantitative encodings are local to a labeled visualization. Numeric signs and values remain available independent of color. Tables scroll natively and have zoom controls. Small layouts stack experiments and reduce the number of chapter illustrations in view. A persistent motion control and the OS reduced-motion preference govern ambient animation. Playback advances only on user request.

## Executable model

Atlas Mini demonstrates the dependency structure of a decoder. It is deliberately untrained. Tokens 0 through 11 correspond to the ordered piece list in math.ts. Otherwise one UTF-8 byte b receives ID 12 + b. An unmatched multibyte character produces one displayed character and continuation markers. Input is limited to 256 UTF-16 code units. The byte inspector lists up to 64 pieces. Forward execution uses at most 24 positions. The model can emit only the 12 text entries.

All matrices have rows first. JavaScript numbers use binary64. The illustrative FP32 memory view budgets four bytes per scalar and excludes array overhead. The LCG uses state ← (1664525 × state + 1013904223) mod 2³². Embedding and block weights come from seed 82. The architecture follows pre-normalized decoder ordering, with different sizes and rotary pairing from the [Transformers Llama implementation v4.49.0](https://github.com/huggingface/transformers/blob/v4.49.0/src/transformers/models/llama/modeling_llama.py).

| Stage | Rule and dimensions |
| --- | --- |
| Gather | E is 268 × 8. Index T rows to get X of shape T × 8. |
| Normalize | Divide each row by √(mean(x²) + 10⁻⁵). Unit gain. |
| Project | Wq is 8 × 8. Wk and Wv are 8 × 4. Two query heads share a single KV head. |
| Rotate | Within each head, rotate adjacent pairs by position and position / 100 radians. Apply to queries and keys. |
| Mix | Per head use softmax(QKᵀ / 2 + causal mask)V. Subtract the finite row maximum before exponentiation. |
| Residual | Concatenate the two width-four results, project with an 8 × 8 matrix, add X. |
| Feed-forward | Normalize, apply independent 8 × 16 gate and up projections, multiply SiLU(gate) by up, project 16 × 8, add the residual. |
| Readout | Repeat for two blocks. Normalize the final row. Dot against twelve fixed eight-dimensional prototypes. |

The output head explicitly uses 0.95 times the hidden states for the prefixes “The sky is”, “The sky is blue” and “The sky is blue today” as rows 3 to 5. Other rows use single-token prototypes. This is why the default completion is readable. No production probabilities are implied. Positive temperature divides scores before filtering. The implementation selects top k, normalizes those choices, retains the smallest descending prefix reaching p, normalizes again, and samples with a step-dependent seed. Zero temperature selects the maximum. Replay truncates the display at punctuation or seven predictions.

Prefill builds all K and V rows. Subsequent passes append one rotated key and one value per layer and query the full prefix. The decode query has no future entries. Tests compare every cached array with a complete causal recomputation. The attention lab implements online normalization independently of the dense reduction, but materializes both paths for inspection. It cannot demonstrate actual GPU I/O reductions.

## Simulation boundaries

- **Memory** uses decimal GB and explicit KiB pages. Standard KV payload = 2 × layers × KV heads × head width × stored slots × bytes. Batch is included in slots. Paged mode rounds each sequence to 16 positions. Shared mode counts a common prefix once. Window mode drops older positions. These are separate scenarios. Scale tables, allocator fragmentation beyond tail slack, nonstandard architectures and workspace beyond the entered budget are excluded.
- **Cache** groups 4 KiB references into aligned blocks. Cold LRU, FIFO and LFU use deterministic tie breaking. The mmap approximation faults once per missing block. A fault may incur no physical read on a real host. The explicit paths share the same replacement model. Warm mode excludes startup. Estimated storage time is bytes divided by decimal GB/s. No OS calls are measured.
- **Quantization** rounds finite bounded floats to a representable grid. Signed integer codes use a symmetric range excluding the most negative code. Affine codes span the full unsigned range. Generic metadata is one FP32 scale and an optional byte for zero per block. The displayed packing uses high bits first. GGUF Q4_0 and Q8_0 are documented storage comparisons only. Error metrics use the displayed input values before rounding for presentation.
- **Architecture** assumes untied vocabulary projections, dense attention, two norm gains per block, one final gain and a gated FFN. Active parameters count complete shared tables and selected experts. This is a parameter-count convention. Each token gathers only one input embedding.
- **Performance** sets effective compute C and bandwidth B to user peaks times utilization fractions. Projection FLOPs ≈ 2 × active parameters × batch × new positions. Traffic counts one active weight set, new KV writes and prior KV reads on decode. Arithmetic intensity is FLOPs divided by this traffic. Roof = min(C, B × intensity). The assumed overlapping resource floor takes the maximum of compute, memory and optional storage time. Streaming uses peak KV reservation, excess model bytes capped by active bytes and a user-specified external hit fraction. No measured throughput follows from this. Distinct expert routing, unequal batches, attention arithmetic, copies, kernel launch gaps and contention can materially change the outcome.
- **Scheduling** uses fixed iterations and known lengths for admission. Static cohorts drain before refilling. Continuous mode admits at each boundary. Prompt chunking is per active lane. Each decode adds one output. Sharing removes duplicate first positions among active jobs. Queue delay is included in first-token ticks. Tokens per tick cannot predict wall-clock service rates.
- **Speculation** samples independent acceptance events. Total cost = rounds × (draft length × draft cost + verification cost). Output count includes the corrected or bonus token each round. Exact distribution correction is explained separately.
- **Hardware and kernels** use logical diagrams and JS arithmetic. The Apple M2 starting bandwidth is sourced. All transfer sizes, efficiencies, other bandwidths, latencies and compute rates are illustrative inputs.

## Reading trail

The in-app source links live beside the corresponding explanations. The following upstream works support the design.

- [llama.cpp b5046 simple generation](https://github.com/ggml-org/llama.cpp/blob/b5046/examples/simple/simple.cpp), [ggml tensor header](https://github.com/ggml-org/llama.cpp/blob/b5046/ggml/include/ggml.h), [context and backends](https://github.com/ggml-org/llama.cpp/blob/b5046/src/llama-context.cpp), [CUDA backend](https://github.com/ggml-org/llama.cpp/blob/b5046/ggml/src/ggml-cuda/ggml-cuda.cu).
- [GGUF specification](https://github.com/ggml-org/ggml/blob/master/docs/gguf.md), [block definitions](https://github.com/ggml-org/llama.cpp/blob/b5046/ggml/src/ggml-common.h), [reference conversions](https://github.com/ggml-org/llama.cpp/blob/b5046/ggml/src/ggml-quants.c), [GPTQ](https://arxiv.org/abs/2210.17323).
- [GQA](https://arxiv.org/abs/2305.13245), [FlashAttention paper](https://arxiv.org/abs/2205.14135) and [kernel repository](https://github.com/Dao-AILab/flash-attention).
- [PagedAttention](https://arxiv.org/abs/2309.06180), [vLLM scheduler v0.6.3](https://github.com/vllm-project/vllm/blob/v0.6.3/vllm/core/scheduler.py), [DeepSpeed-FastGen](https://arxiv.org/abs/2401.08671), [speculative decoding](https://arxiv.org/abs/2211.17192).
- [Apple M2](https://www.apple.com/newsroom/2022/06/apple-unveils-m2-with-breakthrough-performance-and-capabilities/), [MLX shared memory](https://ml-explore.github.io/mlx/build/html/usage/unified_memory.html) and [Roofline](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/Archive/EECS-2008-134.pdf).

## Pages release

The production base is fixed in vite.config.ts. The route registry in src/pages.ts drives publish.mjs, which writes static reading pages and the sitemap. The application normalizes direct entry URLs to the project root with a fragment and updates document metadata as visitors move between views. Only dist/ is uploaded. The standalone HTML is a separate local build. Learning preferences use the inference-atlas: storage namespace because several project sites can share a GitHub Pages origin.

The workflow uses Node 24 on Ubuntu, runs a clean npm install from the lockfile and validates source, math, static output and DOM behavior before packaging. Pull requests cannot deploy. A main-branch push or manual dispatch can publish to the github-pages environment. The final job records live screenshots and browser evidence separately, so an unsuccessful post-deploy check requires inspection even if publication succeeded. The optional release.sh helper is for an empty remote only and refuses pre-existing refs.
