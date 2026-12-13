import { useEffect, useState, useRef } from "react";
import {
  Bookmark,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  List,
} from "lucide-react";
import { lessons, components } from "./course-index";
import { course } from "./lessons";
import { Sources, Tabs } from "./ui";
import Demo from "./LessonDemo";
import "./learn.css";
const prefix = "inference-atlas:";
function read(key: string, max = 100) {
  try {
    const x = Number(localStorage.getItem(prefix + key));
    return Number.isInteger(x) && x >= 0 && x <= max ? x : 0;
  } catch {
    return 0;
  }
}
function store(key: string, v: number) {
  try {
    localStorage.setItem(prefix + key, String(v));
  } catch {
    /* Session only */
  }
}
const groups: Record<number, string> = {
  1: "Foundations",
  7: "Finding context",
  14: "Building a block",
  19: "Generating text",
  21: "Inference engineering",
};
const refs: Record<number, string> = {
  10: "FlashAttention",
  12: "GQA",
  13: "RoFormer",
  14: "GLU variants",
  22: "PagedAttention",
  23: "MLX",
};
export default function Learn({
  id,
  marked,
  bookmark,
  clearMarks,
}: {
  id: number;
  marked: boolean;
  bookmark: () => void;
  clearMarks: () => void;
}) {
  const [title, goal] = lessons[id - 1],
    [
      problem,
      steps,
      math,
      engineering,
      question,
      right,
      wrong,
      hint,
      summary,
      link,
    ] = course[id - 1];
  const end = id === 17 ? 7 : steps.length - 1;
  const [step, seek] = useState(() => read("step" + id, end)),
    [playing, play] = useState(false),
    [speed, rate] = useState(1),
    [full, expand] = useState(false),
    [mode, switchMode] = useState(() => read("level", 2)),
    [open, outline] = useState(() =>
      innerWidth > 960 ? !read("closed") : false,
    ),
    [preview, show] = useState(false),
    [done, finish] = useState(() =>
      lessons.map((_, i) => !!read("done" + (i + 1))),
    ),
    [answer, pick] = useState(() => read("answer" + id, 2)),
    [attempts, count] = useState(() => read("tries" + id, 1e6)),
    [reset, confirmReset] = useState(false),
    [version, restart] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = document.querySelector(".learn aside");
    const active = list?.querySelector<HTMLAnchorElement>("a[aria-current]");
    if (list && active)
      list.scrollTop = Math.max(0, active.offsetTop - list.clientHeight / 3);
  }, [open]);
  useEffect(() => {
    if (!full) return;
    const other = document.querySelectorAll<HTMLElement>(
      "header,footer,.courseTop,.learn aside,.learn article > :not(.lessonStage)",
    );
    other.forEach((el) => (el.inert = true));
    return () => other.forEach((el) => (el.inert = false));
  }, [full, preview]);
  function move(to: number) {
    play(false);
    seek(Math.max(0, Math.min(end, to)));
  }
  useEffect(() => {
    store("lesson", id);
    store("step" + id, step);
    store("level", mode);
  }, [id, step, mode]);
  useEffect(() => {
    if (!playing) return;
    if (step === end) {
      play(false);
      return;
    }
    const t = setTimeout(() => seek(step + 1), 5500 / speed);
    return () => clearTimeout(t);
  }, [step, playing, speed, end]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        (e.target as HTMLElement)?.closest?.(
          "input,textarea,select,button,a,summary,[role=button]",
        )
      )
        return;
      if (e.key === "ArrowRight") move(step + 1);
      else if (e.key === "ArrowLeft") move(step - 1);
      else if (e.key === " ") {
        e.preventDefault();
        toggle();
      }
    }
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [playing, step, end]);
  useEffect(() => {
    function stop() {
      if (document.hidden) play(false);
    }
    document.addEventListener("visibilitychange", stop);
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver((es) => {
            if (!es[0].isIntersecting) play(false);
          })
        : null;
    if (stage.current) observer?.observe(stage.current);
    return () => {
      document.removeEventListener("visibilitychange", stop);
      observer?.disconnect();
    };
  }, []);
  function toggle() {
    if (step === end) seek(0);
    play(!playing);
  }
  function complete() {
    store("done" + id, 1);
    finish(done.map((d, i) => d || i === id - 1));
  }
  function clear() {
    for (let i = 1; i <= lessons.length; i++)
      for (const k of ["step", "done", "answer", "tries"]) store(k + i, 0);
    store("level", 0);
    store("lesson", 1);
    clearMarks();
    finish(done.map(() => false));
    move(0);
    pick(0);
    count(0);
    switchMode(0);
    show(false);
    confirmReset(false);
    restart(version + 1);
    location.hash = "learn/1";
    window.scrollTo(0, 0);
  }
  const countDone = done.filter(Boolean).length;
  const map = components.filter(([n]) => preview || done[n - 1]);
  const caption =
    id === 17
      ? steps[step === 0 ? 0 : step <= 3 ? 1 : step <= 6 ? 2 : 3]
      : steps[step];
  return (
    <main className={"learn" + (open ? " outlined" : "")}>
      <div className="courseTop">
        <button
          onClick={() => {
            outline(!open);
            store("closed", Number(open));
          }}
          aria-expanded={open}
        >
          <List />
          Outline
        </button>
        <span>Learn Transformers — From Zero to Understanding</span>
        <small>{countDone} / 23 complete</small>
        <button
          aria-label="Bookmark lesson"
          aria-pressed={marked}
          onClick={bookmark}
        >
          <Bookmark />
        </button>
      </div>
      {open && (
        <aside aria-label="Course outline">
          {lessons.map(([t], i) => (
            <div key={t}>
              {groups[i + 1] && <div className="mono">{groups[i + 1]}</div>}
              <a
                href={"#learn/" + (i + 1)}
                aria-current={id === i + 1 ? "step" : undefined}
              >
                <span>{done[i] ? "✓" : String(i + 1).padStart(2, "0")}</span>
                {t}
              </a>
            </div>
          ))}
          <button onClick={() => confirmReset(!reset)}>
            {reset ? "Cancel" : "Reset learning progress"}
          </button>
          {reset && (
            <button onClick={clear}>
              Erase course progress and lesson bookmarks
            </button>
          )}
        </aside>
      )}
      <article>
        <div className="eyebrow">
          Guided learning · Lesson {String(id).padStart(2, "0")} / 23
        </div>
        <h1>{title}</h1>
        <p>{goal}</p>
        <div className="learnMap">
          <strong>Your Transformer</strong>
          <svg
            width="104"
            height="30"
            viewBox="0 0 104 30"
            role="img"
            aria-label={
              components.filter(([n]) => done[n - 1]).length +
              " of 12 parts built"
            }
          >
            {components.map(([n], i) => (
              <path
                key={n}
                d={`M${3 + 8 * i} 7l6 -4v20l-6 4Z`}
                stroke={done[n - 1] ? "#65ebd4" : "#476069"}
                fill={done[n - 1] ? "#2c8279" : preview ? "#305163" : "none"}
              />
            ))}
          </svg>
          {map.length ? (
            map.map(([n, label]) => (
              <a
                key={n}
                href={"#learn/" + n}
                className={done[n - 1] ? "built" : ""}
              >
                {done[n - 1] ? "✓ " : ""}
                {label}
              </a>
            ))
          ) : (
            <small>Complete lesson 2 to place your first part.</small>
          )}
          <button aria-pressed={preview} onClick={() => show(!preview)}>
            {preview ? "My build" : "Preview all"}
          </button>
        </div>
        <div
          className={"lessonStage" + (full ? " immersive" : "")}
          ref={stage}
          role="region"
          aria-label="Interactive lesson"
        >
          <div className="lessonTools">
            <Tabs
              items={["Intuition", "Mathematics", "Engineering"]}
              i={mode}
              set={switchMode}
            />
            <button
              aria-label={full ? "Exit full screen" : "Full screen"}
              onClick={() => expand(!full)}
            >
              {full ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
          <h2>{problem}</h2>
          <p aria-live="polite">{caption}</p>
          <div
            className="demo"
            onPointerDown={() => play(false)}
            onKeyDown={() => play(false)}
          >
            <Demo key={version} id={id} step={step} move={move} />
          </div>
          {mode > 0 && (
            <div className="extraNote">
              {mode === 1 ? math : engineering}
              {mode === 2 && (
                <>
                  <Sources names={[refs[id] || "Transformers · v4.49.0"]} />
                  <a href={"#" + link}>Open related experiment ↗</a>
                </>
              )}
            </div>
          )}
          <div className="lessonControls">
            <button
              aria-label="Replay"
              title="Replay"
              onClick={() => {
                restart(version + 1);
                seek(0);
                play(true);
              }}
            >
              <RotateCcw />
            </button>
            <button
              aria-label="Previous step"
              disabled={!step}
              onClick={() => move(step - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              aria-label={playing ? "Pause" : "Auto play"}
              onClick={toggle}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <select
              aria-label="Playback speed"
              value={speed}
              onChange={(e) => rate(+e.target.value)}
            >
              {[0.5, 1, 1.5, 2].map((x) => (
                <option key={x} value={x}>
                  {x}×
                </option>
              ))}
            </select>
            <span className="mono">
              {step + 1} / {end + 1}
            </span>
            <button
              className="primary"
              onClick={() => {
                if (step < end) move(step + 1);
                else {
                  expand(false);
                  requestAnimationFrame(() =>
                    document.getElementById("check")?.focus(),
                  );
                }
              }}
            >
              {step < end ? "Next step" : "Check understanding"}
              <ArrowRight />
            </button>
          </div>
          <div className="stepLine">
            {Array.from({ length: end + 1 }, (_, i) => (
              <button
                aria-label={"Step " + (i + 1)}
                aria-current={step === i ? "step" : undefined}
                key={i}
                onClick={() => move(i)}
                className={step >= i ? "passed" : ""}
              />
            ))}
          </div>
        </div>
        <section id="check" tabIndex={-1}>
          <div className="eyebrow">Try it · unlimited attempts</div>
          <h2>{question}</h2>
          <div className="tabs">
            {(id % 3 === 1 ? [right, wrong] : [wrong, right]).map((x) => (
              <button
                key={x}
                aria-pressed={answer === (x === right ? 1 : 2)}
                onClick={() => {
                  const a = x === right ? 1 : 2;
                  pick(a);
                  store("answer" + id, a);
                  count(attempts + 1);
                  store("tries" + id, attempts + 1);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <p role="status">
            {answer === 1
              ? "Exactly. " + summary
              : answer === 2
                ? "Try again. " + hint + (attempts > 1 ? " " + summary : "")
                : ""}
          </p>
          <details>
            <summary>Recap &amp; place in the model</summary>
            <p>
              {summary} {place[id - 1]}
            </p>
          </details>
          {!done[id - 1] ? (
            <button className="primary" onClick={complete}>
              Complete lesson
            </button>
          ) : (
            <strong>✓ Lesson complete</strong>
          )}
        </section>
        {id < 23 && <p>Up next · {course[id][0]}</p>}
        <div className="lessonTools">
          {id > 1 && <a href={"#learn/" + (id - 1)}>← Previous lesson</a>}
          <a
            className="secondary"
            href={id < 23 ? "#learn/" + (id + 1) : "#labs"}
          >
            {lessons[id]?.[0] || "Engineering Laboratories"} →
          </a>
        </div>
        <small>← → to step · Space to play · Esc to exit full screen</small>
        <div className="tabs">
          <a href="#lab/0">Explore the Architecture ↗</a>
          <a href="#labs">Engineering Laboratories ↗</a>
        </div>
      </article>
    </main>
  );
}
const place = [
  "This is the task our whole model solves.",
  "This is the entrance to the model.",
  "Each piece will get its own vector.",
  "A table will hold all the starting rows.",
  "These transformations will appear throughout the model.",
  "Lookup follows tokenization.",
  "The starting rows need a way to exchange clues.",
  "This is our first connection between rows.",
  "These projections prepare the inputs to attention.",
  "The mix becomes one new row per position.",
  "The mask works just before softmax.",
  "The joined heads finish the mixing step.",
  "Rotate queries and keys just before comparing them.",
  "This follows the attention update.",
  "Both major transformations have bypasses.",
  "Normalize a copy before each transformation.",
  "We can now repeat this entire unit.",
  "The last row feeds the output table.",
  "The scores feed the selection rule.",
  "The chosen piece returns to the input.",
  "Both phases use the same layers.",
  "Each attention layer keeps its own entries.",
  "Hardware executes all the parts you assembled.",
];
