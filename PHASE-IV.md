# Phase IV — curriculum and research foundation

Phase IV is being delivered as validated curriculum milestones. This iteration adds a curriculum catalog for all three requested textbook volumes and Volume IV's eight capstone briefs, establishes a source manifest, and publishes the first four researched chapters. It is a local review build; it has not been committed, pushed, or deployed.

## What is implemented

- A searchable textbook route at `#textbook`, individual static chapter pages at `/textbook/<chapter-id>/`, a curriculum map, seven curated learning paths, eight project briefs, a 42-term searchable technical glossary, contextual bibliography, and a downloadable research manifest.
- Intuition, Technical, and Implementation reading levels; per-chapter reading completion; bookmarks through the existing app store; responsive reading mode; prerequisite and next-chapter links.
- Four chapter bodies in `src/textbook/chapters/`, with motivation, prerequisites in catalog metadata, intuition, technical explanation, derivation, numerical example, visualization links, software and hardware implications, trade-offs, misconceptions, practice, exercise feedback, and summary.
- Search covers chapter metadata and the complete text of all four completed chapter bodies. Planned chapters are discoverable by title and topic and are explicitly labeled as incomplete.
- Static metadata, meaningful prerendered introductory content for completed chapters and glossary entries, sitemap entries, and chapter deep links are generated for GitHub Pages. The curriculum and chapter bodies are loaded through the deferred Textbook chunk.

## Coverage matrix

| Volume / module | Chapter range | Complete | Partial | Planned |
| --- | ---: | ---: | ---: | ---: |
| I · Foundations of language modeling | 1–4 | 1–4 | — | — |
| I · Representations and attention | 5–10 | — | 5–10 | — |
| I · Complete transformer architecture | 11–18 | — | 11–18 | — |
| II · Inference lifecycle | 19–22 | — | 19–22 | — |
| II · Computer architecture | 23–27 | — | 23 | 24–27 |
| II · Kernels and numerical computation | 28–32 | — | — | 28–32 |
| II · Model compression and quantization | 33–37 | — | — | 33–37 |
| II · Performance engineering | 38–42 | — | — | 38–42 |
| II · Production serving | 43–47 | — | — | 43–47 |
| III · llama.cpp and ggml | 48–58 | — | — | 48–58 |
| III · vLLM | 59–66 | — | — | 59–66 |
| III · MLX and alternatives | 67–70 | — | — | 67–70 |
| IV · Practical projects | 8 briefs | — | Scope briefs only | Full projects |

**Counts:** 4 complete, 19 partial, 47 planned out of 70 chapters. “Partial” means existing course or engineering material offers a related entry point; the textbook chapter itself has not passed the research and writing gates. Project pages are briefs only, not implemented capstones.

## Research manifest and source status

The detailed machine-readable manifest is [`research/manifest.json`](research/manifest.json), also copied into the production artifact as `research-manifest.json`. “Consulted” means the source record or documentation was opened and used for this milestone. “Discovered” means a source or repository revision was identified; it does not establish implementation behavior. “Queued” means it remains research work.

Consulted for the completed module: Stanford CS336 course scope; Vaswani et al., *Attention Is All You Need* (NeurIPS 2017); Sennrich et al., *Neural Machine Translation of Rare Words with Subword Units* (ACL 2016); Kudo and Richardson, *SentencePiece* (EMNLP 2018 System Demonstrations); Hugging Face tokenizer and chat-template documentation. Numerical examples are original deterministic teaching examples and hand-checked. No engine call graph or benchmark is asserted in this milestone.

The manifest records discovered snapshot identifiers for llama.cpp/ggml, vLLM V1, MLX-LM, and Transformers. Each is explicitly marked unaudited. Later source-code chapters must replace repository-level links with inspected, commit-pinned files and verified call paths before being marked complete.

## Knowledge graph

`src/textbook/catalog.ts` is the typed source of truth for chapter IDs, prerequisites, topics, references, existing visualization links, completion status, and learning paths. Chapter prerequisites are normalized to stable catalog IDs. The test suite checks missing edges, cycles, pathway references, and project dependencies. The web chapter page shows prerequisites and downstream chapters so the catalog is navigable without following one fixed sequence.

## Content and application architecture

- `src/textbook/types.ts`: chapter, section, exercise, and catalog shapes.
- `src/textbook/catalog.ts`: three-volume curriculum and paths.
- `src/textbook/bibliography.ts`: source records and chapter citation map.
- `research/manifest.json`: evidence and completion status.
- `src/textbook/chapters/*.ts`: data-only educational content, dynamically imported.
- `src/textbook/Textbook.tsx` and `textbook.css`: chapter index, reader, research page, search, exercises, and navigation.
- `publish.mjs` and `src/pages.ts`: static SEO pages and canonical URLs under the existing Pages base path.

## Local validation recorded

- TypeScript strict check: passed.
- ESLint: passed.
- Existing plus curriculum tests: 32 passed, 0 failed after prerequisite-cycle corrections.
- Production build: passed; 120 static Pages entries generated.
- Static metadata, canonical URLs, sitemap, asset paths, and lazy JS references: passed for all 120 entries.
- Production DOM navigation: existing laboratory, journey, and Learn routes passed. Textbook index and Chapter 1 pass in jsdom with native ESM and shimmed styles.
- Gzip budgets: entry JS 88,871 bytes of 90,000; entry CSS 4,647 bytes of 5,000; Explorer chunk 5,421 bytes of 16,000. Compared with the Phase III record (88.44 KB entry JS and 4.63 KB CSS), the entry changed by about +431 bytes JS and +17 bytes CSS. The Textbook UI is 11.58 KB gzip and the separately lazy-loaded curriculum catalog is 5.51 KB; its CSS is 2.49 KB. These chunks stay off the initial route.
- No real-browser visual or performance measurements are claimed in this milestone. Browser launch / local server access has not been verified in this environment.

## Next research milestones

1. Expand Chapters 5–18 into full researched transformer foundations, including numerical attention and the verified architecture examples.
2. Research and complete inference lifecycle, memory, hardware, kernel, quantization, and serving chapters, recording per-chapter sources and numerical checks.
3. Inspect pinned llama.cpp/ggml and vLLM source trees and publish only verified file paths, functions, and request call graphs.
4. Audit MLX and alternative engines; build tested capstone implementations.
5. Add an independently reviewed source-code walkthrough and practical project validation for each completed module.

Remaining owner action: review the local content milestone. Public deployment is intentionally pending approval.
