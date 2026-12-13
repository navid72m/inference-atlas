import { lessons, components } from "./course-index";
import { summaries as info, syncPage } from "./pages";
import {
  useEffect,
  useState,
  lazy,
  Suspense,
  useRef,
  Component,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Bookmark,
  Search,
  ChevronDown,
  Menu,
  X,
  FlaskConical,
  Pause,
  Play,
} from "lucide-react";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import { labs, chapters, refs } from "./content";
import { Mini, Silicon } from "./art";
import { Sources } from "./ui";
const Learn = lazy(() => import("./Learn"));
const Textbook = lazy(() => import("./textbook/Textbook"));
const Journey = lazy(() => import("./Journey")),
  Lab = lazy(() => import("./Lab")),
  Reading = lazy(() => import("./Reading"));
const terms: Record<string, string> = {
  Activation:
    "A value computed from the current input. A weight persists across inputs.",
  "Arithmetic intensity":
    "Operations per byte moved across a particular memory boundary.",
  Bandwidth: "Bytes transferred per second. A peak rating is an upper bound.",
  Batch: "A group of inputs processed together to share work or memory reads.",
  Context: "The sequence of positions available to the model.",
  Decode:
    "Generation phase that processes new positions using earlier context.",
  Embedding: "A learned row of numbers representing an input ID.",
  GGUF: "A container that describes tensors and model metadata.",
  GQA: "Grouped-query attention shares a key and value head among several query heads.",
  Kernel: "A computational routine targeting an execution device.",
  "KV cache":
    "Previously computed keys and values indexed by position and layer.",
  Logit: "A raw score before normalization into a probability.",
  MoE: "A mixture of experts routes each input to a subset of networks.",
  Prefill:
    "Processing the input prompt to build state and predict a continuation.",
  Quantization:
    "Encoding numbers with a more limited set of representable values.",
  RoPE: "Rotary position embeddings rotate coordinate pairs by position-dependent angles.",
  Softmax: "Normalized exponentials that sum to one.",
  Tensor: "A multidimensional array with shape and element type.",
  Token: "A vocabulary unit represented by an integer ID.",
  Weight: "A model parameter used to compute activations.",
};
function read(key: string) {
  try {
    return localStorage.getItem("inference-atlas:" + key);
  } catch {
    return null;
  }
}
const links = [
  ["Journey", "journey/1"],
  ["Learn", "learn/1"],
  ["Laboratories", "labs"],
  ["Engine Internals", "engine"],
  ["Case Studies", "cases"],
  ["Glossary", "glossary"],
  ["Textbook", "textbook"],
];
const all = [
  ...links.slice(2),
  ...lessons.map(([title], i) => [title, "learn/" + (i + 1)]),
  ...chapters.map((a, i) => [a[0], "journey/" + (i + 1)]),
  ...labs.map((a, i) => [a, "lab/" + i]),
];
function Home() {
  const [preview, show] = useState(2);
  const last = Number(read("lesson")),
    resume = lessons[last - 1] ? last : 1;
  const [offset, slide] = useState(0),
    progress = Math.min(11, Math.max(1, Number(read("progress")) || 1));
  const getSize = () =>
    innerWidth <= 700 ? 1 : innerWidth <= 870 ? 2 : innerWidth <= 1100 ? 3 : 4;
  const [size, resize] = useState(getSize);
  useEffect(() => {
    function update() {
      resize(getSize());
      slide((i) => Math.min(i, 11 - getSize()));
    }
    addEventListener("resize", update);
    return () => removeEventListener("resize", update);
  }, []);
  return (
    <main>
      <section className="hero">
        <div className="copy">
          <div className="eyebrow">An interactive field guide</div>
          <h1>
            Inference <em>Atlas</em>
          </h1>
          <h2>From tokens to silicon.</h2>
          <p>
            Learn how a transformer turns words into predictions. No machine
            learning background required.
          </p>
          <div className="actions">
            <a className="primary" href={"#learn/" + resume}>
              {read("lesson") ? "Resume" : "Start"} Learning <ArrowRight />
            </a>
            <a className="secondary" href="#lab/0">
              Explore the Architecture
            </a>
            <a href="#textbook">
              Open the Inference Engineering Textbook ↗
            </a>
            <a href="#labs">
              <FlaskConical />
              Engineering Laboratories
            </a>
          </div>
        </div>
        <div className="art">
          <Silicon />
        </div>
      </section>
      <section className="collection">
        <div className="buildPreview">
          <a href={"#learn/" + resume}>
            Learn Transformers — From Zero to Understanding ↗
          </a>
          <label>
            Preview your build · {preview} of 12 parts
            <input
              aria-label="Preview transformer construction"
              type="range"
              min="1"
              max="12"
              value={preview}
              onChange={(e) => show(+e.target.value)}
            />
          </label>
          <div>
            {components.slice(0, preview).map(([i, title]) => (
              <a key={i} href={"#learn/" + i}>
                {title}
              </a>
            ))}
          </div>
        </div>
        <div className="sectionhead">
          <h2>
            <a href={"#journey/" + progress}>Journey of a Token</a> of a Token
          </h2>
          <span className="mono">11 chapters</span>
          <div className="arrows">
            <button
              aria-label="Previous chapters"
              disabled={!offset}
              onClick={() => slide(offset - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label="Next chapters"
              disabled={offset >= 11 - size}
              onClick={() => slide(offset + 1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="rail" aria-live="polite">
          {chapters.slice(offset, offset + size).map((a, j) => (
            <a href={"#journey/" + (offset + j + 1)} key={a[0]}>
              <div className="mono">
                Chapter {String(offset + j + 1).padStart(2, "0")}{" "}
                <ArrowUpRight />
              </div>
              <Mini i={offset + j} />
              <h3>{a[0]}</h3>
            </a>
          ))}
        </div>
      </section>
      <Directory />
    </main>
  );
}
function Directory({ standalone = false }: { standalone?: boolean }) {
  const Item = standalone ? "h2" : "h3";
  const Heading = standalone ? "h1" : "h2";
  return (
    <section className="directory">
      <div className="eyebrow">Experiments</div>
      <Heading>Engineering laboratories</Heading>
      {labs.map((a, i) => (
        <a key={a} href={"#lab/" + i}>
          <span className="mono">0{i + 1}</span>
          <Item className="subheading">{a}</Item>
          <span>{info[i]}</span>
          <ArrowUpRight />
        </a>
      ))}
    </section>
  );
}
function Glossary() {
  const [q, set] = useState("");
  return (
    <main className="page">
      <h1>Glossary & references</h1>
      <input
        type="search"
        aria-label="Find term"
        placeholder="Find a term…"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {Object.entries(terms)
        .filter((x) => x.join(" ").toLowerCase().includes(q.toLowerCase()))
        .map(([a, b]) => (
          <p key={a}>
            <strong>{a}</strong> — {b}
          </p>
        ))}
      <h2>Primary sources</h2>
      <Sources names={Object.keys(refs)} />
    </main>
  );
}
class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <main className="page">
        <h2>This view couldn’t load.</h2>
        <button onClick={() => location.reload()}>Reload</button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const [hash, route] = useState(location.hash.slice(1)),
    [menu, open] = useState(""),
    [query, search] = useState(""),
    [marks, write] = useState<string[]>(
      () => read("saved")?.split(",").filter(Boolean) || [],
    ),
    [paused, pause] = useState(() =>
      read("paused")
        ? read("paused") === "1"
        : matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const [page, n] = hash.split("/"),
    dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    syncPage(hash);
  }, [hash]);
  function save(id: string) {
    const next = marks.includes(id)
      ? marks.filter((x) => x !== id)
      : marks.concat(id);
    write(next);
    try {
      localStorage.setItem("inference-atlas:saved", next.join(","));
    } catch {
      /* optional */
    }
  }
  useEffect(() => {
    function update() {
      route(location.hash.slice(1));
      open("");
      if (!location.hash.startsWith("#journey/")) window.scrollTo(0, 0);
    }
    function key(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        open("Search");
      }
    }
    addEventListener("hashchange", update);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("hashchange", update);
      removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle("paused", paused);
    document.body.classList.toggle("motion", !paused);
  }, [paused]);
  useEffect(() => {
    if (menu) {
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus();
    } else {
      dialog.current?.close();
      search("");
    }
  }, [menu]);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const o = new IntersectionObserver((entries) =>
      entries.forEach((e) =>
        e.target.classList.toggle("off", !e.isIntersecting),
      ),
    );
    const observe = () =>
      document.querySelectorAll(".chip").forEach((el) => o.observe(el));
    observe();
    const m = new MutationObserver(observe);
    m.observe(document.body, { subtree: true, childList: true });
    return () => {
      o.disconnect();
      m.disconnect();
    };
  }, [page]);
  const found =
    menu === "Menu"
      ? links
      : (menu === "Search" ? [...links.slice(0, 2), ...all] : all).filter(
          ([a, b]) =>
            menu === "Saved"
              ? marks.includes(b)
              : menu === "Laboratories"
                ? b.startsWith("lab/")
                : a.toLowerCase().includes(query.toLowerCase()),
        );
  function navLink(name: string, id: string) {
    const active =
      id === "labs"
        ? page === "lab" || page === "labs"
        : id.split("/")[0] === page;
    return (
      <a
        key={id}
        href={"#" + id}
        aria-current={active ? "location" : undefined}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey)
            return;
          open("");
          if (location.hash === "#" + id) window.scrollTo(0, 0);
        }}
      >
        {name}
      </a>
    );
  }
  return (
    <>
      <header className="siteHeader">
        <div className="nav">
          <a className="brand" href="#home">
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
              {[0, 7, 14]
                .map((i) => (
                  <path
                    key={i}
                    fill="currentColor"
                    opacity={1 - i * 0.027}
                    d={`M1 ${10 + i}l17 -9 17 9 -17 9Z`}
                    stroke="#090e12"
                    strokeWidth="1.6"
                  />
                ))
                .reverse()}
            </svg>
            Inference Atlas
          </a>
          <nav aria-label="Main navigation">
            {links.map(([name, id]) =>
              id === "labs" ? (
                <span className="labNav" key={id}>
                  {navLink(name, id)}
                  <button
                    aria-label="Choose a laboratory"
                    aria-haspopup="dialog"
                    aria-expanded={menu === name}
                    onClick={() => open(name)}
                  >
                    <ChevronDown size={14} />
                  </button>
                </span>
              ) : (
                navLink(name, id)
              ),
            )}
          </nav>
          <div className="utilities">
            <button
              aria-label="Search ⌘ K"
              aria-keyshortcuts="Meta+k Control+k"
              onClick={() => open("Search")}
            >
              <Search />
              <kbd>⌘ K</kbd>
            </button>
            <button aria-label="Bookmarks" onClick={() => open("Saved")}>
              <Bookmark />
            </button>
            <button
              aria-label={paused ? "Enable motion" : "Pause motion"}
              title={paused ? "Enable motion" : "Pause motion"}
              onClick={() => {
                pause(!paused);
                try {
                  localStorage.setItem(
                    "inference-atlas:paused",
                    paused ? "0" : "1",
                  );
                } catch {
                  /* optional */
                }
              }}
            >
              {paused ? <Play /> : <Pause />}
            </button>
            <button
              className="mobile"
              aria-label="Menu"
              onClick={() => open("Menu")}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
      <dialog
        aria-label={menu || "Atlas navigation"}
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === dialog.current) open("");
        }}
      >
        <div>
          <div className="sectionhead">
            <h2>{menu}</h2>
            <button onClick={() => open("")} aria-label="Close">
              <X />
            </button>
          </div>
          {menu === "Search" && (
            <input
              type="search"
              aria-label="Search atlas"
              placeholder="Search chapters, labs and terms"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          )}
          <div className="results">
            {found.map(([a, b]) =>
              menu === "Menu" ? (
                navLink(a, b)
              ) : (
                <a key={a + b} onClick={() => open("")} href={"#" + b}>
                  {a}
                  <ArrowUpRight />
                </a>
              ),
            )}
            {menu === "Search" &&
              query &&
              Object.entries(terms)
                .filter(([a]) => a.toLowerCase().includes(query.toLowerCase()))
                .map(([a, b]) => (
                  <p key={a}>
                    {a} · {b}
                  </p>
                ))}
            {!found.length && (
              <p>
                {menu === "Saved"
                  ? "Use the bookmark beside a chapter or lab to save it here."
                  : "No matching pages"}
              </p>
            )}
          </div>
        </div>
      </dialog>
      <Boundary key={page}>
        <Suspense fallback={<main className="page">Loading…</main>}>
          {page === "learn" && lessons[+n - 1] ? (
            <Learn
              key={n}
              id={+n}
              marked={marks.includes(hash)}
              bookmark={() => save(hash)}
              clearMarks={() => {
                const m = marks.filter((x) => !x.startsWith("learn/"));
                write(m);
                try {
                  localStorage.setItem("inference-atlas:saved", m.join(","));
                } catch {
                  /*optional*/
                }
              }}
            />
          ) : page === "journey" && chapters[+n - 1] ? (
            <Journey start={+n - 1} mark={marks} save={save} />
          ) : page === "labs" ? (
            <main>
              <Directory standalone />
            </main>
          ) : page === "lab" && labs[+n] ? (
            <main className={+n === 0 ? "page archPage" : "page"}>
              <div className="sectionhead">
                <a className="eyebrow" href="#labs">
                  Laboratory 0{+n + 1}
                </a>
                <button
                  aria-label="Bookmark lab"
                  aria-pressed={marks.includes(hash)}
                  onClick={() => save(hash)}
                >
                  <Bookmark />
                </button>
              </div>
              <h1>{labs[+n]}</h1>
              <Lab key={n} id={+n} />
            </main>
          ) : page === "glossary" ? (
            <Glossary />
          ) : page === "textbook" ? (
            <Textbook
              slug={n}
              marked={marks.includes(hash)}
              bookmark={() => save(hash)}
            />
          ) : ["engine", "cases"].includes(page) ? (
            <Reading engine={page === "engine"} />
          ) : (
            <Home />
          )}
        </Suspense>
      </Boundary>
      <footer>
        Inference Atlas <a href="#glossary">Glossary & references ↗</a>
      </footer>
    </>
  );
}
const entry = document.documentElement.dataset.route;
if (entry && entry !== "home")
  history.replaceState(
    null,
    "",
    "/inference-atlas/" + (location.hash || "#" + entry),
  );
createRoot(document.getElementById("root")!).render(<App />);
