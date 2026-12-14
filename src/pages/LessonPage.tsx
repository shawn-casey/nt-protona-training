import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import type { Box, Lesson, Step } from '../data/types';
import { PART_NAMES } from '../data/parts';
import SampleDrawing from '../components/SampleDrawing';
import { getProgress, markDone, saveStep } from '../lib/progress';
import { sameValue, wrongReason } from '../lib/check';

const FW = 1280;
const FH = 1024;
const MIN_SCALE = 0.9; // close-ups never go smaller than this, so Protona's labels stay readable
const MARGIN = 48; // keep this much of the frame around the target
const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

type Phase = 'start' | 'step' | 'end';

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Highlight the value inside the instruction, e.g. "Type the start diameter: 45." */
function Say({ step }: { step: Step }) {
  const v = step.value;
  if (!v || step.kind === 'click' || step.kind === 'look') return <p className="say">{step.say}</p>;
  const i = step.say.lastIndexOf(v);
  if (i < 0) return <p className="say">{step.say}</p>;
  return (
    <p className="say">
      {step.say.slice(0, i)}
      <span className="val">{v}</span>
      {step.say.slice(i + v.length) === '.' ? '' : step.say.slice(i + v.length)}
    </p>
  );
}

export default function LessonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const idx = LESSONS.findIndex((l) => l.id === id);
  const lesson: Lesson | undefined = LESSONS[idx];
  const next = idx >= 0 ? LESSONS[idx + 1] : undefined;
  const saved = useMemo(() => (lesson ? getProgress(lesson.id) : undefined), [lesson]);

  const [phase, setPhase] = useState<Phase>('start');
  const [i, setI] = useState(0);
  const [misses, setMisses] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const [whole, setWhole] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [typed, setTyped] = useState('');
  const [armed, setArmed] = useState(false);
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const origin = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // reset when the lesson changes
  useEffect(() => {
    setPhase('start');
    setI(0);
    origin.current = null;
    document.title = lesson ? `${lesson.num === 'Card' ? '' : `Lesson ${lesson.num}: `}${lesson.title} | Protona Training` : 'Protona Training';
  }, [lesson]);

  const step: Step | undefined = lesson?.steps[i];

  const goTo = useCallback(
    (n: number) => {
      if (!lesson) return;
      setMisses(0);
      setHint(null);
      setTyped('');
      setArmed(false);
      if (n >= lesson.steps.length) {
        markDone(lesson.id);
        setPhase('end');
        return;
      }
      setI(Math.max(0, n));
      setPhase('step');
      saveStep(lesson.id, Math.max(0, n));
    },
    [lesson],
  );

  const succeed = useCallback(() => goTo(i + 1), [goTo, i]);
  const miss = useCallback(() => {
    setMisses((m) => m + 1);
    setPulse((p) => p + 1);
  }, []);

  // --- stage geometry: a close-up that never upscales and moves only when it must
  const view = useMemo(() => {
    const W = Math.max(stage.w - 32, 200);
    const H = Math.max(stage.h - 32, 160);
    const fit = Math.min(W / FW, H / FH, 1);
    const box = phase === 'step' ? step?.box : undefined;
    const s = whole || !box ? fit : Math.min(1, Math.max(fit, MIN_SCALE));
    const vw = Math.min(W, FW * s);
    const vh = Math.min(H, FH * s);
    const cw = vw / s;
    const ch = vh / s;
    let ox = 0;
    let oy = 0;
    if (box && !whole) {
      const [bx, by, bw, bh] = box;
      const prev = origin.current;
      const fits = (x: number, y: number) => bx - MARGIN >= x && by - MARGIN >= y && bx + bw + MARGIN <= x + cw && by + bh + MARGIN <= y + ch;
      if (prev && fits(prev.x, prev.y)) {
        ox = prev.x;
        oy = prev.y;
      } else {
        ox = bx + bw / 2 - cw / 2;
        oy = by + bh / 2 - ch / 2;
      }
      ox = Math.min(Math.max(ox, 0), FW - cw);
      oy = Math.min(Math.max(oy, 0), FH - ch);
    }
    return { s, vw, vh, ox, oy };
  }, [stage.w, stage.h, step, phase, whole]);

  useEffect(() => {
    if (phase === 'step' && step?.box && !whole) origin.current = { x: view.ox, y: view.oy };
  }, [view, phase, step, whole]);

  // focus the typing box on type steps
  useEffect(() => {
    if (phase === 'step' && step?.kind === 'type') inputRef.current?.focus({ preventScroll: true });
  }, [phase, step, i]);

  const start = (from: number) => goTo(from);

  const toNative = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { nx: view.ox + (e.clientX - r.left) / view.s, ny: view.oy + (e.clientY - r.top) / view.s };
  };
  const inBox = (b: Box, nx: number, ny: number, tol = 6) => nx >= b[0] - tol && nx <= b[0] + b[2] + tol && ny >= b[1] - tol && ny <= b[1] + b[3] + tol;

  // drag steps: press on the source and release on the target, or click one and then the other
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'step' || step?.kind !== 'drag' || !step.box) return;
    const { nx, ny } = toNative(e);
    if (inBox(step.box, nx, ny)) {
      setArmed(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (armed && step.to && inBox(step.to, nx, ny)) {
      succeed();
    } else {
      setArmed(false);
      miss();
    }
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'step' || step?.kind !== 'drag' || !armed || !step.to) return;
    const { nx, ny } = toNative(e);
    if (inBox(step.to, nx, ny)) succeed();
  };

  const onStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (phase !== 'step' || !step?.box || step.kind === 'drag') return;
    if (step.kind === 'type') {
      inputRef.current?.focus();
      return;
    }
    const { nx, ny } = toNative(e);
    const inside = inBox(step.box, nx, ny);
    if (step.kind === 'look') {
      succeed();
      return;
    }
    if (inside) succeed();
    else miss();
  };

  const submitTyped = () => {
    if (!step?.value) return;
    if (sameValue(typed, step.value)) {
      succeed();
      return;
    }
    miss();
    setHint(wrongReason(typed, step.value) ?? step.hint ?? `Type ${step.value}.`);
  };

  const showMe = () => {
    if (step?.kind === 'type' && step.value) setTyped(step.value);
    succeed();
  };

  // keyboard: Enter / → move on where nothing needs doing; ← goes back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawing && e.key === 'Escape') {
        setDrawing(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (phase === 'start' && e.key === 'Enter') {
        e.preventDefault();
        start(saved && !saved.done && saved.step > 0 ? saved.step : 0);
      } else if (phase === 'step' && step && (step.kind === 'look' || step.kind === 'read') && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault();
        succeed();
      } else if (phase === 'step' && e.key === 'ArrowLeft' && i > 0) {
        e.preventDefault();
        goTo(i - 1);
      } else if (phase === 'end' && e.key === 'Enter' && next) {
        e.preventDefault();
        navigate(`/lesson/${next.id}`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!lesson) {
    return (
      <div className="wrap page-head">
        <h1>Lesson not found</h1>
        <p className="lead">
          <Link className="text-link" to="/lessons">See all lessons</Link>
        </p>
      </div>
    );
  }

  const total = lesson.steps.length;
  const resumeAt = saved && !saved.done && saved.step > 0 && saved.step < total ? saved.step : 0;
  const coverFrame = phase === 'end' ? lesson.partFrame : lesson.steps[0].frame;
  const frame = phase === 'step' && step ? step.frame : coverFrame;
  const isCard = !!lesson.card;
  const nextFrames = lesson.steps.slice(i + 1, i + 3).map((s) => s.frame).filter((n) => n > 0);
  const label = lesson.num === 'Card' ? 'Card' : `Lesson ${lesson.num}`;

  return (
    <div className="lesson-page">
      <div className="lesson-bar">
        <div className="lesson-bar-inner">
          <Link to="/lessons" aria-label="All lessons">
            <span aria-hidden="true">←</span> All lessons
          </Link>
          <div className="lesson-bar-title">
            {label}: {lesson.title}
          </div>
          <div className="lesson-bar-right">
            <span>{PART_NAMES[lesson.part]}</span>
            <Link to="/drawing" target="_blank">Sample drawing</Link>
          </div>
        </div>
      </div>

      <div className="player">
        <div className="stage" ref={stageRef}>
          {isCard ? (
            <div className="card-stage">
              <div className="card-sheet">
                <SampleDrawing highlight={phase === 'step' ? step?.dims : []} axes />
              </div>
            </div>
          ) : (
            stage.w > 0 && (
              <div
                className={`stage-view${phase === 'step' && step?.box && step.kind !== 'type' ? ' can-click' : ''}${step?.kind === 'drag' ? ' is-drag' : ''}`}
                style={{ width: view.vw, height: view.vh }}
                onClick={onStageClick}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
              >
                <img
                  key={frame}
                  className="stage-img"
                  src={frameSrc(frame)}
                  alt={phase === 'step' && step ? `Protona screen: ${step.where ?? step.say}` : `Protona screen for ${lesson.title}`}
                  width={FW}
                  height={FH}
                  draggable={false}
                  style={{ width: FW * view.s, height: FH * view.s, transform: `translate(${-view.ox * view.s}px, ${-view.oy * view.s}px)` }}
                />
                {phase === 'step' && step?.box && <Spot key={`${i}-${pulse}`} box={step.box} target={step.kind === 'drag' ? step.to : undefined} armed={armed} view={view} pulse={pulse > 0} size={{ w: view.vw, h: view.vh }} />}
                {phase === 'step' && step?.kind === 'type' && step.box && (
                  <TypeField
                    ref={inputRef}
                    box={step.box}
                    view={view}
                    value={typed}
                    onChange={(v) => {
                      setTyped(v);
                      setHint(null);
                    }}
                    onSubmit={submitTyped}
                    label={step.say}
                  />
                )}
                {phase !== 'step' && <div className="dim-all" />}
                {nextFrames.map((n) => (
                  <img key={`pre-${n}`} className="stage-preload" src={frameSrc(n)} alt="" aria-hidden="true" />
                ))}
              </div>
            )
          )}

          {!isCard && phase === 'step' && (
            <div className="stage-tools">
              <button type="button" className="stage-tool" aria-pressed={whole} onClick={() => setWhole((w) => !w)}>
                {whole ? 'Close-up' : 'Whole screen'}
              </button>
              <button type="button" className="stage-tool" aria-pressed={drawing} onClick={() => setDrawing((d) => !d)}>
                Drawing
              </button>
            </div>
          )}
          {drawing && (
            <div className="drawing-over" onClick={() => setDrawing(false)}>
              <div className="drawing-over-card" onClick={(e) => e.stopPropagation()}>
                <header>
                  <h3>Sample drawing</h3>
                  <button type="button" className="btn btn-quiet btn-sm" onClick={() => setDrawing(false)}>
                    Close
                  </button>
                </header>
                <SampleDrawing highlight={step?.dims} />
              </div>
            </div>
          )}
        </div>

        <aside className="panel" aria-live="polite">
          {phase === 'start' && (
            <>
              <div className="panel-body">
                <p className="panel-meta">
                  {PART_NAMES[lesson.part]} · {label}
                </p>
                <h1 className="end-title">{lesson.title}</h1>
                <p className="where">{lesson.goal}</p>
                <p className="source">
                  {total} steps.{' '}
                  {isCard
                    ? 'Read each card, then click Next.'
                    : 'Click the green box on the screen, or type the number it asks for. Show me is always there.'}
                </p>
              </div>
              <div className="panel-foot">
                {resumeAt > 0 ? (
                  <>
                    <button type="button" className="btn btn-quiet" onClick={() => start(0)}>
                      Start over
                    </button>
                    <span className="spacer" />
                    <button type="button" className="btn btn-primary" onClick={() => start(resumeAt)}>
                      Pick up at step {resumeAt + 1}
                    </button>
                  </>
                ) : (
                  <>
                    <span className="spacer" />
                    <button type="button" className="btn btn-primary" onClick={() => start(0)} autoFocus>
                      Start
                    </button>
                  </>
                )}
              </div>
            </>
          )}

          {phase === 'step' && step && (
            <>
              <div className="panel-body">
                <div>
                  <div className="panel-count">
                    <span>
                      Step {i + 1} of {total}
                    </span>
                  </div>
                  <div className="bar" aria-hidden="true">
                    <span style={{ width: `${((i + 1) / total) * 100}%` }} />
                  </div>
                </div>
                <Say step={step} />
                {step.where && step.kind !== 'read' && <p className="where">{step.where}</p>}
                {step.kind === 'read' && step.where && <p className="where" style={{ fontSize: 17 }}>{step.where}</p>}
                {step.source && (step.kind === 'type' || step.kind === 'fill') && <p className="source">{step.source}</p>}
                {hint && <p className="hint" role="status">{hint}</p>}
                {step.good && (
                  <div className="good">
                    <strong>Good to know</strong>
                    {step.good}
                  </div>
                )}
                {step.unconfirmed && <p className="unconfirmed">Unconfirmed: this explanation is still being checked with Nakamura-Tome.</p>}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => goTo(i - 1)} disabled={i === 0}>
                  Back
                </button>
                <span className="spacer" />
                {step.kind === 'look' || step.kind === 'read' ? (
                  <button type="button" className="btn btn-primary" onClick={succeed} autoFocus>
                    Next
                  </button>
                ) : (
                  <button type="button" className={`btn ${misses >= 2 ? 'btn-primary' : 'btn-secondary'}`} onClick={showMe}>
                    Show me
                  </button>
                )}
              </div>
            </>
          )}

          {phase === 'end' && (
            <>
              <div className="panel-body">
                <p className="panel-meta">
                  {label} done
                </p>
                <h1 className="end-title">{lesson.title}</h1>
                <ul className="recap">
                  {lesson.recap.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {next && (
                  <p className="where">
                    Next: <strong>{next.num === 'Card' ? '' : `${next.num}. `}{next.title}</strong>
                  </p>
                )}
                {!next && <p className="where">That was the last lesson. The whole part is programmed and balanced.</p>}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => start(0)}>
                  Do it again
                </button>
                <span className="spacer" />
                {next ? (
                  <button type="button" className="btn btn-primary" onClick={() => navigate(`/lesson/${next.id}`)} autoFocus>
                    Next lesson
                  </button>
                ) : (
                  <Link to="/lessons" className="btn btn-primary">
                    All lessons
                  </Link>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}

interface View {
  s: number;
  ox: number;
  oy: number;
}

function Spot({ box, target, armed, view, pulse, size }: { box: Box; target?: Box; armed?: boolean; view: View; pulse: boolean; size: { w: number; h: number } }) {
  const pad = 3;
  const rect = (b: Box) => ({
    x: (b[0] - view.ox) * view.s - pad,
    y: (b[1] - view.oy) * view.s - pad,
    w: b[2] * view.s + pad * 2,
    h: b[3] * view.s + pad * 2,
  });
  const a = rect(box);
  const t = target ? rect(target) : null;
  const hole = (r: { x: number; y: number; w: number; h: number }) => ` M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`;
  return (
    <>
      <svg className="dim-svg" width={size.w} height={size.h} aria-hidden="true">
        <path fillRule="evenodd" d={`M0 0H${size.w}V${size.h}H0Z${hole(a)}${t ? hole(t) : ''}`} />
      </svg>
      <div className={`spot${pulse ? ' pulse' : ''}`} style={{ left: a.x, top: a.y, width: a.w, height: a.h }} />
      {t && <div className={`spot spot-target${armed ? ' armed' : ''}`} style={{ left: t.x, top: t.y, width: t.w, height: t.h }} />}
    </>
  );
}

interface TypeFieldProps {
  box: Box;
  view: View;
  value: string;
  label: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  ref: Ref<HTMLInputElement>;
}

function TypeField({ box, view, value, label, onChange, onSubmit, ref }: TypeFieldProps) {
  const [bx, by, bw, bh] = box;
  const inset = 3;
  return (
    <input
      ref={ref}
      className="field-input"
      aria-label={label}
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      value={value}
      placeholder="Type here"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e: ReactKeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          onSubmit();
        }
      }}
      style={{
        left: (bx - view.ox) * view.s + inset,
        top: (by - view.oy) * view.s + inset,
        width: bw * view.s - inset * 2,
        height: bh * view.s - inset * 2,
        fontSize: Math.max(13, 16 * view.s),
      }}
    />
  );
}
