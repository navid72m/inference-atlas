import { chapters, labs } from "./content.ts";
export const base = "https://navid72m.github.io/inference-atlas/";
export const pages: Record<string, { title: string; description: string }> = {
  home: {
    title:
      "Inference Atlas — The Interactive Visual Guide to LLM Inference Engineering",
    description:
      "Explore how large language models run on real hardware through interactive visualizations, mathematical simulations, and hands-on engineering laboratories. From tokens to silicon.",
  },
  labs: {
    title: "Engineering laboratories",
    description:
      "Experiment with transformer architecture, memory, attention, scheduling, kernels and performance.",
  },
  cases: {
    title: "Engineering case studies",
    description:
      "Investigate memory pressure, long contexts, quantization, Amdahl’s law and inference regressions.",
  },
  engine: {
    title: "Engine internals",
    description:
      "Follow the path from model loading to sampling through versioned llama.cpp and Transformers code.",
  },
  glossary: {
    title: "Glossary and references",
    description:
      "Look up inference terminology and explore original research, technical documentation and implementation references.",
  },
  textbook: {
    title: "Interactive Inference Engineering Textbook",
    description:
      "A researched curriculum from transformer foundations to inference engineering and engine internals.",
  },
  "textbook/glossary": {
    title: "Technical glossary · Inference Atlas",
    description:
      "Search definitions for tokens, tensors, attention, KV cache, quantization, kernels, memory, and inference performance.",
  },
};
import { lessons } from "./course-index.ts";
lessons.forEach(
  ([title, description], i) =>
    (pages["learn/" + (i + 1)] = { title, description }),
);
export const summaries = [
  "Follow a token from a decoder block to a single byte.",
  "Budget a working set and replay storage reads.",
  "Watch rounding error propagate through a dot product.",
  "Compare dense and online softmax, tile by tile.",
  "Follow a tile through processors and memory.",
  "Find the crossover between bandwidth and compute.",
  "Step through a matrix product and inspect partial sums.",
  "Compare queues on the same stream of requests.",
  "Trade draft cost against acceptance.",
];
labs.forEach(
  (title, i) => (pages["lab/" + i] = { title, description: summaries[i] }),
);
chapters.forEach(
  ([title, description], i) =>
    (pages["journey/" + (i + 1)] = { title, description }),
);
export function metadata(id: string) {
  const key = Object.hasOwn(pages, id) ? id : "home";
  const page = pages[key];
  return {
    title: page.title + (key === "home" ? "" : " · Inference Atlas"),
    description: page.description,
    url: base +
      (key === "home"
        ? ""
        : key === "textbook"
          ? "textbook/"
          : key.startsWith("textbook/")
            ? key + "/"
            : key + "/"),
  };
}
export function syncPage(id: string) {
  if (id.startsWith("textbook/") && !Object.hasOwn(pages, id)) {
    const slug = id.slice("textbook/".length);
    void import("./textbook/catalog").then(({ chapterCatalog }) => {
      const chapter = chapterCatalog.find((item) => item.id === slug);
      if (!chapter || location.hash.slice(1) !== id) return;
      pages[id] = {
        title: chapter.title,
        description: chapter.objectives.join(" "),
      };
      syncPage(id);
    });
    return;
  }
  const { title, description, url } = metadata(id);
  document.title = title;
  document.querySelector('link[rel="canonical"]')?.setAttribute("href", url);
  for (const [key, value] of Object.entries({ title, description, url })) {
    document
      .querySelectorAll(
        'meta[property="og:' +
          key +
          '"],meta[name="twitter:' +
          key +
          '"],meta[name="' +
          key +
          '"]',
      )
      .forEach((el) => el.setAttribute("content", value));
  }
}
