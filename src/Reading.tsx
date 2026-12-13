import { useState } from "react";
import { llama, refs } from "./content";
import { Tabs, Stats, fmt, useControls } from "./ui";
import { amdahl } from "./math";
import { Memory, Quant, Performance } from "./Lab";
const simple = llama + "examples/simple/simple.cpp#L",
  gg = llama + "ggml/include/ggml.h#L",
  ctx = llama + "src/llama-context.cpp#L";
const paths = [
  [
    "Model loading",
    "model = load(path, options)",
    "GGUF / loader / model",
    "Read the tensor directory before deciding where to put data. Follow model_params into llama_model_load_from_file.",
    simple + 83,
  ],
  [
    "Tensor representation",
    "address = base + i * stride",
    "Buffer / byte stride / element",
    "For scalar data, shape tells you how many elements exist. Byte strides tell you how to walk a view. For packed weights, the innermost stride can describe an entire block.",
    gg + 549,
  ],
  [
    "Memory allocation",
    "x = tensor(arena, type, shape)",
    "Arena / allocation / tensor",
    "The header example allocates tensors inside context memory. Modern backend-managed graphs can separate tensor metadata from buffer allocation.",
    gg + 42,
  ],
  [
    "Graph construction",
    "graph.expand(output)",
    "Inputs / dependencies / output",
    "Starting from a result, collect the operations that produce it. Graph construction records work before evaluation.",
    gg + 61,
  ],
  [
    "Tokenization",
    "ids = encode(vocab, prompt)",
    "Bytes / vocabulary / IDs",
    "The example queries the required size before filling a vector. A negative result can encode required capacity.",
    simple + 93,
  ],
  [
    "Attention",
    "weights = softmax(mask(Q @ K.T * scale))",
    "Q and K / scores / weighted V",
    "Transformers v4.49.0 eager attention repeats KV groups as needed, scales dot products and adds a mask before softmax. Inspect the eager path separately from fused backends.",
    refs["Transformers · v4.49.0"] + "#L201",
  ],
  [
    "KV cache",
    "cache = model.create_memory()",
    "Model / context / cache",
    "Trace the context initialization into its cache object. A context holds mutable state for inference.",
    ctx + 163,
  ],
  [
    "Quantized products",
    "y += scale * dot(code - 8, x)",
    "Packed Q4_0 / signed values / sum",
    "Inspect the Q4_0 decoder. The lower and upper nibbles address separate halves of a block. The pseudocode illustrates a floating activation dot product. Optimized kernels can use different accumulation paths.",
    llama + "ggml/src/ggml-quants.c#L239",
  ],
  [
    "Backend selection",
    "backend = init(device)",
    "Devices / backend / buffers",
    "The context initializes device backends. Kernel support and buffer placement constrain how the graph is partitioned.",
    ctx + 112,
  ],
  [
    "GPU execution",
    "copy_async(host, device); wait(stream)",
    "Host / CUDA stream / device",
    "The CUDA tensor setter enqueues a copy then synchronizes its stream. An async API alone does not guarantee overlap.",
    llama + "ggml/src/ggml-cuda/ggml-cuda.cu#L538",
  ],
  [
    "Sampling",
    "id = sample(scores[-1])",
    "Last position / sampler / ID",
    "This example sets up a greedy sampler. The sampling call uses the final output row.",
    simple + 156,
  ],
  [
    "Generation",
    "batch = [id]",
    "Prediction / one-token batch / decode",
    "After emitting text, the next call uses a batch containing the chosen ID. Context carries earlier state across calls.",
    simple + 173,
  ],
];
function Engine() {
  const [i, set] = useState(0),
    [status, report] = useState(""),
    a = paths[i];
  return (
    <>
      <h1>Engine internals</h1>
      <p>
        Source reading guide · llama.cpp and bundled ggml b5046, plus
        Transformers v4.49.0 for attention. Select a line of original pseudocode
        to follow its data and open the upstream implementation.
      </p>
      <div className="trio">
        <div className="listing">
          {paths.map(([title, code], j) => (
            <button
              key={title}
              aria-pressed={j === i}
              onClick={() => {
                set(j);
                report("");
              }}
            >
              {j + 1} · {title}
              <code>{code}</code>
            </button>
          ))}
        </div>
        <div className="stack" style={{ alignContent: "center" }}>
          {a[2].split(" / ").map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
        <div>
          <h2>{a[0]}</h2>
          <p>{a[3]}</p>
          <a className="link" href={a[4]} target="_blank" rel="noreferrer">
            Open source ↗
          </a>
          <div className="tabs">
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(a[1]);
                  report("Copied");
                } catch {
                  report("Select the line to copy manually");
                }
              }}
            >
              Copy pseudocode
            </button>
          </div>
          <small role="status">{status}</small>
        </div>
      </div>
    </>
  );
}
function Amdahl() {
  const { v, s } = useControls({ p: 10, s: 4 });
  return (
    <>
      {s("p", "Optimized fraction %", 100, 0)}
      {s("s", "Local speedup", 50, 1, 0.5)}
      <code>
        1 / ((1 − {v.p / 100}) + {v.p / 100} / {v.s})
      </code>
      <Stats
        data={{
          "Overall speedup": fmt(amdahl(v.p / 100, v.s)) + "×",
          "Remaining time": fmt(100 / amdahl(v.p / 100, v.s)) + "%",
        }}
      />
    </>
  );
}
function Import() {
  const [raw, change] = useState(""),
    [err, error] = useState("");
  let data: Record<string, { samples: number[]; unit: string }> = {};
  let message = "";
  if (raw)
    try {
      const obj = JSON.parse(raw);
      if (!Array.isArray(obj) || !obj.length) throw Error();
      const groups = new Map<string, { samples: number[]; unit: string }>();
      for (const { label, unit, samples } of obj) {
        if (
          typeof label !== "string" ||
          !label.trim() ||
          groups.has(label) ||
          !["tok/s", "ms"].includes(unit) ||
          !Array.isArray(samples) ||
          samples.length < 2 ||
          !samples.every((x) => Number.isFinite(x) && x > 0)
        )
          throw Error();
        groups.set(label, { unit, samples: samples.sort((a, b) => a - b) });
      }
      data = Object.fromEntries(groups);
    } catch {
      message =
        "Expected a JSON array with unique labels, ms or tok/s units and at least two positive samples each.";
    }
  return (
    <>
      <p>
        Record model hash, engine revision, backend, threads, context, batch,
        power state and warm-up. Separate prompt throughput from decode speed.
        Profile a stable baseline. Change one suspected bottleneck, alternate
        run order and repeat. Check the spread before attributing a shift to the
        change.
      </p>
      <p>
        Import local JSON or paste converted measurements. Format example only
      </p>
      <pre>{'[{"label":"decode A","unit":"tok/s","samples":[1,2,3]}]'}</pre>
      <input
        type="file"
        accept=".json"
        aria-label="Load benchmark JSON"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            if (file.size > 1000000) throw Error();
            change(await file.text());
            error("");
          } catch {
            error("Use a readable JSON file under 1 MB");
          }
        }}
      />
      <textarea
        aria-label="Benchmark JSON"
        rows={5}
        value={raw}
        onChange={(e) => {
          change(e.target.value);
          error("");
        }}
      />
      <p role="status">{err || message}</p>
      {Object.entries(data).map(([label, { samples, unit }]) => {
        const n = samples.length;
        return (
          <div key={label}>
            <h3>
              {label} · {unit}
            </h3>
            <Stats
              data={{
                Runs: n,
                Minimum: samples[0],
                Median:
                  (samples[Math.floor(n / 2)] + samples[Math.ceil(n / 2) - 1]) /
                  2,
                Maximum: samples[n - 1],
              }}
            />
          </div>
        );
      })}
      <small>
        Range describes observed variability. It is not a confidence interval.
      </small>
    </>
  );
}
const cases = [
  "16 GB MacBook",
  "mmap vs reads",
  "Long context",
  "4-bit limits",
  "Amdahl’s law",
  "Regressions",
];
export default function Reading({ engine }: { engine: boolean }) {
  const [i, set] = useState(0);
  return (
    <main className="page">
      {engine ? (
        <Engine />
      ) : (
        <>
          <h1>Engineering case studies</h1>
          <Tabs items={cases} i={i} set={set} />
          <p>
            {
              [
                "Budget a hypothetical 16 GB unified pool. Increase the 13B model to 30B at the same precision. How much remains after system reserve?",
                "Hold locality constant while switching read paths. If both miss equally, what evidence would you need about page faults and read-ahead?",
                "Double prompt length and compare peak KV. Dense causal attention also visits T(T+1)/2 pairs per head during prefill, beyond the projection model below.",
                "Compare FP16 with INT4 at block length eight. Four bytes of scale for four bytes of codes already halves the nominal compression ratio.",
                "Suppose the kernel under study takes 10% of wall time. Even an extraordinary local improvement leaves 90% untouched.",
                "A slower run is a clue. Start by checking whether the difference survives repeated measurement.",
              ][i]
            }
          </p>
          {
            <div key={i}>
              {
                [
                  <Memory />,
                  <Memory initial={1} />,
                  <Performance />,
                  <Quant />,
                  <Amdahl />,
                  <Import />,
                ][i]
              }
            </div>
          }
        </>
      )}
    </main>
  );
}
