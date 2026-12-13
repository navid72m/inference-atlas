# Learn Transformers — From Zero to Understanding

This is the local Phase III review build. The guided course begins with a sentence and ends with the cost of moving a model through memory. Free exploration stays available in the header and at the end of each lesson.

## Try the course

Open the generated `Inference-Atlas.html` and choose **Start Learning**. If you have already started, **Resume Learning** takes you to the last lesson. For development, run `npm ci` when dependencies are absent, then `npm run dev`. The default addresses are [home](http://127.0.0.1:5173/), [lesson one](http://127.0.0.1:5173/#learn/1), [numerical attention](http://127.0.0.1:5173/#learn/10), [block construction](http://127.0.0.1:5173/#learn/17) and [the architecture explorer](http://127.0.0.1:5173/#lab/0).

**Your Transformer** counts concepts in the order you learn them. It is a collection of links, not an execution schedule. Choose **Complete lesson** to record completion. Lesson 2 unlocks the tokenizer, lesson 6 adds embeddings and lesson 8 adds attention. **Preview all** temporarily exposes future parts. No correct answer or prerequisite is required to visit another lesson.

In lesson 17 start with Input, Normalize, Self-attention and Add back. Watch the amber path return the original row. Add Normalize, Feed-forward and Add back. Run the block, select a word and compare the two bypasses with their sums. Follow the reveal to lesson 18 and change the layer count. The SVG view supports camera controls. Its numeric readout also identifies the selected layer.

[Watch the sequence](review/course.mp4) or compare the [first prediction](review/course-start.png), [attention mix](review/course-mix.png), [empty workspace](review/course-empty.png), [first branch](review/course-partial.png), [assembled block](review/course-assembled.png) and [generation](review/course-text.png). These are print renderings of lesson DOM states with adapted print layout and omitted navigation. The video sequences these states. Browser capture was unavailable.

## Prerequisites and educational review

The middle column identifies the main earlier ideas assumed. The final column records the concrete check used in a content review. This is an author review. Learner outcomes remain unmeasured.

| Lesson | Builds on | What the learner can test |
|---|---|---|
| 01 What is a language model? | Ordinary sentences | Choose a plausible ending. The three invented chances total 100%. Distinguish learning from predicting. |
| 02 How text becomes numbers | 01 | Compare a familiar phrase with Persian, code and emoji. Distinguish code points, bytes, pieces and arbitrary IDs. |
| 03 From numbers to vectors | 02 | Move an arrow along a ray. Length changes independently of direction. At zero length cosine is undefined. |
| 04 Matrices and tensors | 03 | Count elements before switching between two slices. A scalar has no axes. |
| 05 Matrix multiplication | 03–04 | Change a cell, match a row with a column and recalculate the selected output. |
| 06 Embeddings | 02–05 | Pick an ID and find the same starting row on repeated lookup. The table is untrained. |
| 07 Why context matters | 06 | Change the clue around bank. These associations are human interpretations. |
| 08 Attention by hand | 01, 03, 07 | Reduce a contribution to zero and inspect the mixture. These shares are manually chosen. |
| 09 Queries, keys and values | 05, 08 | Compare three projections of the same input. The catalog analogy ends before the weighted sum. |
| 10 Calculate attention | 05, 09 | Follow projection, dot product, scaling, hiding future pieces, softmax and a weighted sum. Only then show the combined expression. |
| 11 Hiding the future | 01, 10 | Toggle the mask on the second row. Explain why reading a complete sentence and predicting the next piece can require different visibility. |
| 12 Multiple heads | 09–11 | Select each head for the same position, join the results and project. Fixed language roles are avoided. |
| 13 Keeping track of order | 03, 09 | Swap subjects. Rotate query and key pairs at two rates without stretching them. |
| 14 The feed-forward network | 05, 08 | Change the input sign before comparing a clipped feature with a gated feature. |
| 15 Residual connections | 03, 14 | Set the change to zero or cancel the original. A bypass offers a path without guaranteeing preservation. |
| 16 Normalization | 03, 05, 15 | Compare root mean square scaling with mean centering on the same numbers. |
| 17 Build a transformer block | 06, 10–16 | Assemble a pre-normalized block. Verify the two unnormalized bypass sums on any prompt row. |
| 18 Stacking layers | 17 | Change depth and inspect how the last row changes while its width stays fixed. |
| 19 From scores to probabilities | 01, 05, 10, 18 | Adjust a raw score before comparing greedy selection, temperature and filtering. |
| 20 Generating text | 19 | Append the chosen piece and inspect the next prefix. The example ends at a period. |
| 21 Prefill and decode | 11, 20 | Identify the first prediction as a result of prompt processing and distinguish later sequential steps. |
| 22 Reusing keys and values | 09–11, 21 | Recompute the prefix and compare its last row with the cached path. Count new rows and retained bytes separately. |
| 23 From mathematics to hardware | 05, 18, 22 | Follow a conceptual memory path and change storage precision. Payload alone cannot predict runtime. |

The review moved model-specific head sharing to the optional explanation, distinguished the first hypothetical chances from the output calculation and added the exact first-coordinate products before attention scores. The two skip paths carry the original input and the first updated row respectively. The global course bar counts completed lessons separately from the twelve inspectable parts.

## Calculation and implementation notes

- `src/course-index.ts` supplies compact page metadata. `src/lessons.ts` contains the guided frames, question, hints, recap and links. `publish.mjs` uses the same frames for static HTML. Each lesson has both a hash route and a generated `/inference-atlas/learn/N/` entry. No Pages workflow change is required.
- `src/Learn.tsx` handles the player, optional explanations, map and progress. Left and right arrows step, Space toggles playback outside controls, Escape exits the full-viewport presentation. Replay resets the local experiment. Changing explanation level preserves the current inputs. Autoplay stops when hidden or off screen.
- Progress, last step per lesson, answer attempts, last answer, level, outline preference and bookmarks use browser storage under `inference-atlas:`. Reset in the outline clears course progress and course bookmarks without erasing existing chapter and lab marks. Free-form text and numerical edits stay in memory only. File-origin storage depends on browser settings.
- `src/LessonDemo.tsx` handles the first thirteen lessons. `src/LessonBlock.tsx` loads the later experiments, Tower and Device separately. All rendering uses DOM, SVG and CSS. No WebGL context or worker is needed.
- `src/lesson-model.ts` uses the existing tokenizer with 12 course pieces and 256 UTF-8 fallback IDs. The course and Journey use different dictionaries. The course decoder uses the existing seeded 268 × 8 embedding table, two pre-normalized blocks, two width-four query heads sharing one key/value head, rotary pairs, a width-16 gated branch and final RMS normalization. Its 12 output directions include the actual final rows of the five-, six- and seven-piece prefixes. This deliberately makes “ mat today.” win greedy selection. It has no trained language ability.
- Lessons 8–12 isolate three two-coordinate rows. They are a separate calculation from the eight-coordinate decoder. The second query matches the first two keys with dot products 0 and −1. With the third key blocked, the first share equals 1 / (1 + exp(−1/√2)). The two ordinary heads in lesson 12 each produce two coordinates. Their four joined coordinates project back to two. Lessons 14–16 also isolate small operations. Lesson 17 returns to the actual course decoder. Experiments with depth and scores are local and generation restores the two-block greedy baseline.
- Numbers are rounded for display. The cache comparison uses JavaScript arithmetic for both paths. At seven processed positions the hypothetical two-byte payload is 2 × 2 × 1 × 4 × 7 × 2 = 224 bytes per sequence. Metadata, allocator overhead and intermediate workspaces are excluded.

The Engineering tabs link into the existing reference library. The architectural reference is the [versioned Transformers Llama implementation](https://github.com/huggingface/transformers/blob/v4.49.0/src/transformers/models/llama/modeling_llama.py). Related reading covers [rotary pairs](https://arxiv.org/abs/2104.09864), [head sharing](https://arxiv.org/abs/2305.13245), [gating](https://arxiv.org/abs/2002.05202) and [paged cache management](https://arxiv.org/abs/2309.06180).

## Validation and limits

Strict TypeScript, ESLint, production and standalone builds, all 29 numerical and simulation tests, and static checks for 48 entries passed. The production DOM harness loaded native split modules for lab 0, Journey 6 and lesson 17 with CSS loading simulated. The offline DOM harness stepped through all 23 lessons, checked hints and retries, assembled and ran the block, unlocked all twelve parts, reset the course and exercised existing Journey and lab regressions. The focused second harness checked a 390-pixel window setting, reduced-motion preference, timed 2× playback, restoring saved state in another document and removal of the SVG on navigation.

Eleven axe rules ran in jsdom with zero reported violations across the scanned states. These cover names, labels, language, title, image alternatives, selected ARIA checks and nested controls. They cannot establish visual contrast, touch usability, focus visibility or screen-reader comprehension.

| Measure | Before | After |
|---|---:|---:|
| Entry JavaScript, gzip kB | 87.31 | 88.44 |
| Entry CSS, gzip kB | 4.51 | 4.63 |
| 24 positions and six cached updates, median / p95 ms | 2.790 / 2.977 | 2.849 / 3.147 |
| Dense and tiled 16 × 16 attention, median / p95 ms | 0.362 / 0.445 | 0.389 / 0.491 |
| Continuous scheduling for 12 requests, median / p95 ms | 0.027 / 0.028 | 0.026 / 0.033 |

The lazy Learn module is 16.78 kB gzip, its CSS 2.31 kB and the later LessonBlock module 3.08 kB, excluding shared dependencies. Measurements use Node 23.11 on Apple M2, macOS arm64, 50 warmups and 300 timed iterations per computation. These single runs describe CPU calculations only. Small differences can reflect load and noise.

Vite could not bind to loopback in this environment (EPERM). Playwright attempted Chrome, Firefox and WebKit. All failed at launch before page evaluation. Real browser screenshots, responsive rendering, keyboard and touch interaction in browsers, screen-reader behavior, browser timing, graphics memory and live hosting remain unverified. No deployment was attempted.

Next review should include a first-time learner explaining the second attention row in their own words, building the two residual additions without hints and deciding what can be reused at the next position. Observe where learners hesitate before adding further notation. Follow with real-device accessibility and browser checks using `npm run qa`.
