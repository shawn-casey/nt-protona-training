import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LESSONS } from '../data/lessons';
import type { Box, Lesson, Step } from '../data/types';
import SampleDrawing from '../components/SampleDrawing';
import DrawingPanel from '../components/DrawingPanel';
import { drawingOpen, getProgress, markDone, saveStep, setDrawingOpen, setTipSeen, tipSeen } from '../lib/progress';
import { sameValue, wrongReason } from '../lib/check';

const FW = 1280;
const FH = 1024;
const MIN_SCALE = 0.9; // close-ups never go smaller than this, so Protona's labels stay readable
const MARGIN = 48;
const LABEL_GAP = 15; // number boxes include the field's floating label: the typing area starts below it // keep this much of the frame around the target
const frameSrc = (n: number) => `${import.meta.env.BASE_URL}frames/f${String(n).padStart(3, '0')}.webp`;

type Phase = 'step' | 'end';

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

  const [phase, setPhase] = useState<Phase>('step');
  const [i, setI] = useState(0);
  const [resumedAt, setResumedAt] = useState(0);
  const [, setMisses] = useState(0);
  const [hint, setHint] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const [whole, setWhole] = useState(false);
  const [drawing, setDrawingState] = useState(drawingOpen);
  const [tip, setTip] = useState(() => !tipSeen());
  const [typed, setTyped] = useState('');
  const [armed, setArmed] = useState(false);
  const [filled, setFilled] = useState(false);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const eatClick = useRef(false); // the click that ends a drag must not also press the next step
  const [stageRef, stage] = useSize<HTMLDivElement>();
  const origin = useRef<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setDrawing = useCallback((on: boolean) => {
    setDrawingState(on);
    setDrawingOpen(on);
  }, []);

  // open straight on a step: where the learner left off, or step 1
  useEffect(() => {
    if (!lesson) return;
    const saved = getProgress(lesson.id);
    const at = saved && !saved.done && saved.step > 0 && saved.step < lesson.steps.length ? saved.step : 0;
    setPhase('step');
    setI(at);
    setResumedAt(at);
    setMisses(0);
    setHint(null);
    setTyped('');
    setArmed(false);
    setFilled(false);
    origin.current = null;
    saveStep(lesson.id, at);
    document.title = `${lesson.num === 'Card' ? '' : `Lesson ${lesson.num}: `}${lesson.title} | Protona Training`;
  }, [lesson]);

  const step: Step | undefined = lesson?.steps[i];

  // The screen and its box appear together, going forward or back. Each screen is loaded and
  // decoded first, then drawn onto a canvas in the same update that shows its box, so the browser
  // paints both at once. Until a screen is ready the previous one stays up without a box. The
  // screens around the current step are decoded ahead, so usually there is no wait at all.
  const wantFrame = lesson ? (phase === 'step' && step ? step.frame : lesson.partFrame) : 0;
  const [shownFrame, setShownFrame] = useState(0);
  const cache = useRef(new Map<number, HTMLImageElement>());
  const load = useCallback((n: number) => {
    const have = cache.current.get(n);
    if (have) return Promise.resolve(have);
    const im = new Image();
    im.src = frameSrc(n);
    return im
      .decode()
      .catch(() => undefined)
      .then(() => {
        cache.current.set(n, im);
        return im;
      });
  }, []);
  useLayoutEffect(() => {
    if (wantFrame <= 0 || cache.current.has(wantFrame)) {
      setShownFrame(wantFrame);
      return;
    }
    let live = true;
    load(wantFrame).then(() => live && setShownFrame(wantFrame));
    return () => {
      live = false;
    };
  }, [wantFrame, load]);
  const ready = shownFrame === wantFrame;
  // while the next screen loads, the previous step stays exactly as it was (dim and box included),
  // so the screen never shows undimmed between steps
  const lastShown = useRef<{ step: Step; i: number } | null>(null);
  if (ready && phase === 'step' && step) lastShown.current = { step, i };
  // a new lesson starts clean: nothing held over from the last one
  useLayoutEffect(() => {
    lastShown.current = null;
    if (wantFrame > 0 && !cache.current.has(wantFrame)) setShownFrame(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson]);
  const vis = ready ? (phase === 'step' ? step : undefined) : phase === 'step' ? lastShown.current?.step : undefined;
  const visI = ready ? i : (lastShown.current?.i ?? i);
  useEffect(() => {
    if (!lesson) return;
    // the next three screens and the previous one, so stepping either way is instant
    const near = [...lesson.steps.slice(i + 1, i + 4), ...lesson.steps.slice(Math.max(0, i - 1), i)].map((s2) => s2.frame);
    if (i >= lesson.steps.length - 2) near.push(lesson.partFrame);
    for (const n of near) if (n > 0) load(n);
  }, [lesson, i, load]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawFrame = shownFrame > 0 ? shownFrame : 0;
  const lastView = useRef<{ s: number; vw: number; vh: number; ox: number; oy: number } | null>(null);

  const goTo = useCallback(
    (n: number) => {
      if (!lesson) return;
      setMisses(0);
      setHint(null);
      setTyped('');
      setArmed(false);
      setFilled(false);
      setGhost(null);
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

  const dismissTip = useCallback(() => {
    setTip(false);
    setTipSeen();
  }, []);
  const succeed = useCallback(() => {
    if (tip) dismissTip();
    goTo(i + 1);
  }, [goTo, i, tip, dismissTip]);
  const miss = useCallback(() => {
    setMisses((m) => m + 1);
    setPulse((p) => p + 1);
    if (step && step.kind !== 'type') {
      setHint(step.kind === 'drag' ? 'Press on the green box, move into the dashed box and let go. Or click one, then the other.' : 'Click inside the green box.');
    }
  }, [step]);

  // --- stage geometry: a close-up that never upscales and moves only when it must
  const view = useMemo(() => {
    if (!ready && lastView.current) return lastView.current;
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
      const f = phase === 'step' ? step?.focus : undefined;
      const [bx, by, bw, bh] = f
        ? [Math.min(box[0], f[0]), Math.min(box[1], f[1]), Math.max(box[0] + box[2], f[0] + f[2]) - Math.min(box[0], f[0]), Math.max(box[1] + box[3], f[1] + f[3]) - Math.min(box[1], f[1])]
        : box;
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
    const v = { s, vw, vh, ox, oy };
    lastView.current = v;
    return v;
  }, [stage.w, stage.h, step, phase, whole, ready]);

  useLayoutEffect(() => {
    const cv = canvasRef.current;
    const im = cache.current.get(drawFrame);
    if (cv && !im && drawFrame === 0) {
      cv.getContext('2d')?.clearRect(0, 0, cv.width, cv.height);
      delete cv.dataset.frame;
    }
    if (!cv || !im) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(view.vw * dpr);
    const H = Math.round(view.vh * dpr);
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, view.ox, view.oy, view.vw / view.s, view.vh / view.s, 0, 0, W, H);
    cv.dataset.frame = String(drawFrame);
  });

  useEffect(() => {
    if (ready && phase === 'step' && step?.box && !whole) origin.current = { x: view.ox, y: view.oy };
  }, [view, phase, step, whole, ready]);

  // focus the typing box on type steps
  useEffect(() => {
    if (ready && phase === 'step' && step?.kind === 'type') inputRef.current?.focus({ preventScroll: true });
  }, [phase, step, i, ready]);

  const toNative = (e: { clientX: number; clientY: number; currentTarget: HTMLElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { nx: view.ox + (e.clientX - r.left) / view.s, ny: view.oy + (e.clientY - r.top) / view.s };
  };
  const inBox = (b: Box, nx: number, ny: number, tol = 6) => nx >= b[0] - tol && nx <= b[0] + b[2] + tol && ny >= b[1] - tol && ny <= b[1] + b[3] + tol;

  // drag steps: press on the source and release on the target, or click one and then the other
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || phase !== 'step' || step?.kind !== 'drag' || !step.box) return;
    const { nx, ny } = toNative(e);
    if (inBox(step.box, nx, ny)) {
      setArmed(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (armed && step.to && inBox(step.to, nx, ny)) {
      eatClick.current = true;
      succeed();
    } else {
      setArmed(false);
      miss();
    }
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!armed || step?.kind !== 'drag' || !(e.buttons & 1)) return;
    const r = e.currentTarget.getBoundingClientRect();
    setGhost({ x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!ready || phase !== 'step' || step?.kind !== 'drag' || !armed || !step.to) return;
    const wasDragging = ghost !== null;
    setGhost(null);
    const { nx, ny } = toNative(e);
    if (inBox(step.to, nx, ny)) {
      eatClick.current = true;
      succeed();
    } else if (wasDragging) {
      setArmed(false);
      miss();
    }
  };

  const onStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (eatClick.current) {
      eatClick.current = false;
      return;
    }
    if (!ready || phase !== 'step' || !step?.box || step.kind === 'drag') return;
    if (step.kind === 'type') {
      inputRef.current?.focus();
      return;
    }
    if (step.kind === 'look') {
      succeed();
      return;
    }
    const { nx, ny } = toNative(e);
    if (inBox(step.box, nx, ny)) succeed();
    else miss();
  };

  const submitTyped = () => {
    if (!step?.value) return;
    if (sameValue(typed, step.value)) {
      succeed();
      return;
    }
    miss();
    setHint(wrongReason(typed, step.value, step.field) ?? step.hint ?? `Type ${step.value}.`);
  };

  // keyboard: Enter or Space walks through everything. On a number step the first press puts the
  // number in, the next press moves on. ← goes back, D opens the drawing.
  const advanceByKey = () => {
    if (phase === 'step' && !ready) return; // wait for the screen, so the box never gets ahead of it
    if (phase === 'end') {
      if (next) navigate(`/lesson/${next.id}`);
      return;
    }
    if (!step) return;
    if (step.kind === 'type' && step.value) {
      if (sameValue(typed, step.value)) succeed();
      else if (typed.trim() === '') {
        setTyped(step.value);
        setHint(null);
      } else submitTyped();
      return;
    }
    if (step.kind === 'fill' && !filled) {
      setFilled(true);
      return;
    }
    succeed();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawing && e.key === 'Escape') {
        setDrawing(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      const isGo = e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight';
      const inField = tag === 'INPUT';
      const fieldBusy = inField && step?.value && typed.trim() !== '' && !sameValue(typed, step.value);
      if ((e.key === 'd' || e.key === 'D') && plain && inField && lesson && !lesson.card) {
        e.preventDefault();
        setDrawing(!drawing);
        return;
      }
      if (isGo && plain) {
        // buttons and links reached with Tab keep their own Enter / Space
        if ((tag === 'A' || tag === 'BUTTON') && e.key !== 'ArrowRight') return;
        if (tag === 'TEXTAREA') return;
        // in the number box, Space and → only act while the box is empty or already right
        if (fieldBusy && e.key === ' ') return;
        if (fieldBusy && e.key === 'ArrowRight') {
          const el = e.target as HTMLInputElement;
          if (el.selectionStart !== el.value.length) return;
          e.preventDefault();
          submitTyped();
          return;
        }
        e.preventDefault();
        advanceByKey();
        return;
      }
      if (e.key === 'ArrowLeft' && plain) {
        if (fieldBusy && (e.target as HTMLInputElement).selectionStart !== 0) return;
        e.preventDefault();
        if (phase === 'end') goTo(lesson ? lesson.steps.length - 1 : 0);
        else if (i > 0) goTo(i - 1);
        return;
      }
      if (inField || tag === 'TEXTAREA') return;
      if ((e.key === 'd' || e.key === 'D') && plain && lesson && !lesson.card) {
        e.preventDefault();
        setDrawing(!drawing);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // a mouse click shouldn't leave a button focused, or the next Enter would press it again
  useEffect(() => {
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const a = document.activeElement as HTMLElement | null;
      if (a && a.tagName === 'BUTTON') a.blur();
    };
    window.addEventListener('pointerup', onUp);
    return () => window.removeEventListener('pointerup', onUp);
  }, []);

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
  const isCard = !!lesson.card;
  const label = lesson.num === 'Card' ? 'Card' : `Lesson ${lesson.num}`;
  const doneCount = phase === 'end' ? total : i;
  const showDrawing = drawing && !isCard;
  const body = step ? [step.where, step.kind === 'type' || step.kind === 'fill' ? step.source : undefined].filter(Boolean).join(' ') : '';

  // The drawing goes in a steady corner: top right unless that would cover the green box, then the
  // next corner that doesn't. Its size stays the same from step to step.
  const drawCompact = !(phase === 'step' && step?.dims && step.dims.length > 0);
  const drawStyle = (() => {
    const M = 14, HEAD = 37, BOTTOM = 54;
    const W = stage.w, H = stage.h;
    const width = Math.round(Math.min(620, W * 0.56, (H * 0.62 - HEAD) * (900 / 540)));
    const height = drawCompact ? HEAD : Math.round(width * (540 / 900) + HEAD);
    const corners = [
      { css: { right: M, top: M }, x: W - M - width, y: M },
      { css: { right: M, bottom: BOTTOM }, x: W - M - width, y: H - BOTTOM - height },
      { css: { left: M, top: M }, x: M, y: M },
      { css: { left: M, bottom: BOTTOM }, x: M, y: H - BOTTOM - height },
    ];
    if (!(phase === 'step' && step?.box)) return { ...corners[0].css, width };
    const offX = (W - view.vw) / 2, offY = (H - view.vh) / 2;
    const b = step.kind === 'drag' && step.to
      ? [Math.min(step.box[0], step.to[0]), Math.min(step.box[1], step.to[1]), Math.max(step.box[0] + step.box[2], step.to[0] + step.to[2]), Math.max(step.box[1] + step.box[3], step.to[1] + step.to[3])]
      : [step.box[0], step.box[1], step.box[0] + step.box[2], step.box[1] + step.box[3]];
    const bx1 = offX + (b[0] - view.ox) * view.s - 36, by1 = offY + (b[1] - view.oy) * view.s - 36;
    const bx2 = offX + (b[2] - view.ox) * view.s + 12, by2 = offY + (b[3] - view.oy) * view.s + 12;
    const clear = (c: { x: number; y: number }) => c.x > bx2 || c.x + width < bx1 || c.y > by2 || c.y + height < by1;
    const pick = corners.find(clear) ?? corners[0];
    return { ...pick.css, width };
  })();

  return (
    <div className="lesson-page">
      <header className="lesson-bar">
        <div className="lesson-bar-inner">
          <Link to="/lessons" className="lesson-back">
            <span aria-hidden="true">←</span> Lessons
          </Link>
          <div className="lesson-bar-title">
            <span className="lesson-bar-num">{label}</span> {lesson.title}
          </div>
          <div className="lesson-bar-right">
            {!isCard && (
              <button type="button" className="bar-toggle" aria-pressed={drawing} onClick={() => setDrawing(!drawing)} title="Press D to open or close">
                {drawing ? 'Hide drawing' : 'Show drawing'}
              </button>
            )}
          </div>
        </div>
        <nav className="steps-line" aria-label={`Lesson progress: step ${Math.min(i + 1, total)} of ${total}`}>
          {lesson.steps.map((st, n) => (
            <button
              type="button"
              key={n}
              className={n < doneCount ? 'is-done' : n === i && phase === 'step' ? 'is-now' : ''}
              title={`Step ${n + 1}: ${st.say}`}
              aria-label={`Go to step ${n + 1}`}
              aria-current={n === i && phase === 'step' ? 'step' : undefined}
              onClick={() => goTo(n)}
            />
          ))}
        </nav>
      </header>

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
                className={`stage-view${phase === 'step' && step?.box && step.kind !== 'type' ? ' can-click' : ''}${phase === 'step' && step?.kind === 'drag' ? ' is-drag' : ''}`}
                style={{ width: view.vw, height: view.vh }}
                onClick={onStageClick}
                onPointerDown={onPointerDown}
                onPointerUp={onPointerUp}
                onPointerMove={onPointerMove}
              >
                <canvas
                  ref={canvasRef}
                  className="stage-img"
                  role="img"
                  aria-label={phase === 'step' && step ? `Protona screen: ${step.where ?? step.say}` : `Protona screen for ${lesson.title}`}
                  style={{ width: view.vw, height: view.vh }}
                />
                {vis?.box && (
                  <Spot
                    frame={vis.frame}
                    boxKey={`${visI}-${pulse}`}
                    box={vis.box}
                    kind={vis.kind}
                    target={vis.kind === 'drag' ? vis.to : undefined}
                    armed={armed}
                    view={view}
                    pulse={pulse > 0}
                    size={{ w: view.vw, h: view.vh }}
                  />
                )}
                {ghost && step?.kind === 'drag' && step.box && (
                  <div
                    className="drag-ghost"
                    style={{ left: ghost.x - (step.box[2] * view.s) / 2, top: ghost.y - (step.box[3] * view.s) / 2, width: step.box[2] * view.s, height: step.box[3] * view.s }}
                  />
                )}
                {ready && phase === 'step' && step?.kind === 'type' && step.box && (
                  <TypeField
                    ref={inputRef}
                    box={step.box}
                    inner={step.inner}
                    bg={step.bg}
                    view={view}
                    value={typed}
                    onChange={(v) => {
                      setTyped(v);
                      setHint(null);
                    }}
                    label={step.say}
                  />
                )}
                {ready && phase === 'step' && step?.kind === 'fill' && step.box && step.value && (step.inner || filled) && (
                  <FilledValue box={step.box} inner={step.inner} bg={step.bg} view={view} value={filled ? step.value : ''} />
                )}
              </div>
            )
          )}

          {!isCard && phase === 'step' && (
            <div className="stage-tools">
              <button type="button" className="stage-tool" aria-pressed={whole} onClick={() => setWhole((w) => !w)}>
                {whole ? 'Back to close-up' : 'See whole screen'}
              </button>
            </div>
          )}

          {showDrawing && stage.w > 0 && <DrawingPanel key={drawCompact ? `c${i}` : 'full'} dims={phase === 'step' ? step?.dims : undefined} compact={drawCompact} style={drawStyle} onHide={() => setDrawing(false)} />}
        </div>

        <aside className="panel" aria-live="polite">
          {phase === 'step' && step && (
            <>
              <div className="panel-body">
                {i === 0 && resumedAt === 0 && <p className="goal">{lesson.goal}</p>}
                {resumedAt > 0 && i === resumedAt && (
                  <p className="goal">
                    Picked up where you left off.{' '}
                    <button type="button" className="inline-btn" onClick={() => { setResumedAt(0); goTo(0); }}>
                      Start the lesson over
                    </button>
                  </p>
                )}
                <div className="step-block">
                  <p className="step-count">
                    Step {i + 1} of {total}
                  </p>
                  <Say step={step} />
                  {body && <p className="body">{body}</p>}
                  {step.kind === 'read' && step.source && <p className="body">{step.source}</p>}
                </div>
                {tip && i === resumedAt && !isCard && (
                  <div className="tip">
                    <p>
                      <strong>First time here?</strong> Do what this panel says on the green box, or press Enter to go step by step. Numbers come from the sample drawing: Show drawing, top right.
                    </p>
                    <button type="button" className="tip-close" onClick={dismissTip}>
                      Got it
                    </button>
                  </div>
                )}
                {hint && (
                  <p className="hint" role="status">
                    {hint}
                  </p>
                )}
                {step.dims && step.dims.length > 0 && !isCard && !drawing && (
                  <button type="button" className="inline-btn drawing-link" onClick={() => setDrawing(true)}>
                    Show this on the drawing
                  </button>
                )}
                {step.good && (
                  <div className="good">
                    <p className="good-title">Good to know</p>
                    <p>{step.good}</p>
                  </div>
                )}
                {step.unconfirmed && <p className="unconfirmed">Not yet confirmed with Nakamura-Tome.</p>}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => goTo(i - 1)} disabled={i === 0}>
                  Back
                </button>
                <span className="spacer" />
                <span className="key-hint">
                  {step.kind === 'type' && typed.trim() !== '' && !sameValue(typed, step.value ?? '')
                    ? 'Enter to check'
                    : (step.kind === 'type' && !sameValue(typed, step.value ?? '')) || (step.kind === 'fill' && !filled)
                      ? 'Enter fills it in'
                      : 'Enter to continue'}
                </span>
                {step.kind === 'look' || step.kind === 'read' ? (
                  <button type="button" className="btn btn-primary" onClick={succeed} autoFocus>
                    Next
                  </button>
                ) : (
                  <button type="button" className="btn btn-secondary" onClick={succeed}>
                    Skip step
                  </button>
                )}
              </div>
            </>
          )}

          {phase === 'end' && (
            <>
              <div className="panel-body">
                <div className="step-block">
                  <p className="step-count done-mark">{label} complete</p>
                  <h1 className="end-title">{lesson.title}</h1>
                </div>
                <div>
                  <p className="good-title">What you did</p>
                  <ul className="recap">
                    {lesson.recap.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                {next ? (
                  <p className="body">
                    Next: <strong>{next.num === 'Card' ? '' : `Lesson ${next.num}, `}{next.title}</strong>
                  </p>
                ) : (
                  <p className="body">That was the last lesson. The whole part is programmed, and the finishing pass now runs on the lower turret.</p>
                )}
              </div>
              <div className="panel-foot">
                <button type="button" className="btn btn-quiet" onClick={() => { setResumedAt(0); goTo(0); }}>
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

const TAGS: Partial<Record<Step['kind'], string>> = { click: 'Click', fill: 'Click', type: 'Type', look: 'Look', drag: 'Drag' };

function Spot({ frame, boxKey, box, kind, target, armed, view, pulse, size }: { frame?: number; boxKey: string; box: Box; kind: Step['kind']; target?: Box; armed?: boolean; view: View; pulse: boolean; size: { w: number; h: number } }) {
  const pad = kind === 'type' || kind === 'fill' ? 3 : 4;
  const rect = (b: Box) => ({
    x: (b[0] - view.ox) * view.s - pad,
    y: (b[1] - view.oy) * view.s - pad,
    w: b[2] * view.s + pad * 2,
    h: b[3] * view.s + pad * 2,
  });
  const a = rect(box);
  const t = target ? rect(target) : null;
  const hole = (r: { x: number; y: number; w: number; h: number }) => ` M${r.x} ${r.y}h${r.w}v${r.h}h${-r.w}Z`;
  // the label sits just above the box, or below it when there is no room
  const tagPos = (r: { x: number; y: number; h: number }) => ({ left: Math.max(0, r.x), top: r.y >= 22 ? r.y - 21 : r.y + r.h });
  const tag = TAGS[kind];
  return (
    <>
      <svg className="dim-svg" width={size.w} height={size.h} aria-hidden="true">
        <path fillRule="evenodd" d={`M0 0H${size.w}V${size.h}H0Z${hole(a)}${t ? hole(t) : ''}`} />
      </svg>
      <div key={`b-${boxKey}`} className={`spot${pulse ? ' pulse' : ''}`} data-frame={frame} style={{ left: a.x, top: a.y, width: a.w, height: a.h }} />
      {tag && (
        <span key={`t-${boxKey}`} className="spot-tag" style={tagPos(a)} aria-hidden="true">
          {tag}
        </span>
      )}
      {t && (
        <>
          <div className={`spot spot-target${armed ? ' armed' : ''}`} style={{ left: t.x, top: t.y, width: t.w, height: t.h }} />
          <span className="spot-tag is-target" style={tagPos(t)} aria-hidden="true">
            Drop here
          </span>
        </>
      )}
    </>
  );
}

function FilledValue({ box, inner, bg, view, value }: { box: Box; inner?: Box; bg?: string; view: View; value: string }) {
  return (
    <span
      className="field-input is-filled"
      aria-hidden="true"
      style={{
        ...areaStyle(box, view, inner, bg),
      }}
    >
      {/^-?\d+$/.test(value) ? `${value}.0` : value}
    </span>
  );
}

/** Where the typing area goes: the measured inside of the field, or a safe guess inside the box. */
function areaStyle(box: Box, view: View, inner?: Box, bg?: string) {
  const [x, y, w, h] = inner ?? [box[0] + 3, box[1] + LABEL_GAP, box[2] - 6, box[3] - LABEL_GAP - 3];
  // set like Protona's own values: Roboto at 16.5 px, 13 px in from the outline, on the same baseline
  return {
    left: (x - view.ox) * view.s,
    top: (y - view.oy) * view.s,
    width: w * view.s,
    height: h * view.s,
    fontSize: 16.5 * view.s,
    lineHeight: `${(h - 6) * view.s}px`,
    padding: `0 0 ${6 * view.s}px ${10 * view.s}px`,
    ...(bg ? { background: bg } : {}),
  };
}

interface TypeFieldProps {
  box: Box;
  inner?: Box;
  bg?: string;
  view: View;
  value: string;
  label: string;
  onChange: (v: string) => void;
  ref: Ref<HTMLInputElement>;
}

function TypeField({ box, inner, bg, view, value, label, onChange, ref }: TypeFieldProps) {
  return (
    <input
      ref={ref}
      className="field-input"
      aria-label={label}
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      value={value}
      placeholder=""
      onChange={(e) => onChange(e.target.value)}
      style={{
        ...areaStyle(box, view, inner, bg),
      }}
    />
  );
}
